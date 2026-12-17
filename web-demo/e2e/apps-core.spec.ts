import { readFileSync } from 'node:fs';
import { expect, test, type Locator } from '@playwright/test';
import { fillPrompt, gotoDemo, openViaLauncher } from './helpers';

test.describe('Files app', () => {
  test('navigates folders, creates, uploads, renames, trashes, restores and searches files', async ({ page }) => {
    await gotoDemo(page);
    const files = await openViaLauncher(page, 'Files');
    await expect(files.locator('.files-crumb.is-current')).toHaveText('student');
    await expect(files.locator('.files-item')).toHaveCount(6);

    // Create a folder and open it by double-click.
    await files.getByRole('button', { name: 'New folder' }).click();
    await fillPrompt(page, 'Physics Notes', 'Create');
    const folderItem = files.locator('.files-item', { hasText: 'Physics Notes' });
    await expect(folderItem).toBeVisible();
    await folderItem.dblclick();
    await expect(files.locator('.files-crumb.is-current')).toHaveText('Physics Notes');
    await expect(files.locator('.files-empty')).toContainText('This folder is empty');

    // Create a file inside it.
    await files.getByRole('button', { name: 'New file' }).click();
    await fillPrompt(page, 'formula.md', 'Create');
    const formula = files.locator('.files-item', { hasText: 'formula.md' });
    await expect(formula).toBeVisible();

    // Move it to Trash, find it in Trash and restore it.
    await formula.click();
    await files.locator('.files-actionbar').getByRole('button', { name: 'Move to Trash' }).click();
    await expect(files.locator('.files-item', { hasText: 'formula.md' })).toHaveCount(0);
    await files.locator('.files-place', { hasText: /^Trash/ }).click();
    const trashed = files.locator('.files-item', { hasText: 'formula.md' });
    await expect(trashed).toBeVisible();
    await trashed.click();
    await files.locator('.files-preview').getByRole('button', { name: 'Restore' }).click();
    await expect(trashed).toHaveCount(0);

    // Back home, the restored file lives in its original folder.
    await files.locator('.files-place').first().click();
    await files.locator('.files-item', { hasText: 'Physics Notes' }).dblclick();
    await expect(files.locator('.files-item', { hasText: 'formula.md' })).toBeVisible();
    await files.locator('.files-place').first().click();

    // Upload a text file from the "computer" (Playwright file payload).
    await files.locator('input[type="file"]').first().setInputFiles({
      name: 'upload-notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Notes uploaded from the browser file picker.\n'),
    });
    const uploaded = files.locator('.files-item', { hasText: 'upload-notes.txt' });
    await expect(uploaded).toBeVisible();
    await expect(page.locator('.toast').filter({ hasText: /Imported 1 file/ })).toBeVisible();

    // Preview shows the text content and metadata.
    await uploaded.click();
    await expect(files.locator('.files-preview')).toContainText('Notes uploaded from the browser file picker.');

    // Rename it.
    await files.locator('.files-actionbar').getByRole('button', { name: 'Rename' }).click();
    await fillPrompt(page, 'renamed-upload.txt', 'Rename');
    await expect(files.locator('.files-item', { hasText: 'renamed-upload.txt' })).toBeVisible();
    await expect(uploaded).toHaveCount(0);

    // Search filters the current folder.
    await files.getByLabel('Search all files', { exact: true }).fill('renamed');
    await expect(files.locator('.files-item')).toHaveCount(1);
    await expect(files.locator('.files-summary')).toContainText('1 result');
    await files.getByLabel('Search all files', { exact: true }).fill('');
    await expect(files.locator('.files-item', { hasText: 'renamed-upload.txt' })).toBeVisible();
    await expect(files.locator('.files-item', { hasText: 'Physics Notes' })).toBeVisible();
    await expect(files.locator('.files-item')).toHaveCount(8);

    // Unsupported uploads are rejected with a warning toast.
    await files.locator('input[type="file"]').first().setInputFiles({
      name: 'malware.exe',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('MZ'),
    });
    await expect(page.locator('.toast').filter({ hasText: /This demo imports text, Markdown, JSON, CSV, code, SVG and image files/i })).toBeVisible();
    await expect(files.locator('.files-item', { hasText: 'malware.exe' })).toHaveCount(0);
  });

  test('rejects a malformed JSON import without changing files', async ({ page }) => {
    await gotoDemo(page);
    const files = await openViaLauncher(page, 'Files');
    await expect(files.locator('.files-crumb.is-current')).toHaveText('student');
    await expect(files.locator('.files-item')).toHaveCount(6);
    const before = await files.locator('.files-item').count();
    await files.locator('input[type="file"]').nth(1).setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ "format": "something-else", "version": 1 }'),
    });
    await expect(page.locator('.toast').filter({ hasText: /not an Astra export/i })).toBeVisible();
    await expect(files.locator('.files-item')).toHaveCount(before);
  });

  test('opens a text file with its associated app (Markdown in Notes)', async ({ page }) => {
    await gotoDemo(page);
    const files = await openViaLauncher(page, 'Files');
    await files.locator('.files-place', { hasText: 'Documents' }).click();
    const note = files.locator('.files-item', { hasText: 'welcome.md' });
    await note.click();
    await files.locator('.files-preview').getByRole('button', { name: /Open with Notes/i }).click();
    const notes = page.locator('.window[data-app="notes"]').last();
    await expect(notes).toBeVisible();
    await expect(notes.locator('.notes-title')).toHaveText('welcome');
    await expect(notes.locator('.notes-preview')).toContainText('Welcome to Astra OS');
  });
});

