import { ProductsService } from './products.service';
import type { CatalogDao } from '../prisma/dao/data-access.dao';

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    slug: 'mini',
    priceCents: 850,
    stock: 8,
    imagePath: '/uploads/mini.jpg',
    translations: [{ locale: 'es', name: 'Mini' }],
    ...overrides,
  };
}

describe('ProductsService.quote', () => {
  let findProducts: jest.Mock;
  let service: ProductsService;

  beforeEach(() => {
    findProducts = jest.fn();
    service = new ProductsService({ findProducts } as unknown as CatalogDao);
  });

  it('usa el precio guardado y suma líneas distintas', async () => {
    findProducts.mockResolvedValue([
      product(),
      product({ id: 'p2', slug: 'signature', priceCents: 2490, translations: [{ locale: 'es', name: 'Signature' }] }),
    ]);

    const quote = await service.quote({
      items: [
        { slug: 'mini', quantity: 2 },
        { slug: 'signature', quantity: 1 },
      ],
    });

    expect(quote.subtotalCents).toBe(850 * 2 + 2490);
    expect(quote.totalCents).toBe(quote.subtotalCents);
    expect(quote.warnings).toEqual([]);
    expect(quote.items.map((item) => item.lineCents)).toEqual([1700, 2490]);
  });

  it('funde cantidades del mismo producto antes de consultar el stock', async () => {
    findProducts.mockResolvedValue([product({ stock: 3 })]);

    const quote = await service.quote({
      items: [
        { slug: 'mini', quantity: 2 },
        { slug: 'mini', quantity: 2 },
      ],
    });

    expect(findProducts).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: { in: ['mini'] }, active: true },
    }));
    expect(quote.items[0].quantity).toBe(4);
    expect(quote.warnings[0]).toContain('Solo quedan 3');
  });

  it('avisa y excluye del total un producto sin precio o que ya no existe', async () => {
    findProducts.mockResolvedValue([
      product({ priceCents: 0, translations: [{ locale: 'es', name: 'Bombón suelto' }] }),
    ]);

    const quote = await service.quote({
      items: [
        { slug: 'mini', quantity: 1 },
        { slug: 'desaparecido', quantity: 1 },
      ],
    });

    expect(quote.items).toEqual([]);
    expect(quote.subtotalCents).toBe(0);
    expect(quote.totalCents).toBe(0);
    expect(quote.warnings).toEqual([
      '«Bombón suelto» todavía no tiene precio',
      '«desaparecido» ya no está disponible',
    ]);
  });
});
