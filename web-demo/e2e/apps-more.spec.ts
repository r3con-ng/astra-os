import { expect, test } from '@playwright/test';
import { confirmDialog, gotoDemo, openViaLauncher, windowFor } from './helpers';

test.describe('Browser app (simulation)', () => {
  test('navigates internal pages, previews external links and refuses invalid addresses', async ({ page }) => {
    await gotoDemo(page);
    const browser = await openViaLauncher(page, 'Browser');
    const address = browser.getByLabel('Address bar');

    await expect(browser.locator('.browser-home')).toBeVisible();
    await expect(browser).toContainText(/curated window into the Astra OS concept/i);

    // Start-page card opens the roadmap.
    await browser.locator('.browser-card', { hasText: 'Roadmap' }).click();
    await expect(address).toHaveValue('astra://roadmap');
    await expect(browser.locator('.browser-page')).toContainText(/Roadmap/i);

    // Typed internal address.
    await address.fill('astra://status');
    await browser.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(address).toHaveValue('astra://status');
    const statusPage = browser.locator('.browser-page');
    await expect(statusPage.locator('h1')).toHaveText('Honest status.');
    await expect(statusPage).toContainText('Phase 1A infrastructure alpha');
    await expect(statusPage).toContainText('A bootable ISO or installable image.');
    await expect(statusPage).toContainText('What does not exist yet');

    // External links are not loaded inside the demo: a clear interstitial is shown.
    await address.fill('example.com');
    await browser.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(address).toHaveValue('https://example.com');
    const external = browser.locator('.browser-external');
    await expect(external).toBeVisible();
    await expect(external.locator('h1')).toContainText(/leaving the Astra demo browser/i);
    const externalLink = external.locator('a.browser-open-ext');
    await expect(externalLink).toHaveAttribute('href', 'https://example.com');
    await expect(externalLink).toHaveAttribute('target', '_blank');
    await expect(externalLink).toHaveAttribute('rel', /noopener/);
    await expect(externalLink).toHaveAttribute('rel', /noreferrer/);
    await expect(externalLink).toHaveAttribute('rel', /nofollow/);

    // "Stay in the demo" returns to the start page.
    await external.getByRole('button', { name: /Stay in the demo/i }).click();
    await expect(browser.locator('.browser-home')).toBeVisible();
    await expect(address).toHaveValue('astra://home');

    // Invalid addresses show a notice and keep the current page.
    await address.fill('not a valid address');
    await browser.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(browser).toContainText(/doesn’t look like an address|doesn't look like an address/i);
    await expect(browser.locator('.browser-home')).toBeVisible();

    // Internal virtual file viewer and not-found page.
    await address.fill('astra://file/home/student/Documents/welcome.md');
    await browser.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(browser.locator('.browser-page')).toContainText('Welcome to Astra OS');

    await address.fill('astra://missing-page');
    await browser.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(browser.locator('.browser-page')).toContainText('No internal page at “astra://missing-page”');

    // Back navigation returns to the file page.
    await browser.getByRole('button', { name: 'Back' }).click();
    await expect(address).toHaveValue('astra://file/home/student/Documents/welcome.md');
  });
});

test.describe('Software app (simulated installs)', () => {
  test('installs and removes a package with a clear simulation disclaimer', async ({ page }) => {
    await gotoDemo(page);
    const sw = await openViaLauncher(page, 'Software');

    await expect(sw.locator('.sw-sim-banner')).toContainText('Simulation only');
    await expect(sw.locator('.sw-sim-banner')).toContainText('Real Astra packages do not exist yet');
    await expect(sw.locator('.sw-card')).toHaveCount(12);

    const first = sw.locator('.sw-card').first();
    const name = (await first.locator('h3, .sw-card-name, strong').first().textContent())?.trim() ?? '';
    await first.getByRole('button', { name: /Install \(simulated\)/i }).click();
    // Progress is announced, then the card flips to installed.
    await expect(first.locator('[role="progressbar"]')).toBeVisible();
    await expect(first.locator('.sw-installed-chip', { hasText: /Installed in demo/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.toast').filter({ hasText: /installed \(simulated\)/i })).toBeVisible();

    // The Installed tab lists it.
    await sw.getByRole('tab', { name: /Installed \(1\)/ }).click();
    await expect(sw.locator('.sw-card')).toHaveCount(1);
    await expect(sw.locator('.sw-card')).toContainText(name);

    // Remove it again.
    await sw.locator('.sw-card').getByRole('button', { name: /Remove/i }).click();
    await expect(sw.locator('.sw-card')).toHaveCount(0);
    await expect(sw.locator('.sw-empty')).toContainText('Nothing installed yet');
    await expect(sw.getByRole('tab', { name: /Installed \(0\)/ })).toBeVisible();
  });
});

test.describe('Media app', () => {
  test('filters original artwork, previews an image and points imports to Files', async ({ page }) => {
    await gotoDemo(page);
    const media = await openViaLauncher(page, 'Media');

    await expect(media.locator('.media-card')).toHaveCount(4);
    await media.locator('.media-filter', { hasText: /Astra originals/ }).click();
    await expect(media.locator('.media-card')).toHaveCount(4);

    await media.locator('.media-card').first().click();
    const modal = page.locator('.modal-panel');
    await expect(modal).toBeVisible();
    await expect(modal.locator('img')).toBeVisible();
    await expect(modal).toContainText('Original Astra artwork');
    await expect(modal).toContainText(/1 \/ 4/);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);

    // No imports yet: empty state links to Files → Pictures.
    await media.locator('.media-filter', { hasText: /Your imports/ }).click();
    await expect(media.locator('.media-empty')).toContainText('No imported images yet');
    await media.getByRole('button', { name: /Open Files → Pictures/i }).click();
    const files = page.locator('.window[data-app="files"]').last();
    await expect(files).toBeVisible();
    await expect(files.locator('.files-crumb.is-current')).toHaveText('Pictures');
  });
});

test.describe('Settings app', () => {
  test('switches theme, accent, wallpaper, language, accessibility and resets appearance', async ({ page }) => {
    await gotoDemo(page);
    const settings = await openViaLauncher(page, 'Settings');
    const root = page.locator('.desktop-root');

    await expect(root).toHaveAttribute('data-theme', 'dark');
    await settings.locator('.set-theme-card.is-light').click();
    await expect(root).toHaveAttribute('data-theme', 'light');

    await settings.locator('.set-accent[aria-label="Accent: Coral"]').click();
    await expect
      .poll(() => root.evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim()))
      .toBe('#fa9c9c');

    await settings.locator('.set-wall-card', { hasText: 'Polar Study' }).click();
    await expect(page.locator('.wallpaper-layer .wallpaper')).toHaveAttribute('data-variant', 'aurora');

    // Language switches shell chrome immediately.
    await settings.locator('.set-nav-item', { hasText: 'Language & clock' }).click();
    await settings.locator('.set-lang-card', { hasText: 'हिन्दी' }).click();
    await expect(root).toHaveAttribute('data-locale', 'hi');
    await expect(page.locator('.top-astra')).toHaveAttribute('aria-label', 'आस्ट्रा मेनू');
    await expect(page.locator('.top-btn.top-icon-btn').first()).toHaveAttribute('aria-label', 'कार्यक्षेत्र');
    await expect(settings.locator('.set-lang-card', { hasText: 'हिन्दी' })).toHaveAttribute('aria-pressed', 'true');
    await settings.locator('.set-lang-card', { hasText: 'English' }).click();
    await expect(root).toHaveAttribute('data-locale', 'en');
    await expect(page.locator('.top-astra')).toHaveAttribute('aria-label', 'Astra menu');

    // Accessibility switches.
    await settings.locator('.set-nav-item', { hasText: 'Accessibility' }).click();
    await settings.getByRole('switch', { name: 'Reduce motion' }).click();
    await expect(root).toHaveAttribute('data-reduce-motion', 'true');
    await settings.getByRole('switch', { name: 'High contrast' }).click();
    await expect(root).toHaveAttribute('data-high-contrast', 'true');

    // Keyboard help lives in Settings → Desktop & dock and opens the Browser guide.
    await settings.locator('.set-nav-item', { hasText: 'Desktop & dock' }).click();
    await expect(settings.locator('.set-shortcuts')).toContainText('Shift + Esc');
    await expect(settings.locator('.set-shortcuts')).toContainText('Ctrl + Alt + T');
    await settings.getByRole('button', { name: 'Open the full guide in Browser' }).click();
    const guide = windowFor(page, 'Browser');
    await expect(guide.locator('.browser-page')).toContainText('Getting around the demo desktop');
    await expect(guide.locator('.browser-page')).toContainText('Shell shortcuts');
    await guide.locator('.win-dot-close').click();
    await expect(guide).toHaveCount(0);

    // Reset appearance restores theme/accent/wallpaper/motion/contrast defaults.
    await settings.locator('.set-nav-item', { hasText: 'Appearance' }).click();
    await settings.getByRole('button', { name: 'Reset appearance' }).click();
    await confirmDialog(page, 'Reset appearance');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).toHaveAttribute('data-reduce-motion', 'false');
    await expect(root).toHaveAttribute('data-high-contrast', 'false');
    await expect(page.locator('.wallpaper-layer .wallpaper')).toHaveAttribute('data-variant', 'dusk');
    await expect
      .poll(() => root.evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim()))
      .toBe('#c8b6ff');

    // Privacy section is honest about storage and reset scopes.
    await settings.locator('.set-nav-item', { hasText: 'Privacy & data' }).click();
    await expect(settings).toContainText('no server, no account and no analytics');
    await expect(settings).toContainText('What is stored on this device');
    await expect(settings.getByRole('button', { name: 'Reset everything' })).toBeVisible();
  });
});

