import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './helpers';

test.describe('public site', () => {
  test('landing page renders the hero, honest status and primary call to action', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Astra OS/);
    await expect(page.locator('h1')).toContainText('A calmer computer');
    await expect(page.locator('.site-status-pill').first()).toContainText('Phase 1A');
    await expect(page.getByRole('link', { name: /Open the interactive demo/i })).toHaveAttribute('href', '/demo');

    // No page-level horizontal overflow on desktop.
    await expectNoHorizontalOverflow(page);

    // The public site never loads third-party trackers or remote scripts.
    const externalScripts = await page.locator('script[src]').evaluateAll((scripts) =>
      scripts
        .map((script) => (script as HTMLScriptElement).src)
        .filter((src) => !src.startsWith('http://127.0.0.1:4173') && !src.startsWith('http://localhost')),
    );
    expect(externalScripts).toEqual([]);
  });

  test('primary navigation reaches every public page and the footer keeps the GitHub link', async ({ page }) => {
    const routes: Array<{ path: string; heading: RegExp }> = [
      { path: '/', heading: /A calmer computer/i },
      { path: '/about', heading: /What Astra OS is/i },
      { path: '/roadmap', heading: /Small verified milestones/i },
      { path: '/contribute', heading: /Help build it in the open/i },
      { path: '/privacy', heading: /Everything in this demo/i },
    ];

    for (const route of routes) {
      const response = await page.goto(route.path);
      expect(response?.status(), `${route.path} HTTP status`).toBe(200);
      await expect(page.locator('h1')).toContainText(route.heading);
    }

    const github = page.locator('.site-footer a[href="https://github.com/r3con-ng/astra-os"]').first();
    await expect(github).toHaveAttribute('rel', /noopener/);
    await expect(github).toHaveAttribute('rel', /noreferrer/);

    // Client-side navigation through the header works without a full reload.
    await page.goto('/');
    await page.locator('.site-nav').getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator('h1')).toContainText(/What Astra OS is/i);
  });

  test('unknown paths render the friendly 404 page inside the site layout', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(page.locator('h1')).toContainText(/drifted off/i);
    await expect(page.locator('.site-header')).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to home/i })).toHaveAttribute('href', '/');
  });

  test('header call to action opens the desktop demo with the lock screen', async ({ page }) => {
    await page.goto('/');
    await page.locator('.site-header-cta').click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(page.getByTestId('lock-screen')).toBeVisible();
    await expect(page.locator('.demo-exit')).toHaveAttribute('href', '/');
  });
});
