import { config } from 'dotenv';
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync } from 'node:fs';
import path from 'node:path';

config({ path: '.env' });
config({ path: '../../.env' });

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error('Falta el comando');
  process.exit(1);
}

if (command === 'prisma' && args[0] === 'db' && args[1] === 'push') {
  const databaseUrl = process.env.DATABASE_URL ?? 'file:../data/behonush.db';
  if (databaseUrl.startsWith('file:') && !databaseUrl.startsWith('file::memory:')) {
    const schemaIndex = args.indexOf('--schema');
    const schemaPath = schemaIndex >= 0 ? args[schemaIndex + 1] : 'prisma/schema.prisma';
    const schemaDirectory = path.dirname(path.resolve(schemaPath));
    const rawPath = decodeURIComponent(databaseUrl.slice('file:'.length).split('?')[0]);
    const databasePath = path.isAbsolute(rawPath) ? rawPath : path.resolve(schemaDirectory, rawPath);
    mkdirSync(path.dirname(databasePath), { recursive: true });
    if (!existsSync(databasePath)) {
      const file = openSync(databasePath, 'a');
      closeSync(file);
    }
  }
}

const child = spawn(command, args, { stdio: 'inherit', env: process.env });
child.on('exit', (code) => process.exit(code ?? 1));
