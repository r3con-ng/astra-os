import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Open the demo desktop. Playwright gives every test a fresh browser context,
 * so IndexedDB and localStorage start empty; reloads inside a test keep state.
 */
export async function gotoDemo(page: Page, { unlock = true, welcome = false } = {}) {
  await page.goto('/demo');
  await expect(page.getByTestId('lock-screen')).toBeVisible();
  if (!unlock) return;
  await unlockDemo(page, { welcome });
}

export async function unlockDemo(page: Page, { welcome = false } = {}) {
  const lock = page.getByTestId('lock-screen');
  if (await lock.count()) {
    await page.locator('.lock-unlock').click();
    await expect(lock).toHaveCount(0);
  }
  const card = page.locator('.welcome-card');
  if (await card.count()) {
    if (welcome) {
      await expect(card).toBeVisible();
    } else {
      await page.locator('.welcome-actions .btn-ghost').click();
      await expect(card).toHaveCount(0);
    }
  }
}

/** Open the launcher, search for an app by name and press Enter. Returns the opened window. */
export async function openViaLauncher(page: Page, name: string): Promise<Locator> {
  await page.locator('.dock-launcher').click();
  const launcher = page.locator('.launcher');
  await expect(launcher).toBeVisible();
  const search = launcher.locator('input[type="search"], input').first();
  await expect(search).toBeFocused();
  await search.fill(name);
  await page.keyboard.press('Enter');
  await expect(launcher).toHaveCount(0);
  return windowFor(page, name);
}

const APP_IDS: Record<string, string> = {
  Files: 'files',
  Terminal: 'terminal',
  Notes: 'notes',
  Education: 'education',
  Planner: 'planner',
  Browser: 'browser',
  Software: 'software',
  Media: 'media',
  Settings: 'settings',
  Assistant: 'assistant',
  'About Astra': 'about',
};

/** Locate a window by its accessible title text or app id. */
export function windowFor(page: Page, name: string): Locator {
  const appId = APP_IDS[name];
  if (appId) return page.locator(`.window[data-app="${appId}"]`).last();
  return page
    .locator('.window')
    .filter({ has: page.locator('.window-title-text', { hasText: new RegExp(`^${name}$`) }) })
    .last();
}

export async function openFromDock(page: Page, name: string): Promise<Locator> {
  const button = page.locator('button.dock-app', { has: page.locator('.dock-tip', { hasText: new RegExp(`^${name}( · running)?$`) }) });
  await button.click();
  const win = windowFor(page, name);
  await expect(win).toBeVisible();
  return win;
}

/** Click the primary button inside the open modal/dialog. */
export async function confirmDialog(page: Page, label: string | RegExp) {
  const dialog = page.locator('.modal-panel');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: label }).click();
  await expect(page.locator('.modal-panel')).toHaveCount(0);
}

export async function fillPrompt(page: Page, value: string, confirmLabel: string | RegExp) {
  const dialog = page.locator('.modal-panel');
  await expect(dialog).toBeVisible();
  const input = dialog.locator('input');
  await input.fill(value);
  await dialog.getByRole('button', { name: confirmLabel }).click();
  await expect(page.locator('.modal-panel')).toHaveCount(0);
}

export async function dragBy(page: Page, target: Locator, dx: number, dy: number, steps = 8) {
  const box = await target.boundingBox();
  if (!box) throw new Error('Cannot drag an element without a bounding box');
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  for (let i = 1; i <= steps; i += 1) {
    await page.mouse.move(startX + (dx * i) / steps, startY + (dy * i) / steps);
  }
  await page.mouse.up();
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return { doc: doc.scrollWidth - doc.clientWidth, body: document.body.scrollWidth - window.innerWidth };
  });
  expect(overflow.doc, 'document scroll width').toBeLessThanOrEqual(1);
  expect(overflow.body, 'body scroll width').toBeLessThanOrEqual(1);
}
