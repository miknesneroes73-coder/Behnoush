import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { STAFF_ROLES } from './roles';

/** Credenciales de acceso al panel o a la cuenta de cliente. */
export class LoginDto {
  @IsEmail({}, { message: 'El correo no es válido' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(200)
  password!: string;
}

/** Alta de una cuenta de cliente. La contraseña sigue las mismas reglas que el acceso. */
export class RegisterCustomerDto extends LoginDto {
  @IsString()
  @MinLength(2, { message: 'Escribe tu nombre' })
  @MaxLength(120)
  name!: string;
}

/** Alta de una cuenta ADMIN o STAFF desde el panel. */
export class CreateStaffDto {
  @IsEmail({}, { message: 'El correo no es válido' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(200)
  password!: string;

  @IsIn(STAFF_ROLES, { message: 'El rol no es válido' })
  role!: (typeof STAFF_ROLES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}

/** Cambios parciales de rol, actividad, nombre o contraseña de una cuenta del panel. */
export class UpdateStaffDto {
  @IsOptional()
  @IsIn(STAFF_ROLES, { message: 'El rol no es válido' })
  role?: (typeof STAFF_ROLES)[number];

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(200)
  password?: string;
}
