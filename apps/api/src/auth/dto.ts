import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { STAFF_ROLES } from './roles';

export class LoginDto {
  @IsEmail({}, { message: 'El correo no es válido' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(200)
  password!: string;
}

export class RegisterCustomerDto extends LoginDto {
  @IsString()
  @MinLength(2, { message: 'Escribe tu nombre' })
  @MaxLength(120)
  name!: string;
}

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
