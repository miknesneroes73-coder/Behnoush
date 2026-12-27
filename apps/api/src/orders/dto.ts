import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PAYMENT_STATUSES } from '../domain/payment-status';

/** Línea de pedido: slug del producto y cantidad entre 1 y 20. */
export class OrderItemDto {
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'El producto no es válido' })
  slug!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'La cantidad mínima es 1' })
  @Max(20, { message: 'La cantidad máxima es 20' })
  quantity!: number;
}

/** Datos de un pedido nuevo. El precio no viaja en este cuerpo: lo pone el servidor. */
export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'El carrito está vacío' })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(160)
  email!: string;

  @IsString()
  @MinLength(2, { message: 'Escribe tu nombre' })
  @MaxLength(120)
  customerName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsString()
  @MinLength(3, { message: 'Escribe la dirección de recogida o envío' })
  @MaxLength(200)
  addressLine!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  city!: string;

  @IsString()
  @MinLength(4, { message: 'El código postal no es válido' })
  @MaxLength(12)
  postalCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsIn(['bizum', 'card', 'transfer'], { message: 'Elige un método de pago' })
  paymentMethod!: 'bizum' | 'card' | 'transfer';

  @IsOptional()
  @IsIn(['shipping', 'pickup'])
  delivery?: 'shipping' | 'pickup';
}

/** Cambio administrativo del estado de pago o de preparación. */
export class UpdateOrderDto {
  @IsOptional()
  @IsIn(PAYMENT_STATUSES, { message: 'Estado de pago no válido' })
  paymentStatus?: (typeof PAYMENT_STATUSES)[number];

  @IsOptional()
  @IsIn(['pending', 'preparing', 'ready', 'shipped', 'completed', 'cancelled'])
  fulfillment?: 'pending' | 'preparing' | 'ready' | 'shipped' | 'completed' | 'cancelled';
}
