import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomBytes } from 'node:crypto';
import { extname } from 'node:path';
import { AdminGuard, CsrfGuard } from '../auth/guards';
import { defaultLocale } from '../content/content-fields';
import { uploadDir } from '../uploads';
import { CreateCategoryDto, QuoteDto, UpsertProductDto } from './dto';
import { ProductsService } from './products.service';

function imageStorage() {
  return diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir()),
    filename: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
      cb(null, `${randomBytes(16).toString('hex')}${allowed.includes(ext) ? ext : '.jpg'}`);
    },
  });
}

/** Rutas públicas del catálogo y rutas de administración protegidas por sesión y CSRF. */
@Controller()
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get('categories')
  categories(@Query('locale') locale?: string) {
    return this.products.categories(locale || defaultLocale());
  }

  @Get('products')
  list(@Query('locale') locale?: string, @Query('category') category?: string) {
    return this.products.list(locale || defaultLocale(), category || undefined);
  }

  @Get('products/:slug')
  bySlug(@Param('slug') slug: string, @Query('locale') locale?: string) {
    return this.products.bySlug(slug, locale || defaultLocale());
  }

  @Post('cart/quote')
  quote(@Body() body: QuoteDto, @Query('locale') locale?: string) {
    return this.products.quote(body, locale || defaultLocale());
  }

  @Get('admin/categories')
  @UseGuards(AdminGuard)
  adminCategories() {
    return this.products.categories(defaultLocale());
  }

  @Post('admin/categories')
  @UseGuards(AdminGuard, CsrfGuard)
  createCategory(@Body() body: CreateCategoryDto) {
    return this.products.createCategory(body);
  }

  @Delete('admin/categories/:id')
  @UseGuards(AdminGuard, CsrfGuard)
  removeCategory(@Param('id') id: string) {
    return this.products.removeCategory(id);
  }

  @Get('admin/products')
  @UseGuards(AdminGuard)
  adminList() {
    return this.products.adminList();
  }

  @Get('admin/products/:id')
  @UseGuards(AdminGuard)
  adminOne(@Param('id') id: string) {
    return this.products.adminOne(id);
  }

  @Post('admin/products')
  @UseGuards(AdminGuard, CsrfGuard)
  create(@Body() body: UpsertProductDto) {
    return this.products.create(body);
  }

  @Patch('admin/products/:id')
  @UseGuards(AdminGuard, CsrfGuard)
  update(@Param('id') id: string, @Body() body: UpsertProductDto) {
    return this.products.update(id, body);
  }

  @Delete('admin/products/:id')
  @UseGuards(AdminGuard, CsrfGuard)
  remove(@Param('id') id: string) {
    return this.products.remove(id);
  }

  @Post('admin/products/:id/image')
  @UseGuards(AdminGuard, CsrfGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: imageStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
          cb(new BadRequestException('La imagen debe ser JPG, PNG, WEBP o GIF'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  upload(@Param('id') id: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Falta el archivo de imagen');
    return this.products.setImage(id, file.filename);
  }
}
