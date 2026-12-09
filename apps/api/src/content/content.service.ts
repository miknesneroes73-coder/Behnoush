import { BadRequestException, Injectable } from '@nestjs/common';
import { SiteContentDao } from '../prisma/dao/data-access.dao';
import { CONTENT_FIELDS, CONTENT_KEYS, defaultLocale } from './content-fields';
import { publicUploadPath, removeReplacedUpload, uploadDir } from '../uploads';
import { basename } from 'node:path';

@Injectable()
export class ContentService {
  constructor(private readonly contentDao: SiteContentDao) {}

  async map(locale = defaultLocale()): Promise<Record<string, string>> {
    const rows = await this.contentDao.findContents({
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
    await this.contentDao.upsertMany(entries, locale);
  }

  async setImage(locale: string, key: string, filename: string): Promise<string> {
    const field = CONTENT_FIELDS.find((item) => item.key === key);
    if (!field || field.type !== 'image') {
      throw new BadRequestException('Ese campo no admite una imagen');
    }
    const current = await this.contentDao.findContent({
      where: { key_locale: { key, locale } },
    });
    const path = publicUploadPath(filename);
    await this.contentDao.upsertContent({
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
