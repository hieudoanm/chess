import { test, expect } from '@playwright/test';
import path from 'path';

test.afterEach(async ({ page }, testInfo) => {
  const screenshotPath = path.join(
    __dirname,
    'images',
    `${testInfo.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.png`
  );
  await page.screenshot({ path: screenshotPath, fullPage: true });
});

test('loads version section', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('button:has-text("Copy version")')).toBeVisible();
});

test('displays version format', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('text=YYYY.MM.DD.hh.mm.ss').first()).toBeVisible();
});

test('displays Stable badge', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('.badge:has-text("Stable")').first()).toBeVisible();
});

test('copy version button works', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/about');
  await page.locator('button:has-text("Copy version")').click();
  await expect(page.locator('button:has-text("Copied")')).toBeVisible();
});
