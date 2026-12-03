import { config } from 'dotenv';
import { spawn } from 'node:child_process';

config({ path: '.env' });
config({ path: '../../.env' });

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error('Falta el comando');
  process.exit(1);
}

const child = spawn(command, args, { stdio: 'inherit', env: process.env });
child.on('exit', (code) => process.exit(code ?? 1));
