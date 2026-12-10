import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { calculateTotals } from '../domain/money';
import { pickLocale, slugify } from '../domain/slug';
import { CatalogDao } from '../prisma/dao/data-access.dao';
import { publicUploadPath, removeReplacedUpload } from '../uploads';
import { defaultLocale } from '../content/content-fields';
import type { CreateCategoryDto, QuoteDto, UpsertProductDto } from './dto';

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: { translations: true; category: { include: { translations: true } } };
}>;

/**
 * Catálogo público y mantenimiento de productos.
 * El precio de una cesta sale siempre de {@link CatalogDao}, no del cliente.
 */
@Injectable()
export class ProductsService {
  constructor(private readonly catalogDao: CatalogDao) {}

  /** Productos activos, opcionalmente filtrados por categoría, en el idioma pedido. */
  async list(locale = defaultLocale(), categorySlug?: string) {
    const products = await this.catalogDao.findProducts({
      where: {
        active: true,
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      },
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return products.map((product) => this.toPublic(product, locale));
  }

  /** Ficha pública de un producto activo. */
  async bySlug(slug: string, locale = defaultLocale()) {
    const product = await this.catalogDao.findFirstProduct({
      where: { slug, active: true },
      include: { translations: true, category: { include: { translations: true } } },
    });
    if (!product) throw new NotFoundException('No encontramos ese chocolate');
    return this.toPublic(product, locale);
  }

  /** Categorías con el número de productos activos. */
  async categories(locale = defaultLocale()) {
    const rows = await this.catalogDao.findCategories({
      include: { translations: true, _count: { select: { products: { where: { active: true } } } } },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((row) => {
      const translation = pickLocale(row.translations, locale);
      return {
        id: row.id,
        slug: row.slug,
        name: translation?.name ?? row.slug,
        description: translation?.description ?? '',
        productCount: row._count.products,
      };
    });
  }

  /**
   * Presupuesto de la cesta.
   * Funde líneas repetidas, avisa de agotados o sin precio y no incluye estos últimos en el total.
   */
  async quote(body: QuoteDto, locale = defaultLocale()) {
    const merged = new Map<string, number>();
    for (const item of body.items) {
      merged.set(item.slug, (merged.get(item.slug) ?? 0) + item.quantity);
    }
    const products = await this.catalogDao.findProducts({
      where: { slug: { in: [...merged.keys()] }, active: true },
      include: { translations: true },
    });
    const bySlug = new Map(products.map((product) => [product.slug, product]));
    const warnings: string[] = [];
    const resolved: Array<{
      slug: string;
      name: string;
      imagePath: string;
      unitPriceCents: number;
      quantity: number;
      stock: number;
    }> = [];

    for (const [slug, quantity] of merged) {
      const product = bySlug.get(slug);
      if (!product) {
        warnings.push(`«${slug}» ya no está disponible`);
        continue;
      }
      const name = pickLocale(product.translations, locale)?.name ?? slug;
      if (product.priceCents < 1) {
        warnings.push(`«${name}» todavía no tiene precio`);
        continue;
      }
      if (product.stock < quantity) {
        warnings.push(
          product.stock < 1
            ? `«${name}» está agotado`
            : `Solo quedan ${product.stock} de «${name}»`,
        );
      }
      resolved.push({
        slug,
        name,
        imagePath: product.imagePath,
        unitPriceCents: product.priceCents,
        quantity,
        stock: product.stock,
      });
    }

    if (resolved.length === 0) {
      return { items: [], subtotalCents: 0, totalCents: 0, warnings };
    }
    const totals = calculateTotals(resolved);
    return {
      items: resolved.map((item, index) => ({ ...item, lineCents: totals.lines[index].lineCents })),
      subtotalCents: totals.subtotalCents,
      totalCents: totals.totalCents,
      warnings,
    };
  }

  /** Listado de administración, incluidos inactivos y borradores. */
  async adminList() {
    const products = await this.catalogDao.findProducts({
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return products.map((product) => ({
      ...this.toPublic(product, defaultLocale()),
      active: product.active,
      draft: product.draft,
      categoryId: product.categoryId,
      sortOrder: product.sortOrder,
      translations: product.translations,
    }));
  }

  /** Ficha de administración de un producto. */
  async adminOne(id: string) {
    const product = await this.findAdmin(id);
    return {
      ...this.toPublic(product, defaultLocale()),
      active: product.active,
      draft: product.draft,
      categoryId: product.categoryId,
      sortOrder: product.sortOrder,
      translations: product.translations,
    };
  }

  /** Crea un producto con slug único y su traducción. */
  async create(dto: UpsertProductDto) {
    const locale = dto.locale || defaultLocale();
    const slug = await this.uniqueSlug(dto.slug?.trim() || slugify(dto.name));
    await this.ensureCategory(dto.categoryId);
    const product = await this.catalogDao.createProduct({
      data: {
        slug,
        priceCents: dto.priceCents,
        stock: dto.stock,
        categoryId: dto.categoryId,
        imagePath: dto.imageUrl ? this.normalizeImage(dto.imageUrl) : '',
        weightGrams: dto.weightGrams,
        cocoaPercent: dto.cocoaPercent,
        active: dto.active ?? true,
        featured: dto.featured ?? false,
        isExample: dto.isExample ?? false,
        draft: dto.draft ?? false,
        sortOrder: dto.sortOrder ?? 0,
        translations: {
          create: {
            locale,
            name: dto.name.trim(),
            description: dto.description.trim(),
            story: dto.story?.trim() ?? '',
            ingredients: dto.ingredients?.trim() ?? '',
            allergens: dto.allergens?.trim() ?? '',
          },
        },
      },
      include: { translations: true, category: { include: { translations: true } } },
    });
    return this.adminOne(product.id);
  }

  /** Actualiza datos del producto y la traducción del locale indicado. */
  async update(id: string, dto: UpsertProductDto) {
    const locale = dto.locale || defaultLocale();
    const existing = await this.findAdmin(id);
    await this.ensureCategory(dto.categoryId);
    let slug = existing.slug;
    if (dto.slug && dto.slug !== existing.slug) slug = await this.uniqueSlug(slugify(dto.slug), id);
    await this.catalogDao.updateProduct({
      where: { id },
      data: {
        slug,
        priceCents: dto.priceCents,
        stock: dto.stock,
        categoryId: dto.categoryId,
        weightGrams: dto.weightGrams ?? null,
        cocoaPercent: dto.cocoaPercent ?? null,
        active: dto.active ?? existing.active,
        featured: dto.featured ?? existing.featured,
        isExample: dto.isExample ?? existing.isExample,
        draft: dto.draft ?? existing.draft,
        sortOrder: dto.sortOrder ?? existing.sortOrder,
        ...(dto.imageUrl ? { imagePath: this.normalizeImage(dto.imageUrl) } : {}),
      },
    });
    if (dto.imageUrl && existing.imagePath !== this.normalizeImage(dto.imageUrl)) {
      removeReplacedUpload(existing.imagePath);
    }
    await this.catalogDao.upsertProductTranslation({
      where: { productId_locale: { productId: id, locale } },
      create: {
        productId: id,
        locale,
        name: dto.name.trim(),
        description: dto.description.trim(),
        story: dto.story?.trim() ?? '',
        ingredients: dto.ingredients?.trim() ?? '',
        allergens: dto.allergens?.trim() ?? '',
      },
      update: {
        name: dto.name.trim(),
        description: dto.description.trim(),
        story: dto.story?.trim() ?? '',
        ingredients: dto.ingredients?.trim() ?? '',
        allergens: dto.allergens?.trim() ?? '',
      },
    });
    return this.adminOne(id);
  }

  /** Borra el producto y la imagen subida que ya no se usa. */
  async remove(id: string) {
    const product = await this.findAdmin(id);
    removeReplacedUpload(product.imagePath);
    await this.catalogDao.deleteProduct({ where: { id } });
    return { ok: true };
  }

  private normalizeImage(value: string): string {
    const trimmed = value.trim();
    if (
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://')
    ) {
      return trimmed;
    }
    throw new BadRequestException('La imagen debe ser una URL http(s) o una ruta /uploads/');
  }

  /** Sustituye la imagen del producto por un archivo ya guardado en uploads. */
  async setImage(id: string, filename: string) {
    const product = await this.findAdmin(id);
    const path = publicUploadPath(filename);
    await this.catalogDao.updateProduct({ where: { id }, data: { imagePath: path } });
    if (product.imagePath !== path) removeReplacedUpload(product.imagePath);
    return { path };
  }

  /** Crea una categoría al final del orden actual. */
  async createCategory(dto: CreateCategoryDto) {
    const locale = dto.locale || defaultLocale();
    const slug = await this.uniqueCategorySlug(slugify(dto.name));
    const count = await this.catalogDao.countCategories();
    const category = await this.catalogDao.createCategory({
      data: {
        slug,
        sortOrder: count,
        translations: {
          create: { locale, name: dto.name.trim(), description: dto.description?.trim() ?? '' },
        },
      },
      include: { translations: true },
    });
    const translation = pickLocale(category.translations, locale);
    return { id: category.id, slug: category.slug, name: translation?.name ?? dto.name };
  }

  /** Borra una categoría solo si no le quedan productos. */
  async removeCategory(id: string) {
    const count = await this.catalogDao.countProducts({ where: { categoryId: id } });
    if (count > 0) {
      throw new BadRequestException('La categoría todavía tiene productos');
    }
    await this.catalogDao.deleteCategory({ where: { id } });
    return { ok: true };
  }

  private async findAdmin(id: string): Promise<ProductWithRelations> {
    const product = await this.catalogDao.findProduct({
      where: { id },
      include: { translations: true, category: { include: { translations: true } } },
    });
    if (!product) throw new NotFoundException('No encontramos ese producto');
    return product;
  }

  private async ensureCategory(id: string) {
    const category = await this.catalogDao.findCategory({ where: { id } });
    if (!category) throw new BadRequestException('La categoría no existe');
  }

  private async uniqueSlug(base: string, ignoreId?: string) {
    let slug = slugify(base);
    let n = 2;
    while (
      await this.catalogDao.findFirstProduct({
        where: { slug, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
      })
    ) {
      slug = `${slugify(base)}-${n}`;
      n += 1;
    }
    return slug;
  }

  private async uniqueCategorySlug(base: string) {
    let slug = slugify(base);
    let n = 2;
    while (await this.catalogDao.findCategory({ where: { slug } })) {
      slug = `${slugify(base)}-${n}`;
      n += 1;
    }
    return slug;
  }

  private toPublic(product: ProductWithRelations, locale: string) {
    const translation = pickLocale(product.translations, locale);
    const categoryTranslation = pickLocale(product.category.translations, locale);
    return {
      id: product.id,
      slug: product.slug,
      name: translation?.name ?? product.slug,
      description: translation?.description ?? '',
      story: translation?.story ?? '',
      ingredients: translation?.ingredients ?? '',
      allergens: translation?.allergens ?? '',
      priceCents: product.priceCents,
      stock: product.stock,
      imagePath: product.imagePath,
      weightGrams: product.weightGrams,
      cocoaPercent: product.cocoaPercent,
      featured: product.featured,
      isExample: product.isExample,
      category: {
        id: product.category.id,
        slug: product.category.slug,
        name: categoryTranslation?.name ?? product.category.slug,
      },
    };
  }
}
