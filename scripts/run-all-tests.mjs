import { spawn, spawnSync } from 'node:child_process';

const HEALTH_URL = 'http://localhost:5000/api/health';

function runStep(label, command, args, cwd) {
  console.log(`\n========================================`);
  console.log(`▶ ${label}`);
  console.log(`========================================\n`);

  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    console.error(`\n❌ Failed during: ${label}`);
    process.exit(result.status ?? 1);
  }
}

async function isServerHealthy() {
  try {
    const res = await fetch(HEALTH_URL);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerHealthy()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function main() {
  // 1. Run Backend Unit Tests (Vitest + Mocked Prisma)
  runStep('Running Backend Unit Tests (Vitest)', 'npm', ['test'], './server');

  // 2. Ensure Backend API is available for Playwright E2E
  let spawnedServer = null;
  const alreadyRunning = await isServerHealthy();

  if (!alreadyRunning) {
    console.log('\n⏳ Starting backend API server for E2E tests...');
    spawnedServer = spawn('npm', ['run', 'dev'], {
      cwd: './server',
      stdio: 'ignore',
      shell: process.platform === 'win32',
    });

    const ready = await waitForServer();
    if (!ready) {
      if (spawnedServer) spawnedServer.kill();
      console.error('❌ Backend server did not become healthy on port 5000 in time.');
      process.exit(1);
    }
    console.log('✅ Backend API ready at http://localhost:5000');
  } else {
    console.log('\n✅ Detected running backend API at http://localhost:5000');
  }

  // 3. Run Frontend E2E Tests (Playwright)
  try {
    runStep('Running End-to-End Tests (Playwright)', 'npm', ['run', 'test:e2e'], './client');
  } finally {
    if (spawnedServer) {
      spawnedServer.kill();
    }
  }

  console.log('\n🎉 All Unit and End-to-End tests passed!\n');
}

main();