async function runCommand(terminal: Locator, command: string) {
  const input = terminal.getByLabel('Terminal command input');
  await input.fill(command);
  await input.press('Enter');
}

test.describe('Terminal app', () => {
  test('runs allowlisted commands against the virtual filesystem and completes with Tab', async ({ page }) => {
    await gotoDemo(page);
    const term = await openViaLauncher(page, 'Terminal');
    const input = term.getByLabel('Terminal command input');

    await runCommand(term, 'help');
    const output = term.locator('.terminal-scroll');
    await expect(output).toContainText('Astra learning terminal — allowlisted commands only');
    await expect(output).toContainText('No real shell runs here');
    await expect(output.locator('.term-output').last()).toContainText('astrafetch');

    await runCommand(term, 'pwd');
    await expect(output).toContainText('/home/student');

    await runCommand(term, 'mkdir lab-notes');
    await runCommand(term, 'cd lab-notes');
    await runCommand(term, 'pwd');
    await expect(output.locator('.term-output').last()).toContainText('/home/student/lab-notes');

    await runCommand(term, 'touch experiment.txt');
    await runCommand(term, 'ls');
    await expect(output.locator('.term-output').last()).toContainText('experiment.txt');

    await runCommand(term, 'echo namaste');
    await expect(output.locator('.term-output').last()).toContainText('namaste');

    // Tab completion: unique command prefix, then unique file prefix.
    await input.fill('he');
    await input.press('Tab');
    await expect(input).toHaveValue('help');
    await input.fill('');

    await input.fill('cat exp');
    await input.press('Tab');
    await expect(input).toHaveValue('cat experiment.txt');
    await input.fill('');

    await runCommand(term, 'rm experiment.txt');
    await expect(output).toContainText('Moved “experiment.txt” to Trash');

    // Refresh / mount check: the folder exists in Files.
    const files = await openViaLauncher(page, 'Files');
    await expect(files.locator('.files-item', { hasText: 'lab-notes' })).toBeVisible();
    await files.locator('.win-dot-close').click();
  });

  test('blocks shell operators and privilege escalation without real execution', async ({ page }) => {
    await gotoDemo(page);
    const term = await openViaLauncher(page, 'Terminal');
    const output = term.locator('.terminal-scroll');

    await runCommand(term, 'ls | cat /etc/passwd');
    await expect(output).toContainText('Shell operators');
    await expect(output).not.toContainText('root:x:0:0');

    await runCommand(term, 'echo $(whoami)');
    await expect(output).toContainText('Shell operators');

    for (const cmd of ['sudo apt install firefox', 'su root', 'rm -rf /', 'open definitely-not-an-app']) {
      await runCommand(term, cmd);
    }
    await expect(output).toContainText('“sudo” is not available here');
    await expect(output).toContainText('no real system permissions');
    await expect(output).toContainText('“su” is not available here');
    await expect(output).toContainText('rm: / is a protected folder');
    await expect(output).toContainText('open: unknown app “definitely-not-an-app”');
    await expect(output).not.toContainText('Moved “/” to Trash');

    // astrafetch reports the honest status.
    await runCommand(term, 'astrafetch');
    await expect(output).toContainText('Phase 1A infrastructure alpha');
    await expect(output).toContainText('not a real kernel');
    await expect(output).toContainText('Web Demo 2.0');

    // history and clear behave as documented.
    await runCommand(term, 'history');
    await expect(output.locator('.term-output').last()).toContainText('astrafetch');
    await runCommand(term, 'clear');
    await expect(output.locator('.term-command')).toHaveCount(0);
  });
});

