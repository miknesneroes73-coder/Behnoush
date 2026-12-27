import { Global, Module } from '@nestjs/common';
import { AdminDao, CatalogDao, ContactMessageDao, CustomerDao, OrderDao, SiteContentDao } from './dao/data-access.dao';
import { PrismaService } from './prisma.service';

/** Expone Prisma y los DAO a todos los módulos. */
@Global()
@Module({
  providers: [PrismaService, AdminDao, CatalogDao, ContactMessageDao, CustomerDao, OrderDao, SiteContentDao],
  exports: [PrismaService, AdminDao, CatalogDao, ContactMessageDao, CustomerDao, OrderDao, SiteContentDao],
})
export class PrismaModule {}
