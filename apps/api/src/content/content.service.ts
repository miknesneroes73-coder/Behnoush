import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CONTENT_FIELDS, CONTENT_KEYS, defaultLocale } from './content-fields';
import { publicUploadPath, removeReplacedUpload, uploadDir } from '../uploads';
import { basename } from 'node:path';

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async map(locale = defaultLocale()): Promise<Record<string, string>> {
    const rows = await this.prisma.siteContent.findMany({
      where: { locale: { in: [locale, 'es'] } },
    });
    const result: Record<string, string> = {};
    for (const field of CONTENT_FIELDS) result[field.key] = '';
    for (const row of rows.filter((item) => item.locale === 'es')) {
      if (CONTENT_KEYS.has(row.key)) result[row.key] = row.value;
    }
    if (locale !== 'es') {
      for (const row of rows.filter((item) => item.locale === locale)) {
        if (CONTENT_KEYS.has(row.key)) result[row.key] = row.value;
      }
    }
    return result;
  }

  async adminFields(locale = defaultLocale()) {
    const values = await this.map(locale);
    return {
      locale,
      fields: CONTENT_FIELDS.map((field) => ({ ...field, value: values[field.key] ?? '' })),
    };
  }

  async update(locale: string, values: Record<string, string>): Promise<void> {
    const entries = Object.entries(values).filter(([key]) => CONTENT_KEYS.has(key));
    if (entries.length === 0) {
      throw new BadRequestException('No hay textos reconocidos para guardar');
    }
    await this.prisma.$transaction(
      entries.map(([key, value]) =>
        this.prisma.siteContent.upsert({
          where: { key_locale: { key, locale } },
          create: { key, locale, value: value.slice(0, 8000) },
          update: { value: value.slice(0, 8000) },
        }),
      ),
    );
  }

  async setImage(locale: string, key: string, filename: string): Promise<string> {
    const field = CONTENT_FIELDS.find((item) => item.key === key);
    if (!field || field.type !== 'image') {
      throw new BadRequestException('Ese campo no admite una imagen');
    }
    const current = await this.prisma.siteContent.findUnique({
      where: { key_locale: { key, locale } },
    });
    const path = publicUploadPath(filename);
    await this.prisma.siteContent.upsert({
      where: { key_locale: { key, locale } },
      create: { key, locale, value: path },
      update: { value: path },
    });
    if (current?.value && current.value !== path) removeReplacedUpload(current.value);
    return path;
  }

  imageDestination(): string {
    return uploadDir();
  }

  storedName(filename: string): string {
    return basename(filename);
  }
}
