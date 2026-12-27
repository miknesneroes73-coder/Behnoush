import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const dataDir = join(tmpdir(), 'behonush-e2e');
mkdirSync(dataDir, { recursive: true });
rmSync(join(dataDir, 'behonush.db'), { force: true });

// Keep the optimized build and static serving, while allowing local mock payments for browser tests.
process.env.NODE_ENV = 'test';
process.env.PAYMENTS_MOCK = 'true';
process.env.TRUST_PROXY = '0';
process.env.SERVE_WEB = 'true';
process.env.PORT = process.env.PORT || '4317';
process.env.COOKIE_SECURE = 'false';
process.env.DB_PROVIDER = 'sqlite';
process.env.DATABASE_URL = `file:${join(dataDir, 'behonush.db')}`;
process.env.UPLOAD_DIR = join(root, 'apps/api/uploads');
process.env.SESSION_SECRET = 'local-e2e-session-secret-not-for-production';
process.env.ADMIN_EMAIL = 'admin@behonush.test';
process.env.ADMIN_PASSWORD = 'local-e2e-password-not-used';
process.env.WEB_ORIGIN = `http://127.0.0.1:${process.env.PORT}`;
process.env.PUBLIC_API_URL = process.env.WEB_ORIGIN;
// La tienda se sirve en este mismo proceso. Si existe .env, no debe mandar a Next al puerto de desarrollo.
process.env.API_INTERNAL_URL = process.env.WEB_ORIGIN;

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

// Test the current sources, not a stale API dist/Next build left by an earlier run.
await run('pnpm', ['--filter', '@behonush/api', 'build']);
await run('pnpm', ['--filter', '@behonush/web', 'build']);
await run('pnpm', ['--filter', '@behonush/api', 'db:push']);
await run('pnpm', ['--filter', '@behonush/api', 'seed']);
await run('node', ['apps/api/dist/main.js']);
