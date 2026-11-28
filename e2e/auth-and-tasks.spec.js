const { test, expect } = require('../client/node_modules/@playwright/test');

test.describe('End-to-End: Authentication, Task Management & Session Flow', () => {
  const timestamp = Date.now();
  const testEmail = `e2e.user.${timestamp}@sukham.local`;
  const testPassword = 'MindfulPassword123!';
  const testName = 'Mindful Traveler';
  const taskTitle = `E2E Task Intent ${timestamp}`;

  test('User can complete full journey: signup, dashboard greeting, task creation, completion, and logout', async ({ page }) => {
    // 1. Visit signup page
    await page.goto('/signup');
    await expect(page).toHaveTitle(/Sukham/i);

    // 2. Register new account
    await page.fill('input[name="name"], input#name', testName);
    await page.fill('input[name="email"], input#email', testEmail);
    await page.fill('input[name="password"], input#password', testPassword);
    await page.click('button[type="submit"]');

    // 3. Wait for redirect to Dashboard
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/app', { timeout: 10000 });

    // Verify mindful header and greeting are visible
    const headerGreeting = page.locator('.header-greeting, h1');
    await expect(headerGreeting).toBeVisible();

    // 4. Create a new task
    const taskInput = page.locator('#task-title-input');
    await expect(taskInput).toBeVisible();
    await taskInput.fill(taskTitle);

    // Select High priority
    const prioritySelect = page.locator('select.task-priority-select');
    if (await prioritySelect.isVisible()) {
      await prioritySelect.selectOption('high');
    }

    // Submit task form
    await page.click('button[type="submit"].btn-primary, .task-form-simple button[type="submit"]');

    // 5. Verify task appears in task list
    const createdTaskItem = page.locator(`text=${taskTitle}`);
    await expect(createdTaskItem).toBeVisible({ timeout: 5000 });

    // 6. Complete task
    const checkbox = page.locator('.task-checkbox-btn, input[type="checkbox"]').first();
    if (await checkbox.isVisible()) {
      await checkbox.click();
    }

    // 7. Verify navigation to Settings
    await page.goto('/settings');
    await expect(page.locator('text=Security & Session, text=Security')).toBeVisible({ timeout: 5000 });

    // 8. Sign out
    const logoutBtn = page.locator('button:has-text("Sign Out"), button:has-text("Log out")').first();
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
    }

    // 9. Login again with created account
    await page.goto('/login');
    await page.fill('input[name="email"], input#email', testEmail);
    await page.fill('input[name="password"], input#password', testPassword);
    await page.click('button[type="submit"]');

    // 10. Confirm dashboard reloads successfully
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/app', { timeout: 10000 });
  });
});
