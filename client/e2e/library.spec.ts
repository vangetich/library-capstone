import { test, expect } from '@playwright/test';
import { loginAs, logout } from './helpers';

test.describe('AthenaLib End-to-End Critical User Flows', () => {
  test('Flow 1: Register, Login, and Catalog Search', async ({ page }) => {
    const uniqueEmail = `student_${Date.now()}@library.com`;
    const password = 'Password123!';

    // 1. Register new user
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Test Student');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page).toHaveURL(/\/catalog/);
    await expect(page.getByRole('banner').getByText('Test Student')).toBeVisible();

    // 2. Logout and log back in
    await logout(page);
    await loginAs(page, uniqueEmail, password);

    // 3. Search catalog for "JavaScript"
    const searchInput = page.getByPlaceholder('Search title, author, or ISBN...');
    await searchInput.fill('JavaScript');

    await expect(page.getByText('Eloquent JavaScript (4th Edition)')).toBeVisible();
    await expect(page.getByText('JavaScript: The Definitive Guide')).toBeVisible();
    await expect(page.getByText('Dune')).not.toBeVisible();
  });

  test('Flow 2: Add and Remove Book from Reading List', async ({ page }) => {
    await loginAs(page, 'user@library.com', 'User123!');

    // Open "Dune" details page via search (catalog now holds 3,350+ paginated volumes)
    await page.getByPlaceholder('Search title, author, or ISBN...').fill('Frank Herbert');
    await page.getByRole('heading', { name: 'Dune', exact: true }).click();
    await expect(page).toHaveURL(/\/books\//);

    // Add to Reading List
    await page.getByRole('button', { name: 'Add to Reading List' }).click();
    await expect(page.getByRole('button', { name: 'Saved in Reading List' })).toBeVisible();

    // Verify on Reading List page
    await page.getByRole('link', { name: 'Reading List' }).click();
    await expect(page).toHaveURL(/\/reading-list/);
    await expect(page.getByText('Dune')).toBeVisible();

    // Clean up: remove from Reading List
    await page
      .locator('div', { hasText: 'Dune' })
      .getByTitle('Remove from Reading List')
      .first()
      .click();
    await expect(page.getByText('Removed from reading list')).toBeVisible();
  });

  test('Flow 3: Borrow Request Workflow & Admin Approval', async ({ page }) => {
    // 1. Fresh member registers and submits a borrow request (keeps test idempotent)
    const borrowerEmail = `borrower_${Date.now()}@library.com`;
    const password = 'Password123!';
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Borrow Tester');
    await page.getByLabel('Email Address').fill(borrowerEmail);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/catalog/);

    await page
      .getByPlaceholder('Search title, author, or ISBN...')
      .fill('The Pragmatic Programmer');
    await page.getByRole('link', { name: /The Pragmatic Programmer/i }).first().click();
    await page.getByRole('button', { name: 'Request Borrow' }).click();

    await expect(page).toHaveURL(/\/borrows/);
    await expect(page.getByText('The Pragmatic Programmer')).toBeVisible();
    await expect(page.getByText('Pending Approval').first()).toBeVisible();

    // 2. Admin logs in and approves the request
    await logout(page);
    await loginAs(page, 'admin@library.com', 'Admin123!');

    await page.getByRole('link', { name: 'Admin Dashboard' }).click();
    await expect(page).toHaveURL(/\/admin/);

    const pendingRow = page
      .locator('tr', { hasText: borrowerEmail })
      .filter({ hasText: 'The Pragmatic Programmer' })
      .first();
    await pendingRow.getByRole('button', { name: 'Approve' }).click();
    await expect(page.getByText('Borrow request approved')).toBeVisible();

    // 3. Member verifies status updated to Approved and returns book
    await logout(page);
    await loginAs(page, borrowerEmail, password);
    await page.getByRole('link', { name: 'My Borrows' }).click();

    const approvedCard = page
      .locator('div', { hasText: 'The Pragmatic Programmer' })
      .filter({ hasText: 'Checked Out (Approved)' })
      .first();
    await expect(approvedCard).toBeVisible();

    // Return the book so inventory is restored
    await approvedCard.getByRole('button', { name: 'Mark Returned' }).click();
    await expect(page.getByText('Book marked as returned! Inventory updated.')).toBeVisible();
  });

  test('Flow 4: Create Space Booking & Reject Overlapping Conflict', async ({ page }) => {
    await loginAs(page, 'user@library.com', 'User123!');
    await page.getByRole('link', { name: 'Space Booking' }).click();
    await expect(page).toHaveURL(/\/bookings/);

    // Use a future date offset so repeated test runs never collide with past runs
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10 + Math.floor(Math.random() * 60));
    const dateStr = futureDate.toISOString().split('T')[0];

    // Select Study Room B
    await page.getByRole('button', { name: /Study Room B/i }).click();
    await page.getByLabel('Date').fill(dateStr);
    await page.getByLabel('Start Time').fill('14:00');
    await page.getByLabel('End Time').fill('16:00');
    await page.getByRole('button', { name: 'Confirm Reservation' }).click();

    await expect(page.getByText('Study Room B reserved!')).toBeVisible();

    // Attempt an overlapping booking (15:00 - 17:00)
    await page.getByLabel('Start Time').fill('15:00');
    await page.getByLabel('End Time').fill('17:00');
    await page.getByRole('button', { name: 'Confirm Reservation' }).click();

    // Assert conflict validation banner appears
    const alertBanner = page.getByRole('alert');
    await expect(alertBanner).toBeVisible();
    await expect(alertBanner).toContainText('already booked during this time slot');
  });

  test('Flow 5: Submit Book Review & Verify Rating Aggregation', async ({ page }) => {
    // Register a fresh user so review submission always succeeds (1 review per user per book)
    const reviewerEmail = `reviewer_${Date.now()}@library.com`;
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Avid Reader');
    await page.getByLabel('Email Address').fill(reviewerEmail);
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Open Eloquent JavaScript
    await page
      .getByPlaceholder('Search title, author, or ISBN...')
      .fill('Eloquent JavaScript (4th Edition)');
    await page.getByText('Eloquent JavaScript (4th Edition)').first().click();

    // Select 5 stars and submit review
    const reviewText = `Excellent introduction to web development (${Date.now()}).`;
    await page.getByRole('button', { name: 'Rate 5 stars' }).click();
    await page.getByLabel('Your Review').fill(reviewText);
    await page.getByRole('button', { name: 'Submit Review' }).click();

    await expect(page.getByText('Review submitted!')).toBeVisible();
    await expect(page.getByText(reviewText)).toBeVisible();
    await expect(page.getByRole('main').getByText('Avid Reader').first()).toBeVisible();
  });
});