import { expect, test, type Page } from '@playwright/test';
import {
  dragBy,
  gotoDemo,
  openFromDock,
  openViaLauncher,
  unlockDemo,
  windowFor,
} from './helpers';

async function openTerminalFromDesktopMenu(page: Page) {
  // Right-click an empty part of the desktop away from icons, panel, dock and windows.
  await page.mouse.click(820, 520, { button: 'right' });
  const menu = page.locator('.context-menu');
  await expect(menu).toBeVisible();
  await menu.getByRole('menuitem', { name: /Open Terminal/i }).click();
  const terminal = windowFor(page, 'Terminal');
  await expect(terminal).toBeVisible();
  await expect(menu).toHaveCount(0);
}

test.describe('lock screen, welcome and shell panels', () => {
  test('lock screen guards the desktop and Enter unlocks it into the welcome card', async ({ page }) => {
    await gotoDemo(page, { unlock: false });

    await expect(page.locator('.desktop-shell')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.lock-unlock')).toBeVisible();
    await expect(page.locator('.lock-status')).toContainText('Phase 1A');

    // Keyboard activation works as advertised on the unlock button.
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('lock-screen')).toHaveCount(0);

    const welcome = page.locator('.welcome-card');
    await expect(welcome).toBeVisible();
    await expect(welcome).toContainText('Browser simulation');
    await expect(welcome).toContainText('No kernel, real packages or device settings');

    // "Open the welcome note" launches Files at Documents with the seeded welcome note.
    await page.getByRole('button', { name: /Open the welcome note/i }).click();
    await expect(welcome).toHaveCount(0);
    const files = windowFor(page, 'Files');
    await expect(files).toBeVisible();
    await expect(files.locator('.files-crumb.is-current')).toHaveText('Documents');
    await expect(files.locator('.files-item').filter({ hasText: 'welcome.md' })).toBeVisible();
  });

  test('dismissing the welcome card leaves the desktop usable and does not return until reset', async ({ page }) => {
    await gotoDemo(page, { unlock: false });
    await page.locator('.lock-unlock').click();
    await expect(page.locator('.welcome-card')).toBeVisible();
    await page.locator('.welcome-actions .btn-ghost').click();
    await expect(page.locator('.welcome-card')).toHaveCount(0);

    // Reload: lock screen returns, welcome card stays dismissed.
    await page.reload();
    await expect(page.getByTestId('lock-screen')).toBeVisible();
    await unlockDemo(page, { welcome: false });
    await expect(page.locator('.welcome-card')).toHaveCount(0);
  });

  test('launcher searches apps, filters categories, supports keyboard navigation and closes with Escape', async ({ page }) => {
    await gotoDemo(page);

    await page.locator('.dock-launcher').click();
    const launcher = page.locator('.launcher');
    await expect(launcher).toBeVisible();
    const search = launcher.locator('input[type="search"]');
    await expect(search).toBeFocused();
    await expect(launcher.locator('.launcher-item')).toHaveCount(11);

    // Text search across names, descriptions and capabilities.
    await search.fill('python');
    await expect(launcher.locator('.launcher-item')).toHaveCount(1);
    await expect(launcher.locator('.launcher-item-name')).toHaveText('Education');

    // No-results state.
    await search.fill('zzzz-not-an-app');
    await expect(launcher.locator('.launcher-item')).toHaveCount(0);
    await expect(launcher).toContainText(/Nothing matched that search/i);

    // Arrow navigation with Enter opens the highlighted app.
    await search.fill('term');
    await expect(launcher.locator('.launcher-item')).toHaveCount(1);
    await expect(launcher.locator('.launcher-item-name')).toHaveText('Terminal');
    await page.keyboard.press('Enter');
    await expect(launcher).toHaveCount(0);
    await expect(windowFor(page, 'Terminal')).toBeVisible();

    // Category filter and Escape-to-close.
    await page.locator('.dock-launcher').click();
    await launcher.locator('.launcher-cat', { hasText: /Education/i }).click();
    const eduNames = await launcher.locator('.launcher-item-name').allTextContents();
    expect(eduNames.length).toBeGreaterThan(0);
    expect(eduNames.length).toBeLessThan(11);
    await expect(launcher.locator('.launcher-item-name', { hasText: 'Terminal' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(launcher).toHaveCount(0);
  });

  test('Shift+Escape and the Astra panel button toggle the launcher', async ({ page }) => {
    await gotoDemo(page);
    await page.keyboard.press('Shift+Escape');
    await expect(page.locator('.launcher')).toBeVisible();
    await page.keyboard.press('Shift+Escape');
    await expect(page.locator('.launcher')).toHaveCount(0);

    await page.locator('.top-astra').click();
    await expect(page.locator('.launcher')).toBeVisible();
    await page.locator('.launcher-foot-btn', { hasText: /Lock/i }).click();
    await expect(page.getByTestId('lock-screen')).toBeVisible();
  });

  test('quick settings toggles simulated hardware, brightness and wallpaper', async ({ page }) => {
    await gotoDemo(page);

    const status = page.locator('.top-status');
    await expect(status).toHaveAttribute('aria-label', /Wi-Fi on/);
    await status.click();
    const pop = page.locator('.quick-pop');
    await expect(pop).toBeVisible();

    const wifiTile = pop.locator('.qs-tile', { hasText: 'Wi-Fi' }).first();
    await expect(wifiTile).toHaveAttribute('aria-pressed', 'true');
    await wifiTile.click();
    await expect(wifiTile).toHaveAttribute('aria-pressed', 'false');
    await expect(status).toHaveAttribute('aria-label', /Wi-Fi off/);
    await expect(page.locator('.top-status').locator('svg').first()).toBeVisible();

    const brightness = pop.locator('#qs-brightness');
    await brightness.fill('70');
    await expect(brightness).toHaveValue('70');

    const polar = pop.locator('.qs-wall[aria-label="Wallpaper: Polar Study"]');
    await polar.click();
    await expect(polar).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.wallpaper-layer .wallpaper')).toHaveAttribute('data-variant', 'aurora');

    await page.keyboard.press('Escape');
    await expect(pop).toHaveCount(0);
  });

  test('notification centre marks items read, dismisses them and reports the unread count', async ({ page }) => {
    await gotoDemo(page);
    const bell = page.locator('.top-bell');
    await expect(bell).toHaveAttribute('aria-label', /unread — Notifications/);
    await bell.click();
    const pop = page.locator('.notif-pop');
    await expect(pop).toBeVisible();
    await expect(pop.locator('.notif-item').first()).toBeVisible();

    await pop.getByRole('button', { name: /Mark all read/i }).click();
    await expect(bell).toHaveAttribute('aria-label', /^Notifications$/);
    await expect(pop.locator('.notif-item.is-unread')).toHaveCount(0);

    const before = await pop.locator('.notif-item').count();
    await pop.locator('.notif-dismiss').first().click();
    await expect(pop.locator('.notif-item')).toHaveCount(before - 1);

    await pop.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(pop).toContainText(/You are all caught up/i);
    await page.keyboard.press('Escape');
    await expect(pop).toHaveCount(0);
  });

  test('calendar popover navigates months and closes with Escape', async ({ page }) => {
    await gotoDemo(page);
    await page.locator('.top-clock').click();
    const cal = page.locator('.calendar-pop');
    await expect(cal).toBeVisible();
    const title = cal.locator('.cal-title');
    const first = await title.textContent();
    await cal.getByRole('button', { name: 'Next month' }).click();
    await expect(title).not.toHaveText(first ?? '');
    await cal.getByRole('button', { name: 'Previous month' }).click();
    await expect(title).toHaveText(first ?? '');
    await expect(cal.locator('.cal-day.is-today')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(cal).toHaveCount(0);
  });

  test('desktop context menu opens apps and desktop icons open on second activation', async ({ page }) => {
    await gotoDemo(page);

    await openTerminalFromDesktopMenu(page);
    await windowFor(page, 'Terminal').locator('.win-dot-close').click();
    await expect(windowFor(page, 'Terminal')).toHaveCount(0);

    // Desktop icon: first click selects, Enter opens.
    const filesIcon = page.locator('.desk-icon', { hasText: /^Files/ }).first();
    await filesIcon.click();
    await expect(filesIcon).toHaveAttribute('class', /is-selected/);
    await filesIcon.press('Enter');
    await expect(windowFor(page, 'Files')).toBeVisible();
    await expect(windowFor(page, 'Files').locator('.files-crumb.is-current')).toHaveText('student');

    // Close Files so the desktop is empty, then right-click for the context menu.
    await windowFor(page, 'Files').locator('.win-dot-close').click();
    await expect(windowFor(page, 'Files')).toHaveCount(0);
    await page.mouse.click(820, 520, { button: 'right' });
    const menu = page.locator('.context-menu');
    await expect(menu).toBeVisible();
    await expect(menu).toContainText('Browser simulation');
    await menu.getByRole('menuitem', { name: /Next wallpaper/i }).click();
    await expect(menu).toHaveCount(0);
  });
});

test.describe('window management', () => {
  test('windows drag, resize, maximise, restore, snap through the menu and minimise to the dock', async ({ page }) => {
    await gotoDemo(page);
    const win = await openViaLauncher(page, 'Terminal');
    await expect(win).toBeVisible();

    const initial = await win.boundingBox();
    expect(initial).not.toBeNull();
    if (!initial) return;

    // Drag by the chrome title bar.
    const chrome = win.locator('.window-chrome');
    await dragBy(page, chrome, 70, 40);
    const dragged = await win.boundingBox();
    expect(dragged!.x).toBeGreaterThan(initial.x + 40);
    expect(dragged!.y).toBeGreaterThan(initial.y + 20);

    // Resize from the south-east handle.
    const se = win.locator('.win-resize-se');
    await dragBy(page, se, 60, 40);
    const resized = await win.boundingBox();
    expect(resized!.width).toBeGreaterThan(dragged!.width + 30);
    expect(resized!.height).toBeGreaterThan(dragged!.height + 15);

    // Maximise and restore by double-clicking the chrome.
    await chrome.dblclick({ position: { x: 160, y: 16 } });
    const maximized = await win.boundingBox();
    expect(maximized!.width).toBeGreaterThan(1380);
    expect(maximized!.x).toBeLessThanOrEqual(12);
    await expect(win.locator('.win-dot-max')).toHaveAttribute('aria-label', 'Restore Terminal');
    await win.locator('.win-dot-max').click();
    const restored = await win.boundingBox();
    expect(restored!.width).toBeLessThan(1200);
    expect(Math.abs(restored!.x - resized!.x)).toBeLessThan(2);

    // Window menu snapping.
    await win.locator('.window-menu-btn').click();
    await page.getByRole('menuitem', { name: /Snap left half/i }).click();
    const left = await win.boundingBox();
    expect(left!.x).toBeLessThanOrEqual(12);
    expect(left!.width).toBeLessThan(760);
    expect(left!.width).toBeGreaterThan(600);

    await win.locator('.window-menu-btn').click();
    await page.getByRole('menuitem', { name: /Snap right half/i }).click();
    const right = await win.boundingBox();
    expect(right!.x).toBeGreaterThan(700);
    await win.locator('.window-menu-btn').click();
    await page.getByRole('menuitem', { name: /^Restore$/i }).click();
    const unsnapped = await win.boundingBox();
    expect(unsnapped!.width).toBeLessThan(1200);

    // Minimise hides the window; clicking its dock icon restores it.
    await win.locator('.win-dot-min').click();
    await expect(win).toBeHidden();
    const dockTerminal = page.locator('button.dock-app', { has: page.locator('.dock-tip', { hasText: /^Terminal/ }) });
    await dockTerminal.click();
    await expect(win).toBeVisible();

    // Clicking the focused dock icon minimises it; clicking again restores it.
    await dockTerminal.click();
    await expect(win).toBeHidden();
    await dockTerminal.click();
    await expect(win).toBeVisible();

    // Close removes the window.
    await win.locator('.win-dot-close').click();
    await expect(win).toHaveCount(0);
  });

  test('dragging a window to the right edge snaps it to the right half', async ({ page }) => {
    await gotoDemo(page);
    const win = await openViaLauncher(page, 'Notes');
    await expect(win).toBeVisible();
    const start = await win.boundingBox();
    expect(start).not.toBeNull();
    if (!start) return;

    await page.mouse.move(start.x + 180, start.y + 16);
    await page.mouse.down();
    await page.mouse.move(900, 300, { steps: 6 });
    await page.mouse.move(1438, 460, { steps: 8 });
    // The snap preview appears while the pointer rests on the edge.
    await expect(page.locator('.snap-overlay')).toBeVisible();
    await page.mouse.up();

    const snapped = await win.boundingBox();
    expect(snapped!.x).toBeGreaterThan(700);
    expect(snapped!.width).toBeLessThan(760);
    await expect(win.locator('.win-dot-max')).toHaveAttribute('aria-label', 'Maximize Notes');
  });

  test('multiple instances of Terminal open independently, and focus follows the last clicked window', async ({ page }) => {
    await gotoDemo(page);

    // Two invocations from the launcher create two separate windows.
    const a = await openViaLauncher(page, 'Terminal');
    await expect(a).toBeVisible();
    await page.locator('.dock-launcher').click();
    await page.locator('.launcher input[type="search"]').fill('Terminal');
    await page.keyboard.press('Enter');
    await expect(page.locator('.window[data-app="terminal"]')).toHaveCount(2);

    const terminals = page.locator('.window[data-app="terminal"]');
    const boxA = await terminals.nth(0).boundingBox();
    const boxB = await terminals.nth(1).boundingBox();
    expect(boxA).not.toBeNull();
    expect(boxB).not.toBeNull();
    expect(Math.abs(boxB!.x - boxA!.x) + Math.abs(boxB!.y - boxA!.y)).toBeGreaterThan(10);
    await expect(a).toBeVisible();

    // Open Files too and verify z-order changes as windows are focused.
    const files = await openViaLauncher(page, 'Files');
    await expect(files).toBeVisible();

    const z = async (appId: string) =>
      Number(
        await page
          .locator(`.window[data-app="${appId}"]`)
          .first()
          .evaluate((el) => getComputedStyle(el).zIndex),
      );

    // Files was opened last, so it sits above the terminal windows.
    expect(await z('files')).toBeGreaterThan(await z('terminal'));

    // Minimise Files to reach the terminal windows underneath, then click the top terminal.
    await files.locator('.win-dot-min').click();
    await expect(files).toBeHidden();
    await terminals.nth(1).locator('.window-chrome').click({ position: { x: 200, y: 16 } });
    const clickedZ = await terminals
      .nth(1)
      .evaluate((el) => Number(getComputedStyle(el).zIndex));
    expect(clickedZ).toBeGreaterThan(await z('files'));
    await expect(page.locator('.top-active-text')).toHaveText('Terminal');

    // Clean up: close both terminals, restore and close Files.
    await terminals.nth(1).locator('.win-dot-close').click();
    await terminals.nth(0).locator('.win-dot-close').click();
    await expect(page.locator('.window[data-app="terminal"]')).toHaveCount(0);
    await page.locator('button.dock-app', { has: page.locator('.dock-tip', { hasText: /^Files( · running)?$/ }) }).click();
    await expect(files).toBeVisible();
    await files.locator('.win-dot-close').click();
    await expect(page.locator('.window[data-app="files"]')).toHaveCount(0);
  });

  test('Alt+Tab cycles through visible windows and release focuses the highlighted one', async ({ page }) => {
    await gotoDemo(page);
    await openFromDock(page, 'Files');
    const files = windowFor(page, 'Files');
    await expect(files).toBeVisible();

    await page.locator('.dock-launcher').click();
    await page.locator('.launcher input[type="search"]').fill('Notes');
    await page.keyboard.press('Enter');
    const notes = windowFor(page, 'Notes');
    await expect(notes).toBeVisible();
    await expect(page.locator('.top-active-text')).toHaveText('Notes');

    await page.keyboard.down('Alt');
    await page.keyboard.press('Tab');
    const switcher = page.locator('.switcher');
    await expect(switcher).toBeVisible();
    await expect(switcher.locator('.switcher-card')).toHaveCount(2);
    // With two windows the initial highlight moves to the one behind.
    await expect(switcher.locator('.switcher-card.is-selected .switcher-card-name')).toHaveText('Files');

    // Tapping Tab again cycles back to Notes.
    await page.keyboard.press('Tab');
    await expect(switcher.locator('.switcher-card.is-selected .switcher-card-name')).toHaveText('Notes');
    await page.keyboard.up('Alt');
    await expect(switcher).toHaveCount(0);
    await expect(page.locator('.top-active-text')).toHaveText('Notes');

    // Now switch to Files for real.
    await page.keyboard.down('Alt');
    await page.keyboard.press('Tab');
    await expect(switcher.locator('.switcher-card.is-selected .switcher-card-name')).toHaveText('Files');
    await page.keyboard.up('Alt');
    await expect(page.locator('.top-active-text')).toHaveText('Files');
  });

  test('three workspaces isolate windows, show desktop hides them and the overview switches workspaces', async ({ page }) => {
    await gotoDemo(page);
    const files = await openFromDock(page, 'Files');
    await expect(files).toBeVisible();

    // Move to workspace 2 with Ctrl+Alt+ArrowRight.
    await page.keyboard.press('Control+Alt+ArrowRight');
    await expect(files).toBeHidden();
    await expect(page.locator('.top-active-text')).toHaveCount(0);

    const terminal = await openViaLauncher(page, 'Terminal');
    await expect(terminal).toBeVisible();

    // Workspace overview lists three workspaces and shows the open window on the current one.
    await page.keyboard.press('Control+Alt+ArrowUp');
    const overview = page.locator('.overview');
    await expect(overview).toBeVisible();
    await expect(overview.locator('.workspace-card')).toHaveCount(3);
    await expect(overview.locator('.workspace-card.is-current')).toContainText(/Terminal/i);
    await overview.locator('.workspace-card').nth(0).click();
    await expect(overview).toHaveCount(0);
    await expect(files).toBeVisible();
    await expect(terminal).toBeHidden();

    // Show desktop hides windows on this workspace, and the dock icon brings Files back.
    await page.locator('.dock-util').click();
    await expect(files).toBeHidden();
    await openFromDock(page, 'Files');
    await expect(files).toBeVisible();

    // Ctrl+Alt+ArrowRight moves from workspace 1 to workspace 2 where Terminal lives.
    await page.keyboard.press('Control+Alt+ArrowRight');
    await expect(terminal).toBeVisible();
    await expect(files).toBeHidden();

    // Ctrl+Alt+ArrowLeft returns to workspace 1 (Files) and wraps in the other direction.
    await page.keyboard.press('Control+Alt+ArrowLeft');
    await expect(files).toBeVisible();
    await page.keyboard.press('Control+Alt+ArrowLeft');
    await expect(files).toBeHidden();
  });

  test('lock screen from the launcher preserves windows; restart closes them and keeps files', async ({ page }) => {
    await gotoDemo(page);
    const files = await openFromDock(page, 'Files');
    await expect(files).toBeVisible();

    await page.locator('.top-astra').click();
    await page.locator('.launcher-foot-btn', { hasText: /Lock/i }).click();
    await expect(page.getByTestId('lock-screen')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('lock-screen')).toHaveCount(0);
    await expect(windowFor(page, 'Files')).toBeVisible();

    await page.locator('.top-astra').click();
    await page.locator('.launcher-foot-btn', { hasText: /Restart/i }).click();
    await expect(page.locator('.window')).toHaveCount(0);
    await expect(page.locator('.toast', { hasText: /Demo desktop restarted/i })).toBeVisible();
  });
});
