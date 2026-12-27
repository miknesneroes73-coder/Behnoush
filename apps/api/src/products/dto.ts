import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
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

/** Línea de presupuesto: slug y cantidad. */
export class QuoteItemDto {
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'El producto no es válido' })
  slug!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'La cantidad mínima es 1' })
  @Max(20, { message: 'La cantidad máxima es 20' })
  quantity!: number;
}

/** Cesta a presupuestar. El precio lo resuelve el servidor. */
export class QuoteDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'El carrito está vacío' })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items!: QuoteItemDto[];
}

/** Alta o edición de un producto desde el panel. */
export class UpsertProductDto {
  @IsOptional()
  @IsString()
  @MaxLength(12)
  locale?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  slug?: string;

  @IsString()
  @MinLength(2, { message: 'El nombre es demasiado corto' })
  @MaxLength(160)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  story?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  ingredients?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  allergens?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  priceCents!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock!: number;

  @IsString()
  @MinLength(1)
  categoryId!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  weightGrams?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  cocoaPercent?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsBoolean()
  isExample?: boolean;

  @IsOptional()
  @IsBoolean()
  draft?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;
}

/** Alta de una categoría con nombre y descripción opcionales. */
export class CreateCategoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(12)
  locale?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
