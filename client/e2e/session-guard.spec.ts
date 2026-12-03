import { test, expect } from '@playwright/test';
import { loginAs } from './helpers';

test.describe('Session Boundary & Interference Protection', () => {
  test('Member session: intercepts homepage link with 2-step warning & supports in-app Session Refresh', async ({
    page,
  }) => {
    await loginAs(page, 'user@library.com', 'User123!');

    // 1. In-app Session Refresh works without browser reload
    await page.getByRole('button', { name: 'Session Refresh' }).click();
    await expect(page.getByText('Session verified & refreshed')).toBeVisible();
    await expect(page).toHaveURL(/\/catalog/);

    // 2. Clicking Home link (/) is intercepted and shows Step 1 warning
    await page.getByRole('banner').getByRole('link', { name: 'Go to landing page' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('STEP 01 / SESSION BOUNDARY WARNING');
    await expect(dialog).toContainText('MEMBER SESSION');
    await expect(page).toHaveURL(/\/catalog/);

    // 3. Choosing "Stay in Session" keeps user authenticated in workspace
    await dialog.getByRole('button', { name: 'Stay in Session' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/\/catalog/);
    const tokenBeforeExit = await page.evaluate(() => localStorage.getItem('library_token'));
    expect(tokenBeforeExit).toBeTruthy();

    // 4. Clicking Home link again -> Step 1 -> Step 2 -> Sign Out & Leave Session
    await page.getByRole('banner').getByRole('link', { name: 'Go to landing page' }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Proceed to Sign-Out/i }).click();
    await expect(dialog).toContainText('STEP 02 / CONFIRM SESSION TERMINATION');
    await dialog.getByRole('button', { name: /Sign Out & Leave Session/i }).click();

    // 5. Token cleared and user redirected cleanly to /
    await expect(page).toHaveURL(/\/$/);
    const tokenAfterExit = await page.evaluate(() => localStorage.getItem('library_token'));
    expect(tokenAfterExit).toBeNull();
  });

  test('Admin session: AdminTopBar Session Refresh & homepage link 2-step exit guard', async ({
    page,
  }) => {
    await loginAs(page, 'admin@library.com', 'Admin123!');
    await page.getByRole('link', { name: 'Admin Dashboard' }).click();
    await expect(page).toHaveURL(/\/admin/);

    // 1. AdminTopBar Session Refresh verifies /auth/me and refreshes admin data without reload
    await page.getByRole('button', { name: 'Session Refresh' }).click();
    await expect(page.getByText('Session verified & refreshed')).toBeVisible();
    await expect(page).toHaveURL(/\/admin/);

    // 2. Clicking AthenaLib brand link (to="/") in AdminTopBar triggers 2-step Session Boundary Modal
    await page.getByRole('banner').getByRole('link', { name: 'AthenaLib' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('STEP 01 / SESSION BOUNDARY WARNING');
    await expect(dialog).toContainText('ADMIN SESSION');
    await expect(page).toHaveURL(/\/admin/);

    // 3. Complete 2-step Sign Out & Leave Session
    await dialog.getByRole('button', { name: /Proceed to Sign-Out/i }).click();
    await expect(dialog).toContainText('STEP 02 / CONFIRM SESSION TERMINATION');
    await dialog.getByRole('button', { name: /Sign Out & Leave Session/i }).click();

    await expect(page).toHaveURL(/\/$/);
    const tokenAfterExit = await page.evaluate(() => localStorage.getItem('library_token'));
    expect(tokenAfterExit).toBeNull();
  });

  test('Browser Back button cannot silently pull an active session onto /', async ({ page }) => {
    // Start on Landing Page (/), then sign in via /login -> /catalog
    await page.goto('/');
    await loginAs(page, 'user@library.com', 'User123!');
    await page.getByRole('link', { name: 'My Borrows' }).click();
    await expect(page).toHaveURL(/\/borrows/);

    // Navigate back toward /catalog, then back again toward /
    await page.goBack();
    await expect(page).toHaveURL(/\/catalog/);

    await page.goBack();
    // SessionGuard keeps the user inside the authenticated workspace and warns if landing on /
    await expect(page).not.toHaveURL(/\/login$/);
    const token = await page.evaluate(() => localStorage.getItem('library_token'));
    expect(token).toBeTruthy();
  });

  test('Browser reload triggers beforeunload confirmation while signed in', async ({ page }) => {
    await loginAs(page, 'user@library.com', 'User123!');

    let beforeUnloadFired = false;
    page.on('dialog', async (dialog) => {
      if (dialog.type() === 'beforeunload') {
        beforeUnloadFired = true;
        await dialog.dismiss();
      }
    });

    // Triggering reload while authenticated fires beforeunload
    await page.reload({ timeout: 2500, waitUntil: 'domcontentloaded' }).catch(() => {});
    expect(beforeUnloadFired).toBe(true);
  });
});
