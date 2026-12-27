import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { Order, OrderItem } from '@prisma/client';
import Stripe from 'stripe';
import { ContentService } from '../content/content.service';
import { PaymentStateService } from '../orders/payment-state.service';
import { OrderDao } from '../prisma/dao/data-access.dao';
import { assertChargedAmount } from './payment-amount';
import {
  decodeMerchantParameters,
  redsysEndpoint,
  redsysIsPaid,
  redsysOrderFromParams,
  redsysSignaturesMatch,
  signRedsys,
} from './redsys';

export type PaymentStart = {
  method: string;
  provider: string;
  mode: 'mock' | 'live';
  kind: 'mock' | 'redirect' | 'form' | 'instructions';
  redirectUrl?: string;
  form?: { action: string; fields: Record<string, string> };
  instructions?: {
    iban: string;
    accountHolder: string;
    bankName: string;
    reference: string;
    amountCents: number;
  };
};

type OrderWithItems = Order & { items: OrderItem[] };

/**
 * Inicio y confirmación de pagos: Bizum, tarjeta o transferencia.
 * Sin pasarela y fuera de producción usa simulación; en producción ese camino queda cerrado.
 */
@Injectable()
export class PaymentsService {
  constructor(
    private readonly orderDao: OrderDao,
    private readonly content: ContentService,
    private readonly state: PaymentStateService,
  ) {}

  /** Métodos ofrecidos al checkout según las claves configuradas y el entorno. */
  methods() {
    const stripe = this.stripeConfigured();
    const redsys = this.redsysConfigured();
    const mock = this.mockPaymentsAllowed();
    return {
      bizum: redsys
        ? { provider: 'redsys', mode: 'live' as const, label: 'Bizum' }
        : mock
          ? { provider: 'mock-redsys', mode: 'mock' as const, label: 'Bizum' }
          : { provider: 'unavailable', mode: 'unavailable' as const, label: 'Bizum' },
      card: stripe
        ? { provider: 'stripe', mode: 'live' as const, label: 'Tarjeta' }
        : redsys
          ? { provider: 'redsys', mode: 'live' as const, label: 'Tarjeta' }
          : mock
            ? { provider: 'mock-stripe', mode: 'mock' as const, label: 'Tarjeta' }
            : { provider: 'unavailable', mode: 'unavailable' as const, label: 'Tarjeta' },
      transfer: { provider: 'bank', mode: 'live' as const, label: 'Transferencia' },
    };
  }

