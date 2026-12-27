import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Cliente Prisma compartido por los DAO.
 * Conecta al arrancar el módulo y cierra la conexión al apagarse.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  /** Abre la conexión al iniciar el módulo. */
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  /** Cierra la conexión al apagar el proceso. */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
