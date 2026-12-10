import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomBytes } from 'node:crypto';
import { extname } from 'node:path';
import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { AdminGuard, CsrfGuard, Roles, RolesGuard } from '../auth/guards';
import { ContentService } from './content.service';
import { defaultLocale } from './content-fields';
import { uploadDir } from '../uploads';

class UpdateContentDto {
  @IsOptional()
  @IsString()
  @MaxLength(12)
  locale?: string;

  @IsObject({ message: 'Los textos no tienen el formato esperado' })
  values!: Record<string, string>;
}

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

function imageFilter(_req: unknown, file: Express.Multer.File, cb: (error: Error | null, accept: boolean) => void) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
    cb(new BadRequestException('La imagen debe ser JPG, PNG, WEBP o GIF'), false);
    return;
  }
  cb(null, true);
}

/** Lectura pública de textos del sitio y edición protegida en el panel. */
@Controller()
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get('content')
  publicMap(@Query('locale') locale?: string) {
    return this.content.map(locale || defaultLocale());
  }

  @Get('admin/content')
  @UseGuards(AdminGuard, RolesGuard)
  @Roles('ADMIN')
  adminMap(@Query('locale') locale?: string) {
    return this.content.adminFields(locale || defaultLocale());
  }

  @Put('admin/content')
  @UseGuards(AdminGuard, RolesGuard, CsrfGuard)
  @Roles('ADMIN')
  async update(@Body() body: UpdateContentDto) {
    const locale = body.locale || defaultLocale();
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(body.values ?? {})) {
      if (typeof value === 'string') clean[key] = value;
    }
    await this.content.update(locale, clean);
    return this.content.adminFields(locale);
  }

  @Post('admin/content/:key/image')
  @UseGuards(AdminGuard, RolesGuard, CsrfGuard)
  @Roles('ADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: imageStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: imageFilter,
    }),
  )
  async upload(
    @Param('key') key: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('locale') locale?: string,
  ) {
    if (!file) throw new BadRequestException('Falta el archivo de imagen');
    const path = await this.content.setImage(locale || defaultLocale(), key, file.filename);
    return { path };
  }
}
