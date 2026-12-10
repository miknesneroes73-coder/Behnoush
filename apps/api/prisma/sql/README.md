# Scripts de base de datos

Estos archivos son la DDL del esquema de `schema.prisma`, generada con Prisma 6 (`prisma migrate diff --from-empty`). Sirven como script de implantación para la entrega. La aplicación, la semilla y las pruebas siguen sincronizando el esquema con `prisma db push` a través de `pnpm db:push`; no ejecutan estos `.sql` al arrancar.

| Archivo | Motor |
| --- | --- |
| `001_schema_sqlite.sql` | SQLite, el motor por defecto (`DB_PROVIDER=sqlite`) |
| `001_schema_postgresql.sql` | PostgreSQL (`DB_PROVIDER=postgresql`) |

Los datos de ejemplo no están en SQL. Los carga `prisma/seed.ts` (`pnpm seed`), que crea la cuenta de administración y el catálogo de demostración.

Para regenerar los scripts desde `apps/api`, con las dependencias ya instaladas:

```bash
DB_PROVIDER=sqlite node scripts/prepare-prisma.mjs
DATABASE_URL="file:../data/behonush.db" pnpm exec prisma migrate diff \
  --from-empty --to-schema-datamodel prisma/.schema.active.prisma --script \
  > prisma/sql/001_schema_sqlite.sql

DB_PROVIDER=postgresql node scripts/prepare-prisma.mjs
DATABASE_URL="postgresql://behonush:behonush@localhost:5432/behonush?schema=public" \
  pnpm exec prisma migrate diff \
  --from-empty --to-schema-datamodel prisma/.schema.active.prisma --script \
  > prisma/sql/001_schema_postgresql.sql

DB_PROVIDER=sqlite node scripts/prepare-prisma.mjs
```
