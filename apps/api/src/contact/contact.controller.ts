import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminGuard, CsrfGuard } from '../auth/guards';
import { PrismaService } from '../prisma/prisma.service';

class ContactDto {
  @IsString()
  @MinLength(2, { message: 'Escribe tu nombre' })
  @MaxLength(120)
  name!: string;

  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(160)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  subject?: string;

  @IsString()
  @MinLength(5, { message: 'El mensaje es demasiado corto' })
  @MaxLength(4000)
  message!: string;
}

class ReadDto {
  @IsBoolean()
  read!: boolean;
}

const contactLimit = Number(process.env.CONTACT_THROTTLE_LIMIT || 5);
const contactTtl = Number(process.env.CONTACT_THROTTLE_TTL_MS || 600000);

@Controller()
export class ContactController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('contact')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: contactLimit, ttl: contactTtl } })
  async create(@Body() body: ContactDto) {
    const message = await this.prisma.contactMessage.create({
      data: {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        phone: body.phone?.trim() ?? '',
        subject: body.subject?.trim() ?? '',
        message: body.message.trim(),
      },
    });
    return { id: message.id, ok: true };
  }

  @Get('admin/messages')
  @UseGuards(AdminGuard)
  async list() {
    const messages = await this.prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' } });
    return messages.map((message) => ({
      id: message.id,
      name: message.name,
      email: message.email,
      phone: message.phone,
      subject: message.subject,
      message: message.message,
      read: message.read,
      createdAt: message.createdAt.toISOString(),
    }));
  }

  @Patch('admin/messages/:id')
  @UseGuards(AdminGuard, CsrfGuard)
  async mark(@Param('id') id: string, @Body() body: ReadDto) {
    const message = await this.prisma.contactMessage.update({
      where: { id },
      data: { read: body.read },
    });
    return { id: message.id, read: message.read };
  }
}
