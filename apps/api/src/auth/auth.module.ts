import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CustomerController } from './customer.controller';
import { CustomerAuthService } from './customer-auth.service';
import { AdminGuard, CsrfGuard, CustomerGuard, RolesGuard } from './guards';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

/** Autenticación del panel, cuentas de personal y sesiones de cliente. */
@Module({
  controllers: [AuthController, UsersController, CustomerController],
  providers: [AuthService, CustomerAuthService, UsersService, AdminGuard, CsrfGuard, RolesGuard, CustomerGuard],
  exports: [AuthService, CustomerAuthService, UsersService, AdminGuard, CsrfGuard, RolesGuard, CustomerGuard],
})
export class AuthModule {}
