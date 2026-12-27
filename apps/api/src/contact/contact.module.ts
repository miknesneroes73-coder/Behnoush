import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ContactController } from './contact.controller';

/** Formulario de contacto y bandeja de mensajes del panel. */
@Module({
  imports: [AuthModule],
  controllers: [ContactController],
})
export class ContactModule {}
