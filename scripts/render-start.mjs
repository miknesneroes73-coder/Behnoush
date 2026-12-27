import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();

process.env.NODE_ENV = 'production';
process.env.SERVE_WEB = 'true';
process.env.COOKIE_SECURE = process.env.COOKIE_SECURE || 'auto';
process.env.DB_PROVIDER = process.env.DB_PROVIDER || 'sqlite';
process.env.PORT = process.env.PORT || '4317';
process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@behonush.test';
process.env.DEFAULT_LOCALE = process.env.DEFAULT_LOCALE || 'es';

if (!process.env.WEB_ORIGIN && process.env.RENDER_EXTERNAL_URL) {
  process.env.WEB_ORIGIN = process.env.RENDER_EXTERNAL_URL;
}
if (!process.env.PUBLIC_API_URL && process.env.WEB_ORIGIN) {
  process.env.PUBLIC_API_URL = process.env.WEB_ORIGIN;
}
// Con la tienda y la API en el mismo proceso, Next tiene que llamar a este PORT.
// El API_INTERNAL_URL del .env de desarrollo apunta al puerto separado de `pnpm dev`.
if (process.env.SERVE_WEB === 'true' || !process.env.API_INTERNAL_URL) {
  process.env.API_INTERNAL_URL = `http://127.0.0.1:${process.env.PORT}`;
}

const onRender = process.env.RENDER === 'true';
const sessionSecret = process.env.SESSION_SECRET || '';
const adminPassword = process.env.ADMIN_PASSWORD || '';
const examplePassword = 'Behonush-demo-8246';

if (onRender) {
  if (sessionSecret.length < 24 || sessionSecret.includes('cambia-esta-clave')) {
    console.error('Set SESSION_SECRET on Render to a private random string of at least 24 characters.');
    process.exit(1);
  }
  if (adminPassword.length < 8 || adminPassword === examplePassword) {
    console.error('Set ADMIN_PASSWORD on Render. The password in .env.example is public and is rejected in production.');
    process.exit(1);
  }
} else if (!sessionSecret || !adminPassword) {
  console.error('SESSION_SECRET and ADMIN_PASSWORD are required. Copy .env.example to .env for local production.');
  process.exit(1);
}

const dataDir = join(root, 'apps/api/data');
const uploadDir = join(root, 'apps/api/uploads');
mkdirSync(dataDir, { recursive: true });
mkdirSync(uploadDir, { recursive: true });

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = `file:${join(dataDir, 'behonush.db')}`;
}
if (!process.env.UPLOAD_DIR) {
  process.env.UPLOAD_DIR = uploadDir;
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', env: process.env, cwd: root });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} exited ${code}`));
    });
  });
}

process.env.CI = process.env.CI || 'true';

await run('pnpm', ['--filter', '@behonush/api', 'db:push']);
await run('pnpm', ['--filter', '@behonush/api', 'seed']);

const server = spawn('node', ['apps/api/dist/main.js'], { stdio: 'inherit', env: process.env, cwd: root });
server.on('error', (error) => {
  console.error(error);
  process.exit(1);
});
server.on('exit', (code) => process.exit(code ?? 1));
