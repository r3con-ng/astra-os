import { expect, test } from '@playwright/test';
import { confirmDialog, fillPrompt, gotoDemo, openViaLauncher, unlockDemo, windowFor } from './helpers';

test.describe('local persistence and reset', () => {
  test.describe.configure({ timeout: 120_000 });

  test('files, notes, settings, tasks, simulated installs and open windows survive a reload', async ({ page }) => {
    await gotoDemo(page);

    // 1. Notes: create a note and wait for autosave.
    const notes = await openViaLauncher(page, 'Notes');
    await notes.getByRole('button', { name: 'New' }).click();
    await fillPrompt(page, 'persist-note.md', 'Create note');
    await notes.locator('.notes-textarea').fill('# Persisted heading\n\nThis note should survive a full page reload.');
    await expect(notes.locator('.notes-save-state')).toContainText('Saved to virtual workspace');
    await notes.locator('.win-dot-close').click();
    await expect(page.locator('.window[data-app="notes"]')).toHaveCount(0);

    // 2. Planner: add a task.
    const planner = await openViaLauncher(page, 'Planner');
    await planner.getByPlaceholder('e.g. Revise photosynthesis notes').fill('Persisted study task');
    await planner.getByRole('button', { name: 'Add task' }).click();
    await expect(planner.locator('.planner-task', { hasText: 'Persisted study task' })).toBeVisible();
    await planner.locator('.win-dot-close').click();

    // 3. Software: simulate an install.
    const software = await openViaLauncher(page, 'Software');
    const firstCard = software.locator('.sw-card').first();
    const packageName = (await firstCard.locator('h3, .sw-card-name, strong').first().textContent())?.trim() ?? '';
    await firstCard.getByRole('button', { name: /Install \(simulated\)/i }).click();
    await expect(firstCard.locator('.sw-installed-chip', { hasText: /Installed in demo/i })).toBeVisible({ timeout: 10_000 });
    await software.locator('.win-dot-close').click();

    // 4. Settings: light theme, coral accent, 24-hour clock. Keep this window open.
    const settings = await openViaLauncher(page, 'Settings');
    await settings.locator('.set-theme-card.is-light').click();
    await settings.locator('.set-accent[aria-label="Accent: Coral"]').click();
    await settings.locator('.set-nav-item', { hasText: 'Language & clock' }).click();
    const clockSwitch = settings.getByRole('switch', { name: 'Use 24-hour clock' });
    await expect(clockSwitch).toBeChecked();
    await clockSwitch.click();
    await expect(clockSwitch).not.toBeChecked();

    const root = page.locator('.desktop-root');
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect
      .poll(() => root.evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim()))
      .toBe('#fa9c9c');

    // Reload: lock screen returns; everything else is restored from this browser.
    await page.reload();
    await expect(page.getByTestId('lock-screen')).toBeVisible();
    await unlockDemo(page);

    // Preferences and the open Settings window survived.
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect
      .poll(() => root.evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim()))
      .toBe('#fa9c9c');
    const restoredSettings = windowFor(page, 'Settings');
    await expect(restoredSettings).toBeVisible();
    await restoredSettings.locator('.set-nav-item', { hasText: 'Language & clock' }).click();
    await expect(restoredSettings.getByRole('switch', { name: 'Use 24-hour clock' })).not.toBeChecked();
    await restoredSettings.locator('.win-dot-close').click();

    // Notes and their content survived, including in the virtual Files app.
    const notesAfter = await openViaLauncher(page, 'Notes');
    await expect(notesAfter.locator('.notes-list-item', { hasText: 'persist note' })).toBeVisible();
    await notesAfter.locator('.notes-list-item', { hasText: 'persist note' }).click();
    await expect(notesAfter.locator('.notes-preview')).toContainText('This note should survive a full page reload.');
    await expect(notesAfter.locator('.notes-preview h1')).toHaveText('Persisted heading');
    await notesAfter.locator('.win-dot-close').click();

    const files = await openViaLauncher(page, 'Files');
    await files.locator('.files-place', { hasText: 'Notes' }).click();
    await expect(files.locator('.files-item', { hasText: 'persist-note.md' })).toBeVisible();
    await files.locator('.win-dot-close').click();

    // Planner task survived.
    const plannerAfter = await openViaLauncher(page, 'Planner');
    await expect(plannerAfter.locator('.planner-task', { hasText: 'Persisted study task' })).toBeVisible();
    await plannerAfter.locator('.win-dot-close').click();

    // Simulated install survived and is labelled as demo-only.
    const softwareAfter = await openViaLauncher(page, 'Software');
    await softwareAfter.getByRole('tab', { name: /Installed \(1\)/ }).click();
    await expect(softwareAfter.locator('.sw-card')).toContainText(packageName);
    await softwareAfter.locator('.win-dot-close').click();
  });

  test('Reset everything clears files, preferences, tasks, progress, installs and windows', async ({ page }) => {
    await gotoDemo(page);

    // Create data across several apps.
    const notes = await openViaLauncher(page, 'Notes');
    await notes.getByRole('button', { name: 'New' }).click();
    await fillPrompt(page, 'disposable-note.md', 'Create note');
    await notes.locator('.notes-textarea').fill('# Throwaway\n\nShould disappear after reset.');
    await expect(notes.locator('.notes-save-state')).toContainText('Saved to virtual workspace');
    await notes.locator('.win-dot-close').click();

    const planner = await openViaLauncher(page, 'Planner');
    await planner.getByPlaceholder('e.g. Revise photosynthesis notes').fill('Temporary task');
    await planner.getByRole('button', { name: 'Add task' }).click();
    await planner.locator('.win-dot-close').click();

    const settings = await openViaLauncher(page, 'Settings');
    await settings.locator('.set-theme-card.is-light').click();
    await settings.locator('.set-nav-item', { hasText: 'Privacy & data' }).click();
    await expect(page.locator('.desktop-root')).toHaveAttribute('data-theme', 'light');
    await expect(settings).toContainText('no server, no account and no analytics');

    await settings.getByRole('button', { name: 'Reset everything' }).click();
    const dialog = page.locator('.modal-panel');
    await expect(dialog).toContainText('cannot be undone');
    await confirmDialog(page, 'Reset everything');

    // Windows close, defaults return and the welcome card greets a fresh start.
    await expect(page.locator('.window')).toHaveCount(0);
    await expect(page.locator('.desktop-root')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('.toast').filter({ hasText: /Demo reset to a fresh start/i })).toBeVisible();
    await expect(page.locator('.welcome-card')).toBeVisible();
    await page.locator('.welcome-actions .btn-ghost').click();
    await expect(page.locator('.welcome-card')).toHaveCount(0);

    // The disposable note is gone from Notes and Files.
    const notesAfter = await openViaLauncher(page, 'Notes');
    await expect(notesAfter.locator('.notes-list-item', { hasText: 'disposable note' })).toHaveCount(0);
    await expect(notesAfter.locator('.notes-list-item', { hasText: 'welcome' })).toBeVisible();
    await notesAfter.locator('.win-dot-close').click();

    const files = await openViaLauncher(page, 'Files');
    await files.locator('.files-place', { hasText: 'Notes' }).click();
    await expect(files.locator('.files-item', { hasText: 'disposable-note.md' })).toHaveCount(0);
    await files.locator('.win-dot-close').click();

    // Tasks and installs are back to seed values.
    const plannerAfter = await openViaLauncher(page, 'Planner');
    await expect(plannerAfter.locator('.planner-task', { hasText: 'Temporary task' })).toHaveCount(0);
    await plannerAfter.locator('.win-dot-close').click();

    const softwareAfter = await openViaLauncher(page, 'Software');
    await expect(softwareAfter.getByRole('tab', { name: /Installed \(0\)/ })).toBeVisible();
    await softwareAfter.locator('.win-dot-close').click();

    // Reload confirms the reset persisted.
    await page.reload();
    await expect(page.getByTestId('lock-screen')).toBeVisible();
    await unlockDemo(page);
    await expect(page.locator('.desktop-root')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('.window')).toHaveCount(0);
  });
});
