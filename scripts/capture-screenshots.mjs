import fs from 'node:fs';
import path from 'node:path';
import pkg from '../client/node_modules/playwright-core/index.js';
const { chromium } = pkg;

const OUT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // 1. Landing Page
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT_DIR, '01-landing.png'), fullPage: false });

  // 1b. Landing Page 04 / READING section
  await page.locator('#reading').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, '02-landing-reading.png'), fullPage: false });

  // 2. Precision Study Workspace (/app)
  await page.goto('http://localhost:5173/app', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '03-study-workspace.png'), fullPage: false });

  // 3. Public Catalog (/catalog)
  await page.goto('http://localhost:5173/catalog', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '04-catalog.png'), fullPage: false });

  // 4. Admin Dashboard (/admin)
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Email Address').fill('admin@library.com');
  await page.getByLabel('Password').fill('Admin123!');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.waitForURL(/\/catalog/, { timeout: 15000 });
  await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '05-admin-dashboard.png'), fullPage: false });

  await browser.close();
  console.log('Saved 5 screenshots to docs/screenshots/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
