import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { gotoDemo, openViaLauncher, windowFor } from './helpers';

const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');

interface AxeViolation {
  id: string;
  impact: string | null;
  help: string;
  nodes: number;
  targets: string[];
}

/**
 * Run axe-core inside the page. The script is injected through page.evaluate
 * (not addScriptTag) so the production CSP's script-src 'self' does not block
 * the test harness itself.
 */
async function scan(page: Page): Promise<AxeViolation[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run: (
            context: Document,
            options: { runOnly: { type: string; values: string[] } },
          ) => Promise<{
            violations: Array<{
              id: string;
              impact: string | null;
              help: string;
              nodes: Array<{ target: string[] }>;
            }>;
          }>;
        };
      }
    ).axe;
    const results = await axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      },
    });
    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.length,
      targets: violation.nodes.map((node) => node.target.join(' ')).slice(0, 5),
    }));
  });
}

function expectClean(label: string, violations: AxeViolation[]) {
  expect(violations, `${label}: ${JSON.stringify(violations, null, 2)}`).toEqual([]);
}

test.describe('accessibility (automated axe-core checks)', () => {
  test('public pages have no axe violations', async ({ page }) => {
    for (const path of ['/', '/about', '/roadmap', '/contribute', '/privacy', '/not-a-real-page']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expectClean(path, await scan(page));
    }
  });

  test('demo shell, panels and every app have no axe violations', async ({ page }) => {
    test.setTimeout(240_000);
    await gotoDemo(page, { unlock: false });
    expectClean('demo lock screen', await scan(page));

    await page.locator('.lock-unlock').click();
    await expect(page.locator('.welcome-card')).toBeVisible();
    expectClean('welcome card', await scan(page));

    await page.locator('.welcome-actions .btn-ghost').click();
    await expect(page.locator('.welcome-card')).toHaveCount(0);
    expectClean('desktop', await scan(page));

    // Launcher.
    await page.locator('.dock-launcher').click();
    await expect(page.locator('.launcher')).toBeVisible();
    expectClean('launcher', await scan(page));
    await page.keyboard.press('Escape');
    await expect(page.locator('.launcher')).toHaveCount(0);

    // Top panel popovers.
    await page.locator('.top-status').click();
    await expect(page.locator('.quick-pop')).toBeVisible();
    expectClean('quick settings (dark)', await scan(page));
    await page.keyboard.press('Escape');

    await page.locator('.top-bell').click();
    await expect(page.locator('.notif-pop')).toBeVisible();
    expectClean('notifications (dark)', await scan(page));
    await page.keyboard.press('Escape');

    await page.locator('.top-clock').click();
    await expect(page.locator('.calendar-pop')).toBeVisible();
    expectClean('calendar', await scan(page));
    await page.keyboard.press('Escape');

    await page.keyboard.press('Control+Alt+ArrowUp');
    await expect(page.locator('.overview')).toBeVisible();
    expectClean('workspace overview', await scan(page));
    await page.keyboard.press('Escape');

    // Every app in its default state.
    for (const name of [
      'Files',
      'Terminal',
      'Notes',
      'Education',
      'Planner',
      'Browser',
      'Software',
      'Media',
      'Settings',
      'Assistant',
      'About Astra',
    ]) {
      const win = await openViaLauncher(page, name);
      await win.locator('.app').first().waitFor();
      await page.waitForTimeout(250);
      expectClean(`app: ${name}`, await scan(page));

      if (name === 'Education') {
        await win.locator('.edu-card').first().click();
        await expect(win.locator('.edu-quiz')).toBeVisible();
        expectClean('Education lesson', await scan(page));
      }
      if (name === 'Assistant') {
        await win.getByRole('button', { name: /Enable offline helper/i }).click();
        await expect(win.locator('.assistant-composer')).toBeVisible();
        expectClean('Assistant enabled', await scan(page));
      }
      if (name === 'Settings') {
        // Modal dialog inside an app.
        await win.getByRole('button', { name: 'Reset appearance' }).click();
        await expect(page.locator('.modal-panel')).toBeVisible();
        expectClean('Settings confirm dialog', await scan(page));
        await page.locator('.modal-panel').getByRole('button', { name: 'Cancel' }).click();
        await expect(page.locator('.modal-panel')).toHaveCount(0);

        // Light theme across settings sections.
        await win.locator('.set-theme-card.is-light').click();
        await expect(page.locator('.desktop-root')).toHaveAttribute('data-theme', 'light');
        for (const section of ['Appearance', 'Desktop & dock', 'Language & clock', 'Accessibility', 'Privacy & data', 'About demo']) {
          await win.locator('.set-nav-item', { hasText: section }).click();
          await page.waitForTimeout(150);
          expectClean(`Settings light: ${section}`, await scan(page));
        }
      }
      if (name === 'Files') {
        await win.getByRole('button', { name: 'New folder' }).click();
        await expect(page.locator('.modal-panel')).toBeVisible();
        expectClean('Files new-folder dialog', await scan(page));
        await page.keyboard.press('Escape');
        await expect(page.locator('.modal-panel')).toHaveCount(0);
      }

      await win.locator('.win-dot-close').click();
      await expect(win).toHaveCount(0);
    }

    // Light theme panels.
    await page.locator('.top-status').click();
    await expect(page.locator('.quick-pop')).toBeVisible();
    expectClean('quick settings (light)', await scan(page));
    await page.keyboard.press('Escape');
    await page.locator('.top-clock').click();
    await expect(page.locator('.calendar-pop')).toBeVisible();
    expectClean('calendar (light)', await scan(page));
    await page.keyboard.press('Escape');
  });

  test('reduced-motion preference is detected and calms the desktop', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoDemo(page);
    const root = page.locator('.desktop-root');
    await expect(root).toHaveAttribute('data-reduce-motion', 'true');
    // Wallpaper animations are disabled when motion is reduced.
    await expect(page.locator('.wallpaper')).not.toHaveClass(/is-animated/);
  });

  test('keyboard focus is visible and the skip link works on the public site', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.locator('.skip-link');
    await expect(skip).toBeFocused();
    // The skip link slides down into view while focused (160ms transition).
    await expect.poll(async () => (await skip.boundingBox())?.y ?? -100).toBeGreaterThanOrEqual(11);
    const skipBox = await skip.boundingBox();
    expect(skipBox!.width).toBeGreaterThan(40);
    expect(skipBox!.y).toBeGreaterThanOrEqual(0);

    // Focus ring is drawn by the browser/theme rather than suppressed.
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const style = getComputedStyle(el);
      return { tag: el.tagName, outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(outline).not.toBeNull();
    expect(outline!.tag).not.toBe('BODY');
    expect(outline!.outlineStyle).not.toBe('none');
    expect(parseFloat(outline!.outlineWidth)).toBeGreaterThan(0);

    await skip.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('launcher can be driven from the keyboard and window controls are labelled', async ({ page }) => {
    await gotoDemo(page);
    await page.keyboard.press('Shift+Escape');
    const launcher = page.locator('.launcher');
    await expect(launcher).toBeVisible();
    await expect(launcher.locator('input[type="search"]')).toBeFocused();
    await page.keyboard.type('term');
    await expect(launcher.locator('.launcher-item.is-active .launcher-item-name')).toHaveText('Terminal');
    await page.keyboard.press('Enter');
    await expect(launcher).toHaveCount(0);

    const win = windowFor(page, 'Terminal');
    await expect(win).toBeVisible();
    await expect(win.getByRole('button', { name: 'Close Terminal' })).toBeVisible();
    await expect(win.getByRole('button', { name: 'Minimize Terminal' })).toBeVisible();
    await expect(win.getByRole('button', { name: 'Maximize Terminal' })).toBeVisible();
    await expect(win.getByRole('button', { name: 'Window menu for Terminal' })).toBeVisible();
  });
});
