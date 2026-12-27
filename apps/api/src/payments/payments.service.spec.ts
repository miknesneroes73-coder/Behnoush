import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { ContentService } from '../content/content.service';
import { PaymentStateService } from '../orders/payment-state.service';
import { OrderDao } from '../prisma/dao/data-access.dao';
import { PaymentsService } from './payments.service';

describe('PaymentsService production safeguards', () => {
  const runtimeEnv = process.env as Record<string, string | undefined>;
  const originalEnvironment = {
    nodeEnv: runtimeEnv.NODE_ENV,
    stripeSecret: process.env.STRIPE_SECRET_KEY,
    redsysMerchant: process.env.REDSYS_MERCHANT_CODE,
    redsysSecret: process.env.REDSYS_SECRET_KEY,
  };
  let orderDao: { findOrder: jest.Mock; updateOrder: jest.Mock };
  let service: PaymentsService;

  beforeEach(() => {
    runtimeEnv.NODE_ENV = 'test';
    process.env.PAYMENTS_MOCK = 'true';
    delete process.env.STRIPE_SECRET_KEY;
    delete process.env.REDSYS_MERCHANT_CODE;
    delete process.env.REDSYS_SECRET_KEY;
    orderDao = {
      findOrder: jest.fn().mockResolvedValue({ paymentMethod: 'bizum' }),
      updateOrder: jest.fn(),
    };
    service = new PaymentsService(
      orderDao as unknown as OrderDao,
      {} as ContentService,
      {} as PaymentStateService,
    );
  });

  afterAll(() => {
    if (originalEnvironment.nodeEnv === undefined) delete runtimeEnv.NODE_ENV;
    else runtimeEnv.NODE_ENV = originalEnvironment.nodeEnv;
    if (originalEnvironment.stripeSecret === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = originalEnvironment.stripeSecret;
    if (originalEnvironment.redsysMerchant === undefined) delete process.env.REDSYS_MERCHANT_CODE;
    else process.env.REDSYS_MERCHANT_CODE = originalEnvironment.redsysMerchant;
    if (originalEnvironment.redsysSecret === undefined) delete process.env.REDSYS_SECRET_KEY;
    else process.env.REDSYS_SECRET_KEY = originalEnvironment.redsysSecret;
  });

  it('only advertises simulated methods outside production', () => {
    expect(service.methods().bizum.mode).toBe('mock');
    expect(service.methods().card.mode).toBe('mock');

    runtimeEnv.NODE_ENV = 'production';
    process.env.PAYMENTS_MOCK = 'true';
    expect(service.methods().bizum.mode).toBe('unavailable');
    expect(service.methods().card.mode).toBe('unavailable');
    expect(service.methods().transfer.mode).toBe('live');
  });

  it('does not advertise a simulation unless PAYMENTS_MOCK is explicit', () => {
    delete process.env.PAYMENTS_MOCK;
    expect(service.methods().bizum.mode).toBe('unavailable');
    expect(service.methods().card.mode).toBe('unavailable');
  });

  it('rejects simulated payment completion in production before reading an order', async () => {
    runtimeEnv.NODE_ENV = 'production';

    await expect(service.completeMock('public-order-token-123456', 'paid')).rejects.toBeInstanceOf(ForbiddenException);
    expect(orderDao.findOrder).not.toHaveBeenCalled();
  });

  it.each(['bizum', 'card'])('does not begin a simulated %s payment in production without a provider', async (method) => {
    runtimeEnv.NODE_ENV = 'production';
    orderDao.findOrder.mockResolvedValue({ paymentMethod: method });

    await expect(service.begin('order-id')).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(orderDao.updateOrder).not.toHaveBeenCalled();
  });
});
