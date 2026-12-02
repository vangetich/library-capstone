import { spawn } from 'node:child_process';

const procs = [
  spawn('npm', ['run', 'dev'], {
    cwd: './server',
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }),
  spawn('npm', ['run', 'dev'], {
    cwd: './client',
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }),
];

const shutdown = () => {
  for (const p of procs) p.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);