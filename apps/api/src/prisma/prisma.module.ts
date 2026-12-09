import { Global, Module } from '@nestjs/common';
import { AdminDao, CatalogDao, ContactMessageDao, OrderDao, SiteContentDao } from './dao/data-access.dao';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, AdminDao, CatalogDao, ContactMessageDao, OrderDao, SiteContentDao],
  exports: [PrismaService, AdminDao, CatalogDao, ContactMessageDao, OrderDao, SiteContentDao],
})
export class PrismaModule {}