  /** Prepara el siguiente paso de pago de un pedido ya creado. */
  async begin(orderId: string): Promise<PaymentStart> {
    const order = await this.orderDao.findOrder({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundException('El pedido no existe');
    if (order.paymentMethod === 'transfer') return this.bankTransfer(order);
    if (order.paymentMethod === 'bizum') {
      if (this.redsysConfigured()) return this.redsys(order, 'z');
      if (!this.mockPaymentsAllowed()) throw new ServiceUnavailableException('Bizum no está configurado');
      return this.mock(order, 'mock-redsys');
    }
    if (this.stripeConfigured()) return this.stripe(order);
    if (this.redsysConfigured()) return this.redsys(order, 'C');
    if (!this.mockPaymentsAllowed()) throw new ServiceUnavailableException('El pago con tarjeta no está configurado');
    return this.mock(order, 'mock-stripe');
  }

  /** Cierra un pago simulado. En producción responde prohibido antes de leer el pedido. */
  async completeMock(publicToken: string, outcome: 'paid' | 'failed') {
    if (!this.mockPaymentsAllowed()) {
      throw new ForbiddenException('Los pagos simulados están deshabilitados en producción');
    }
    const order = await this.orderDao.findOrder({ where: { publicToken } });
    if (!order) throw new NotFoundException('No encontramos ese pedido');
    if (order.providerMode !== 'mock') {
      throw new BadRequestException('Este pedido no está en modo demostración');
    }
    const updated = await this.state.transition(order.id, outcome, {
      provider: order.provider,
      type: `mock:${outcome}`,
    });
    return { paymentStatus: updated.paymentStatus, number: updated.number };
  }

  /** Recibe el webhook firmado de Stripe y actualiza el pedido si el evento es de pago. */
  async stripeWebhook(rawBody: Buffer | undefined, signature: string | undefined) {
    if (!this.stripeConfigured() || !process.env.STRIPE_WEBHOOK_SECRET) {
      throw new BadRequestException('Stripe no está configurado');
    }
    if (!rawBody || !signature) throw new BadRequestException('Falta la firma de Stripe');
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
    } catch {
      throw new BadRequestException('La firma de Stripe no es válida');
    }
    if (await this.orderDao.findPaymentEvent({ type: `stripe:${event.id}` })) {
      return { received: true };
    }
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === 'paid') {
        await this.markStripeSession(session, `stripe:${event.id}`);
      }
    }
    if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const order = await this.orderDao.findFirstOrder({ where: { providerRef: session.id } });
      if (order && order.paymentStatus === 'pending') {
        await this.state.transition(order.id, 'failed', { provider: 'stripe', type: event.type });
      }
    }
    return { received: true };
  }

  /** Consulta la sesión de Stripe al volver del checkout y alinea el estado local. */
  async confirmStripe(publicToken: string) {
    const order = await this.orderDao.findOrder({ where: { publicToken } });
    if (!order) throw new NotFoundException('No encontramos ese pedido');
    if (order.provider !== 'stripe' || !order.providerRef || !this.stripeConfigured()) {
      return { paymentStatus: order.paymentStatus };
    }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
    const session = await stripe.checkout.sessions.retrieve(order.providerRef);
    if (session.id !== order.providerRef) return { paymentStatus: order.paymentStatus };
    if (session.payment_status === 'paid' && order.paymentStatus !== 'paid') {
      this.chargedAmountMatches(session.amount_total, session.currency, order.totalCents);
      await this.state.transition(order.id, 'paid', { provider: 'stripe', type: 'confirm' });
      return { paymentStatus: 'paid' };
    }
    return { paymentStatus: order.paymentStatus };
  }

  /** Valida la firma de la notificación Redsys y aplica el resultado al pedido. */
  async redsysNotification(body: Record<string, string>) {
    if (!this.redsysConfigured()) throw new BadRequestException('Redsys no está configurado');
    const paramsB64 = body.Ds_MerchantParameters || body.DS_MERCHANTPARAMETERS;
    const signature = body.Ds_Signature || body.DS_SIGNATURE;
    if (!paramsB64 || !signature) throw new BadRequestException('Notificación de Redsys incompleta');
    const params = decodeMerchantParameters(paramsB64);
    const orderNumber = redsysOrderFromParams(params);
    const expected = signRedsys(paramsB64, orderNumber, process.env.REDSYS_SECRET_KEY as string);
    if (!redsysSignaturesMatch(expected, signature)) {
      throw new BadRequestException('La firma de Redsys no es válida');
    }
    const order = await this.orderDao.findFirstOrder({ where: { providerRef: orderNumber } });
    if (!order) throw new NotFoundException('No encontramos el pedido de Redsys');
    const eventType = `redsys:${signature.slice(0, 44)}`;
    if (await this.orderDao.findPaymentEvent({ orderId: order.id, type: eventType })) {
      return { ok: true };
    }
    const amount = Number(params.Ds_Amount || params.DS_AMOUNT);
    const currency = params.Ds_Currency || params.DS_CURRENCY || '978';
    try {
      assertChargedAmount(amount, order.totalCents, currency, '978');
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'El importe no coincide');
    }
    const merchant = params.Ds_MerchantCode || params.DS_MERCHANTCODE;
    if (merchant && merchant !== process.env.REDSYS_MERCHANT_CODE) {
      throw new BadRequestException('El comercio no coincide');
    }
    const paid = redsysIsPaid(params.Ds_Response || params.DS_RESPONSE);
    if (order.paymentStatus === 'pending' || (order.paymentStatus === 'failed' && paid)) {
      await this.state.transition(order.id, paid ? 'paid' : 'failed', {
        provider: 'redsys',
        type: eventType,
        payload: `response=${params.Ds_Response || params.DS_RESPONSE || ''}`,
      });
    }
    return { ok: true };
  }

  private async bankTransfer(order: OrderWithItems): Promise<PaymentStart> {
    const content = await this.content.map();
    await this.orderDao.updateOrder({
      where: { id: order.id },
      data: { provider: 'bank', providerMode: 'live' },
    });
    return {
      method: 'transfer',
      provider: 'bank',
      mode: 'live',
      kind: 'instructions',
      instructions: {
        iban: content.iban,
        accountHolder: content.iban_holder,
        bankName: content.bank_name,
        reference: order.number,
        amountCents: order.totalCents,
      },
    };
  }

  private async mock(order: OrderWithItems, provider: string): Promise<PaymentStart> {
    await this.orderDao.updateOrder({
      where: { id: order.id },
      data: { provider, providerMode: 'mock' },
    });
    return { method: order.paymentMethod, provider, mode: 'mock', kind: 'mock' };
  }

  private async redsys(order: OrderWithItems, payMethods: 'z' | 'C'): Promise<PaymentStart> {
    const merchantOrder = order.providerRef;
    const params = {
      DS_MERCHANT_AMOUNT: String(order.totalCents),
      DS_MERCHANT_ORDER: merchantOrder,
      DS_MERCHANT_MERCHANTCODE: process.env.REDSYS_MERCHANT_CODE,
      DS_MERCHANT_CURRENCY: '978',
      DS_MERCHANT_TRANSACTIONTYPE: '0',
      DS_MERCHANT_TERMINAL: process.env.REDSYS_TERMINAL || '001',
      DS_MERCHANT_MERCHANTURL: `${this.apiOrigin()}/api/payments/redsys/notify`,
      DS_MERCHANT_URLOK: `${this.webOrigin()}/pedido/${order.publicToken}`,
      DS_MERCHANT_URLKO: `${this.webOrigin()}/pedido/${order.publicToken}?pago=rechazado`,
      DS_MERCHANT_PAYMETHODS: payMethods,
      DS_MERCHANT_PRODUCTDESCRIPTION: `Pedido ${order.number}`.slice(0, 125),
    };
    const merchantParameters = Buffer.from(JSON.stringify(params), 'utf8').toString('base64');
    const signature = signRedsys(merchantParameters, merchantOrder, process.env.REDSYS_SECRET_KEY as string);
    await this.orderDao.updateOrder({
      where: { id: order.id },
      data: { provider: 'redsys', providerMode: 'live' },
    });
    return {
      method: order.paymentMethod,
      provider: 'redsys',
      mode: 'live',
      kind: 'form',
      form: {
        action: redsysEndpoint(),
        fields: {
          Ds_SignatureVersion: 'HMAC_SHA256_V1',
          Ds_MerchantParameters: merchantParameters,
          Ds_Signature: signature,
        },
      },
    };
  }

  private async stripe(order: OrderWithItems): Promise<PaymentStart> {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: order.email,
      client_reference_id: order.number,
      metadata: { orderNumber: order.number },
      success_url: `${this.webOrigin()}/pedido/${order.publicToken}?pago=ok`,
      cancel_url: `${this.webOrigin()}/pedido/${order.publicToken}?pago=cancelado`,
      line_items: [
        ...order.items.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: 'eur',
            unit_amount: item.unitPriceCents,
            product_data: { name: item.name },
          },
        })),
        ...(order.shippingCents > 0
          ? [{
              quantity: 1,
              price_data: {
                currency: 'eur',
                unit_amount: order.shippingCents,
                product_data: { name: 'Envío' },
              },
            }]
          : []),
      ],
    });
    await this.orderDao.updateOrder({
      where: { id: order.id },
      data: { provider: 'stripe', providerMode: 'live', providerRef: session.id },
    });
    if (!session.url) throw new BadRequestException('Stripe no devolvió una página de pago');
    return {
      method: 'card',
      provider: 'stripe',
      mode: 'live',
      kind: 'redirect',
      redirectUrl: session.url,
    };
  }

  private async markStripeSession(session: Stripe.Checkout.Session, type: string) {
    if (!session.id) return;
    const order = await this.orderDao.findFirstOrder({ where: { providerRef: session.id } });
    if (!order || order.providerRef !== session.id || order.paymentStatus === 'paid') return;
    this.chargedAmountMatches(session.amount_total, session.currency, order.totalCents);
    if (order.paymentStatus === 'pending' || order.paymentStatus === 'failed') {
      await this.state.transition(order.id, 'paid', { provider: 'stripe', type });
    }
  }

  private chargedAmountMatches(amount: number | null, currency: string | null, expectedCents: number): void {
    try {
      assertChargedAmount(amount ?? -1, expectedCents, currency || '', 'eur');
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'El importe no coincide');
    }
  }

  private stripeConfigured(): boolean {
    return Boolean(process.env.STRIPE_SECRET_KEY);
  }

  private redsysConfigured(): boolean {
    return Boolean(process.env.REDSYS_MERCHANT_CODE && process.env.REDSYS_SECRET_KEY);
  }

  private mockPaymentsAllowed(): boolean {
    return process.env.PAYMENTS_MOCK === 'true' && process.env.NODE_ENV !== 'production';
  }

  private webOrigin(): string {
    return (process.env.WEB_ORIGIN || 'http://127.0.0.1:4317').replace(/\/$/, '');
  }

  private apiOrigin(): string {
    return (process.env.PUBLIC_API_URL || 'http://127.0.0.1:4318').replace(/\/$/, '');
  }
}
