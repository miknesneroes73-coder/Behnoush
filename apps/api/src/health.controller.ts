import { Controller, Get } from '@nestjs/common';

/** Comprobación de vida usada por el despliegue. */
@Controller('health')
export class HealthController {
  @Get()
  health() {
    return { ok: true, service: 'behonush-api' };
  }
}
