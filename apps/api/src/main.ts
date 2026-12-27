import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { attachProductionWeb } from './web-host';

/** Arranca NestJS, aplica la configuración común y escucha en `0.0.0.0`. */
async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  configureApp(app);
  await attachProductionWeb(app);
  const port = Number(process.env.PORT || process.env.API_PORT || (process.env.SERVE_WEB === 'true' ? 4317 : 4318));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
