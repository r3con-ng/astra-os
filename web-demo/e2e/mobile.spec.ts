import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, gotoDemo, openViaLauncher } from './helpers';

test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });

test.describe('mobile layout (390 × 780)', () => {
  test('public pages fit the viewport and the mobile menu navigates', async ({ page }) => {
    for (const path of ['/', '/about', '/roadmap', '/contribute', '/privacy', '/missing']) {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
      await expect(page.locator('h1')).toBeVisible();
    }

    await page.goto('/');
    // Desktop nav is hidden on small screens; the menu button takes over.
    await expect(page.locator('.site-menu-btn')).toBeVisible();
    await expect(page.locator('.site-nav')).toBeHidden();
    await page.locator('.site-menu-btn').click();
    const mobileNav = page.locator('#site-mobile-nav');
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('link', { name: 'Roadmap' }).click();
    await expect(page).toHaveURL(/\/roadmap$/);
    await expect(page.locator('h1')).toContainText(/Small verified milestones/i);
  });

  test('lock screen, dock and launcher fit the viewport with accessible dock targets', async ({ page }) => {
    await gotoDemo(page, { unlock: false });
    await expectNoHorizontalOverflow(page);
    const unlock = await page.locator('.lock-unlock').boundingBox();
    expect(unlock!.width).toBeGreaterThanOrEqual(44);
    expect(unlock!.height).toBeGreaterThanOrEqual(44);

    await page.locator('.lock-unlock').tap();
    await expect(page.getByTestId('lock-screen')).toHaveCount(0);
    await page.locator('.welcome-actions .btn-ghost').tap();
    await expect(page.locator('.welcome-card')).toHaveCount(0);

    await expectNoHorizontalOverflow(page);

    // Every visible dock button is at least 44 × 44 CSS pixels.
    const sizes = await page.locator('.dock-app:visible').evaluateAll((buttons) =>
      buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      }),
    );
    expect(sizes.length).toBeGreaterThanOrEqual(8);
    for (const size of sizes) {
      expect(size.width).toBeGreaterThanOrEqual(44);
      expect(size.height).toBeGreaterThanOrEqual(44);
    }

    // The dock scrolls horizontally instead of overflowing the page.
    const dock = page.locator('.dock');
    const dockMetrics = await dock.evaluate((el) => ({
      overflowX: getComputedStyle(el).overflowX,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(['auto', 'scroll']).toContain(dockMetrics.overflowX);
    expect(dockMetrics.scrollWidth).toBeGreaterThan(dockMetrics.clientWidth);

    // The floating "Back to site" chip is hidden on phones; the launcher footer carries it.
    await expect(page.locator('.demo-exit')).toBeHidden();
    await page.locator('.dock-launcher').tap();
    const launcher = page.locator('.launcher');
    await expect(launcher).toBeVisible();
    await expectNoHorizontalOverflow(page);
    const launcherBox = await launcher.boundingBox();
    expect(launcherBox!.width).toBeLessThanOrEqual(390);
    await expect(launcher.locator('.launcher-site-link')).toBeVisible();
    await expect(launcher.locator('.launcher-site-link')).toHaveAttribute('href', '/');

    // Two-column grid on phones and the launcher itself does not scroll sideways.
    const columns = await launcher.locator('.launcher-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(2);
    const launcherOverflow = await launcher.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(launcherOverflow).toBeLessThanOrEqual(1);
  });

  test('apps open maximized, stay inside the viewport and remain usable', async ({ page }) => {
    await gotoDemo(page);

    // Notes opens as a maximized, single-pane layout on phones.
    const notes = await openViaLauncher(page, 'Notes');
    const box = await notes.boundingBox();
    expect(box!.x).toBe(0);
    expect(box!.y).toBe(32);
    expect(box!.width).toBe(390);
    // Work area reserves 32px for the panel and 74px for the dock.
    expect(Math.round(box!.height)).toBe(780 - 32 - 74);
    await expect(notes.locator('.notes-preview')).toContainText('Welcome to Astra OS');
    await expectNoHorizontalOverflow(page);

    // Window body content must not force horizontal scrolling inside the app.
    const bodyOverflow = await notes.locator('.window-body').evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(bodyOverflow).toBeLessThanOrEqual(1);
    await notes.locator('.win-dot-close').tap();

    // Settings: all sections reachable on a phone, with no sideways overflow.
    const settings = await openViaLauncher(page, 'Settings');
    for (const section of ['Language & clock', 'Accessibility', 'Privacy & data', 'About demo', 'Appearance']) {
      const navButton = settings.locator('.set-nav-item', { hasText: section });
      await navButton.scrollIntoViewIfNeeded();
      await navButton.tap();
      await expect(navButton).toHaveClass(/is-active/);
    }
    const settingsOverflow = await settings.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(settingsOverflow).toBeLessThanOrEqual(1);
    await settings.locator('.win-dot-close').tap();

    // Education lesson and Files remain inside the screen.
    for (const name of ['Education', 'Files', 'Terminal'] as const) {
      const win = await openViaLauncher(page, name);
      const winBox = await win.boundingBox();
      expect(winBox!.x).toBe(0);
      expect(winBox!.width).toBe(390);
      const overflow = await win.locator('.window-body').evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(overflow, `${name} window body overflow`).toBeLessThanOrEqual(1);
      await win.locator('.win-dot-close').tap();
    }
    await expectNoHorizontalOverflow(page);
  });
});
