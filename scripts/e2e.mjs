import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env, ...options });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync('e2e/node_modules/@playwright/test')) {
  run('pnpm', ['install', '--ignore-workspace', '--frozen-lockfile'], { cwd: 'e2e' });
}

if (!process.env.PLAYWRIGHT_BASE_URL && process.env.PLAYWRIGHT_SKIP_BUILD !== '1') {
  run('pnpm', ['build']);
}

run('pnpm', ['exec', 'playwright', 'install', 'chromium', 'firefox', 'webkit'], { cwd: 'e2e' });
run('pnpm', ['exec', 'playwright', 'test', ...process.argv.slice(2)], { cwd: 'e2e' });
