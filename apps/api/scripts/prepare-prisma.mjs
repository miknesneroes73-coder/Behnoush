import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'prisma', 'schema.prisma');
const target = path.join(root, 'prisma', '.schema.active.prisma');
const provider = process.env.DB_PROVIDER === 'postgresql' ? 'postgresql' : 'sqlite';

const schema = fs
  .readFileSync(source, 'utf8')
  .replace(/provider\s*=\s*"(sqlite|postgresql)"/, `provider = "${provider}"`);

fs.writeFileSync(target, schema);
console.log(`Prisma provider: ${provider}`);
