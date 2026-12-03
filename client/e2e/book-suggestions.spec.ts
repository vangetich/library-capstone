import { test, expect } from '@playwright/test';
import { loginAs } from './helpers';

test.describe('Curated Archive Book Suggestions (+ New Entry Workflow)', () => {
  test('Member submits + New Entry suggestion, Admin reviews stages, Member receives stage messages', async ({
    page,
  }) => {
    const uniqueTitle = `Archival Monograph ${Date.now()}`;

    // 1. Member logs in and opens Reading Room (/app)
    await loginAs(page, 'user@library.com', 'User123!');
    await page.goto('/app');
    await expect(page.getByRole('button', { name: 'My Entry Suggestions' })).toBeVisible();

    // Click + New Entry
    await page.getByRole('button', { name: /New Entry/i }).click();
    await page.getByLabel('Canonical Title').fill(uniqueTitle);
    await page.getByLabel('Author').fill('Polybius');
    await page
      .getByLabel('Justification / Archival Merit')
      .fill('Essential primary source on Hellenistic historiography.');
    await page.getByRole('button', { name: 'Submit Suggestion' }).click();

    // Suggestions drawer opens with PENDING REVIEW + initial system message
    const sugDialog = page.getByRole('dialog', { name: 'My Entry Suggestions' });
    await expect(sugDialog).toBeVisible();
    await expect(sugDialog).toContainText(uniqueTitle);
    await expect(sugDialog).toContainText('PENDING REVIEW');
    await expect(sugDialog).toContainText('Pending Review: Your suggestion');

    // Close drawer and verify no fake localStorage entry was created
    await sugDialog.getByRole('button', { name: 'Close suggestions drawer' }).click();
    const localCustom = await page.evaluate(() =>
      localStorage.getItem('athena_custom_catalog_entries')
    );
    expect(localCustom).toBeNull();

    // 2. Sign out and log in as Admin to review the suggestion through stages
    await page.goto('/catalog');
    await page.getByRole('banner').getByRole('button', { name: /Logout/i }).click();
    await loginAs(page, 'admin@library.com', 'Admin123!');
    await page.getByRole('link', { name: 'Admin Dashboard' }).click();
    await expect(page).toHaveURL(/\/admin/);

    await page.getByRole('button', { name: /Archive Suggestions/i }).click();
    await expect(page.getByText('Reader Entry Suggestions')).toBeVisible({ timeout: 25000 });
    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Stage 1: Under Consideration with Librarian note
    const card = page.locator('div.space-y-4.py-5', { hasText: uniqueTitle }).first();
    await card
      .getByLabel('Message to Requester (Sent with Stage Update)')
      .fill('Checking Loeb Classical Library edition availability.');
    await card.getByRole('button', { name: 'Under Consideration' }).click();
    await expect(card).toContainText('UNDER CONSIDERATION');

    // Stage 2: Updating Soon with Librarian note
    await card
      .getByLabel('Message to Requester (Sent with Stage Update)')
      .fill('Acquisition order placed for next week.');
    await card.getByRole('button', { name: 'Updating Soon' }).click();
    await expect(card).toContainText('UPDATING SOON');

    // 3. Member signs back in and sees unread Librarian stage messages in /app
    await page.goto('/catalog');
    await page.getByRole('banner').getByRole('button', { name: /Logout/i }).click();
    await loginAs(page, 'user@library.com', 'User123!');
    await page.goto('/app');

    const suggestionsBtn = page.getByRole('button', { name: 'My Entry Suggestions' });
    await expect(suggestionsBtn).toBeVisible();
    await suggestionsBtn.click();

    await expect(sugDialog).toBeVisible();
    await expect(sugDialog).toContainText(uniqueTitle);
    await expect(sugDialog).toContainText('UPDATING SOON');
    await expect(sugDialog).toContainText('Checking Loeb Classical Library edition availability.');
    await expect(sugDialog).toContainText('Acquisition order placed for next week.');
  });
});
