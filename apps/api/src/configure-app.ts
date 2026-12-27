import { BadRequestException, INestApplication, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import type { ValidationError } from 'class-validator';
import { uploadDir } from './uploads';

/** Primer mensaje de validación, también si el error está anidado. */
function firstMessage(errors: ValidationError[]): string {
  for (const error of errors) {
    if (error.constraints) return Object.values(error.constraints)[0];
    if (error.children?.length) {
      const nested = firstMessage(error.children);
      if (nested) return nested;
    }
  }
  return 'Datos no válidos';
}

/** Prefijo `/api`, cookies, Helmet, validación, CORS y carpeta pública de imágenes. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  const expressApp = app as NestExpressApplication;
  const trust = process.env.TRUST_PROXY;
  expressApp.set('trust proxy', trust && trust !== '0' && trust !== 'false' ? Number(trust) || false : false);
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) => new BadRequestException(firstMessage(errors)),
    }),
  );
  expressApp.useStaticAssets(uploadDir(), { prefix: '/uploads' });
  const origin = process.env.WEB_ORIGIN?.trim();
  const allowList = origin ? origin.split(',').map((item) => item.trim()).filter(Boolean) : [];
  app.enableCors({
    origin: allowList.length > 0 ? allowList : false,
    credentials: true,
  });
}