test.describe('Assistant app (opt-in offline helper)', () => {
  test('is opt-in by default, then answers with scripted local replies and can be turned off', async ({ page }) => {
    await gotoDemo(page);
    const assistant = await openViaLauncher(page, 'Assistant');

    // Gate view: no composer until explicitly enabled.
    await expect(assistant.locator('.assistant-gate')).toContainText('only if you want it');
    await expect(assistant.locator('.assistant-composer')).toHaveCount(0);
    await expect(assistant).toContainText('It is not a live AI');

    await assistant.getByRole('button', { name: /Enable offline helper/i }).click();
    await expect(assistant.locator('.assistant-composer')).toBeVisible();
    await expect(assistant.locator('.assistant-thread')).toContainText('Namaste!');
    await expect(assistant.locator('.assistant-notice')).toContainText(/script|offline/i);

    const input = assistant.locator('.assistant-input');
    await input.fill('hello');
    await assistant.locator('.assistant-send').click();
    await expect(assistant.locator('.assistant-msg.is-user')).toContainText('hello');
    await expect(assistant.locator('.assistant-msg.is-user')).toHaveCount(1);
    // The scripted reply arrives after a short simulated pause.
    await expect(assistant.locator('.assistant-msg.is-helper')).toHaveCount(1, { timeout: 5_000 });
    await expect(assistant.locator('.assistant-msg.is-helper')).toContainText('prepared tips');
    await expect(assistant.locator('.assistant-msg.is-helper .assistant-msg-source')).toHaveText('Offline scripted helper');

    // Unmatched questions fall back honestly instead of inventing an answer.
    await input.fill('What is the airspeed velocity of an unladen swallow?');
    await assistant.locator('.assistant-send').click();
    await expect(assistant.locator('.assistant-msg.is-user')).toHaveCount(2);
    await expect(assistant.locator('.assistant-msg.is-helper')).toHaveCount(2, { timeout: 5_000 });
    await expect(assistant.locator('.assistant-msg.is-helper').last()).toContainText("I'm a scripted helper");

    // Clearing the chat brings back the initial greeting, still local-only.
    await assistant.getByRole('button', { name: /Clear/i }).click();
    await expect(assistant.locator('.assistant-msg.is-user')).toHaveCount(0);
    await expect(assistant.locator('.assistant-msg.is-helper')).toHaveCount(1);
    await expect(assistant.locator('.assistant-thread')).toContainText("I'm the Astra study helper");

    await assistant.getByRole('button', { name: /Turn off/i }).click();
    await expect(assistant.locator('.assistant-gate')).toBeVisible();
  });
});
