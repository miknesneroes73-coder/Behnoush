import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/** En un solo puerto, sirve Next.js salvo `/api` y `/uploads`. */
export async function attachProductionWeb(app: INestApplication): Promise<void> {
  if (process.env.SERVE_WEB !== 'true') return;
  const dir =
    process.env.WEB_DIR ||
    [join(process.cwd(), 'apps/web'), join(process.cwd(), '../web')].find((candidate) =>
      existsSync(join(candidate, 'package.json')),
    );
  if (!dir) throw new Error('No encuentro la aplicación web para servirla en el mismo puerto.');

  const next = (await import('next')).default;
  const nextApp = next({ dev: false, dir });
  await nextApp.prepare();
  const handle = nextApp.getRequestHandler();
  const expressApp = app.getHttpAdapter().getInstance() as {
    use: (handler: (req: Request, res: Response, next: NextFunction) => unknown) => void;
  };
  expressApp.use((req, res, nextFn) => {
    const path = req.path || '';
    if (path.startsWith('/api') || path.startsWith('/uploads')) return nextFn();
    return handle(req, res);
  });
}
