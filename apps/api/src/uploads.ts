import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { basename, join } from 'node:path';

/** Directorio de imágenes, creado si aún no existe. */
export function uploadDir(): string {
  const dir = process.env.UPLOAD_DIR || join(process.cwd(), 'uploads');
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Ruta pública de un archivo subido. */
export function publicUploadPath(filename: string): string {
  return `/uploads/${basename(filename)}`;
}

/** Borra una imagen sustituida. No toca las fotos de la semilla. */
export function removeReplacedUpload(publicPath: string | null | undefined): void {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const name = basename(publicPath);
  if (!name || name.startsWith('seed-') || name !== publicPath.slice('/uploads/'.length)) return;
  const full = join(uploadDir(), name);
  if (existsSync(full)) unlinkSync(full);
}
