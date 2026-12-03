import { BadRequestException, INestApplication, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import type { ValidationError } from 'class-validator';
import { uploadDir } from './uploads';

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

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  const expressApp = app as NestExpressApplication;
  expressApp.set('trust proxy', 1);
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) return next();
    return helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })(req, res, next);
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
  const origin = process.env.WEB_ORIGIN;
  app.enableCors({ origin: origin && origin.length > 0 ? origin : true, credentials: true });
}
