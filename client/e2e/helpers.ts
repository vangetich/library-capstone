import { Page, expect } from '@playwright/test';

export async function loginAs(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/\/catalog/);
}

export async function logout(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: /Logout/i }).click();
  await expect(page).toHaveURL(/\/login/);
}