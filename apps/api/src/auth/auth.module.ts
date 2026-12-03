import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AdminGuard, CsrfGuard } from './guards';

@Module({
  controllers: [AuthController],
  providers: [AuthService, AdminGuard, CsrfGuard],
  exports: [AuthService, AdminGuard, CsrfGuard],
})
export class AuthModule {}