test.describe('Notes app', () => {
  test('starts in preview, creates and autosaves a note, and sanitises Markdown previews', async ({ page }) => {
    await gotoDemo(page);
    const notes = await openViaLauncher(page, 'Notes');

    // Initial state: preview of the welcome note, no editor textarea visible.
    await expect(notes.locator('.notes-preview')).toContainText('Welcome to Astra OS');
    await expect(notes.locator('.notes-textarea')).toHaveCount(0);

    // Create a new note; this switches into edit mode.
    await notes.getByRole('button', { name: 'New' }).click();
    await fillPrompt(page, 'physics-revision.md', 'Create note');
    await expect(notes.locator('.notes-title')).toHaveText('physics revision');
    const editor = notes.locator('.notes-textarea');
    await expect(editor).toBeVisible();

    const payload = [
      '# Physics revision',
      '',
      '**Bold idea** with *emphasis* and `inline code`.',
      '',
      '- First point',
      '- Second point',
      '',
      '[safe link](https://example.com/physics)',
      '[unsafe link](javascript:alert(1))',
      '',
      '<script>window.__astraXss = true</script>',
      '<img src=x onerror="window.__astraXss = true">',
    ].join('\n');
    await editor.fill(payload);

    // Autosave settles and shows the saved state.
    await expect(notes.locator('.notes-save-state')).toContainText('Saved to virtual workspace');

    // Preview renders Markdown and strips dangerous HTML / javascript: links.
    await notes.getByRole('button', { name: 'Preview' }).click();
    const preview = notes.locator('.notes-preview');
    await expect(preview.locator('h1')).toHaveText('Physics revision');
    await expect(preview.locator('strong')).toHaveText('Bold idea');
    await expect(preview.locator('li')).toHaveCount(2);
    await expect(preview.locator('a[href="https://example.com/physics"]')).toBeVisible();
    await expect(preview.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(preview.locator('script')).toHaveCount(0);
    await expect(preview.locator('img')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __astraXss?: boolean }).__astraXss)).toBeUndefined();

    // Export downloads the current draft as a real file.
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      notes.getByRole('button', { name: 'Export note' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('physics-revision.md');
    expect(readFileSync(await download.path(), 'utf8')).toContain('# Physics revision');
    await expect(page.locator('.toast').filter({ hasText: /Exported/i })).toBeVisible();

    // The new note is stored in Files → Notes.
    const files = await openViaLauncher(page, 'Files');
    await files.locator('.files-place', { hasText: 'Notes' }).click();
    await expect(files.locator('.files-item', { hasText: 'physics-revision.md' })).toBeVisible();
    await files.locator('.win-dot-close').click();

    // Search notes and delete via the confirm dialog.
    await notes.getByRole('button', { name: 'Write' }).click();
    await notes.getByLabel('Search notes').fill('physics revision');
    await expect(notes.locator('.notes-list-item')).toHaveCount(1);
    await notes.getByLabel('Search notes').fill('');
    await expect(notes.locator('.notes-list-item', { hasText: 'physics revision' })).toHaveCount(1);
    await notes.locator('.notes-list-item', { hasText: 'physics revision' }).click();
    await notes.getByLabel('Move note to Trash').click();
    await expect(page.locator('.modal-panel')).toContainText('Move note to Trash?');
    await page.locator('.modal-panel').getByRole('button', { name: 'Move to Trash' }).click();
    await expect(page.locator('.modal-panel')).toHaveCount(0);
    await expect(notes.locator('.notes-list-item', { hasText: 'physics revision' })).toHaveCount(0);
    await expect(page.locator('.toast').filter({ hasText: /moved to Trash/i })).toBeVisible();
  });
});

test.describe('Education app', () => {
  test('opens a lesson, passes its quiz and records progress', async ({ page }) => {
    await gotoDemo(page);
    const edu = await openViaLauncher(page, 'Education');

    await expect(edu.locator('.edu-card')).toHaveCount(6);
    await expect(edu.locator('.edu-track').first()).toContainText('0 of 6 complete');
    await edu.locator('.edu-card', { hasText: 'Your first Python steps' }).click();

    await expect(edu.locator('.edu-lesson-head h2')).toHaveText('Your first Python steps');
    await expect(edu.locator('.edu-article')).toContainText('Printing something');
    await expect(edu.locator('.edu-article')).toContainText('f-string');

    // Correct answers for this lesson: B, C, B.
    const answers = [1, 2, 1];
    for (let i = 0; i < answers.length; i += 1) {
      await edu.locator('.edu-quiz-item').nth(i).locator('.edu-option').nth(answers[i]).click();
    }
    await edu.getByRole('button', { name: 'Check answers' }).click();

    const result = edu.locator('.edu-result');
    await expect(result).toHaveClass(/is-pass/);
    await expect(result).toContainText('Lesson passed!');
    await expect(result).toContainText('3 of 3 correct');

    await edu.locator('.edu-lesson-top').getByRole('button', { name: 'All lessons' }).click();
    await expect(edu.locator('.edu-track').first()).toContainText('1 of 6 complete');
    await expect(edu.locator('.edu-card', { hasText: 'Your first Python steps' })).toContainText(/Passed/);

    // Reopening starts a fresh attempt; failing it does not undo the saved pass.
    await edu.locator('.edu-card', { hasText: 'Your first Python steps' }).click();
    await expect(edu.locator('.edu-result')).toHaveCount(0);
    const wrong = [0, 0, 0];
    for (let i = 0; i < wrong.length; i += 1) {
      await edu.locator('.edu-quiz-item').nth(i).locator('.edu-option').nth(wrong[i]).click();
    }
    await edu.getByRole('button', { name: 'Check answers' }).click();
    await expect(edu.locator('.edu-result')).toHaveClass(/is-retry/);
    await expect(edu.locator('.edu-result')).toContainText('Almost there');
    await edu.getByRole('button', { name: 'Try again' }).click();
    await expect(edu.locator('.edu-result')).toHaveCount(0);
    await edu.locator('.edu-lesson-top').getByRole('button', { name: 'All lessons' }).click();
    await expect(edu.locator('.edu-track').first()).toContainText('1 of 6 complete');
  });
});

test.describe('Planner app', () => {
  test('adds, completes, filters and deletes tasks on the calendar', async ({ page }) => {
    await gotoDemo(page);
    const planner = await openViaLauncher(page, 'Planner');

    await expect(planner.locator('.planner-day.is-today')).toHaveCount(1);
    const initialCount = await planner.locator('.planner-task').count();
    expect(initialCount).toBeGreaterThan(0);

    // Add a task for today with high priority.
    await planner.getByPlaceholder('e.g. Revise photosynthesis notes').fill('Revise integrals for tomorrow');
    await planner.getByPlaceholder('General').fill('Maths');
    await planner.locator('select').selectOption('high');
    await planner.getByRole('button', { name: 'Add task' }).click();

    const task = planner.locator('.planner-task', { hasText: 'Revise integrals for tomorrow' });
    await expect(task).toBeVisible();
    await expect(task).toContainText('Maths');
    await expect(planner.locator('.planner-task')).toHaveCount(initialCount + 1);

    // Empty input is rejected with an inline error, not a task.
    await planner.getByRole('button', { name: 'Add task' }).click();
    await expect(planner.locator('.planner-form')).toContainText(/Give the task a short title|title/i);
    await expect(planner.locator('.planner-task')).toHaveCount(initialCount + 1);

    // Toggle done through the checkbox.
    const check = task.locator('.planner-check');
    await check.click();
    await expect(task).toHaveClass(/is-done/);
    await expect(check).toHaveAttribute('aria-label', /as not done/);

    // Done filter only shows completed tasks.
    await planner.locator('.planner-filter', { hasText: /^Done/ }).click();
    await expect(planner.locator('.planner-task.is-done')).not.toHaveCount(0);
    await expect(planner.locator('.planner-task:not(.is-done)')).toHaveCount(0);

    // Back to all, delete the new task.
    await planner.locator('.planner-filter', { hasText: /^All/ }).click();
    await task.locator('.planner-del').click();
    await expect(task).toHaveCount(0);
    await expect(planner.locator('.planner-task')).toHaveCount(initialCount);
  });
});

test.describe('About Astra app', () => {
  test('states honest status, links to GitHub and opens the public pages', async ({ page }) => {
    await gotoDemo(page);
    const about = await openViaLauncher(page, 'About Astra');

    await expect(about).toContainText('Phase 1A');
    await expect(about).toContainText('No bootable ISO yet');
    await expect(about).toContainText(/independent/i);

    const github = about.locator('a[href="https://github.com/r3con-ng/astra-os"]');
    await expect(github).toBeVisible();
    await expect(github).toHaveAttribute('target', '_blank');
    await expect(github).toHaveAttribute('rel', /noopener/);
    await expect(github).toHaveAttribute('rel', /noreferrer/);
    await expect(github).toHaveAttribute('rel', /nofollow/);
  });
});
