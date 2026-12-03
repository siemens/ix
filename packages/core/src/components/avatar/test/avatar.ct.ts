/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { regressionTest, viewPorts } from '@utils/test';

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-avatar aria-label="User"></ix-avatar>`);

  const avatar = page.locator('ix-avatar');
  await expect(avatar).toHaveAttribute('hydrated');
  await expect(avatar).toBeVisible();
});

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(
    `<ix-avatar aria-label="User" username="foo" extra="bar" aria-label-tooltip="myTooltip"></ix-avatar>`
  );

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest.describe('embedded into header', () => {
  regressionTest('accessibility', async ({ page, mount, makeAxeBuilder }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(
      `
      <ix-application-header name="Test">
        <ix-avatar username="John Doe" aria-label="Account menu">
          <ix-dropdown-item label="Action 1"></ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
    );

    await expect(page.locator('ix-avatar')).toHaveAttribute('hydrated');

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  regressionTest(
    'trigger is a menu button named by aria-label',
    async ({ page, mount }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(
        `
      <ix-application-header name="Test">
        <ix-avatar username="John Doe" aria-label="Account menu">
          <ix-dropdown-item label="Action 1"></ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
      );

      const trigger = page.getByRole('button', { name: 'Account menu' });
      await expect(trigger).toBeVisible();
      await expect(trigger).not.toHaveAttribute('role');
      await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }
  );

  regressionTest(
    'trigger falls back to username as accessible name',
    async ({ page, mount }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(
        `
      <ix-application-header name="Test">
        <ix-avatar username="John Doe">
          <ix-dropdown-item label="Action 1"></ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
      );

      await expect(
        page.getByRole('button', { name: 'John Doe', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest('show avatar as clickable', async ({ page, mount }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(
      `
      <ix-application-header name="Test">
        <ix-avatar></ix-avatar>
      </ix-application-header>
    `
    );

    const avatar = page.locator('ix-avatar');

    await expect(avatar.locator('button')).toBeVisible();
  });

  regressionTest(
    'marks the header avatar trigger active while the dropdown is open',
    async ({ page, mount }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(
        `
      <ix-application-header name="Test">
        <ix-avatar>
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
      );

      const avatar = page.locator('ix-avatar');
      const trigger = avatar.locator('button');
      const dropdown = avatar.locator('ix-dropdown');

      await expect(avatar).not.toHaveClass(/\bactive\b/);
      await expect(trigger).not.toHaveClass(/\bactive\b/);

      await trigger.click();
      await expect(dropdown).toHaveClass(/show/);
      await expect(avatar).toHaveClass(/\bactive\b/);
      await expect(trigger).toHaveClass(/\bactive\b/);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');

      await page.keyboard.press('Escape');
      await expect(dropdown).not.toHaveClass(/show/);
      await expect(avatar).not.toHaveClass(/\bactive\b/);
      await expect(trigger).not.toHaveClass(/\bactive\b/);
    }
  );

  regressionTest('show avatar dropdown', async ({ page, mount }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(
      `
      <ix-application-header name="Test">
        <ix-avatar>
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
          <ix-dropdown-item label="Item 3"></ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
    );

    const avatar = page.locator('ix-avatar');
    await avatar.click();

    const dropdown = avatar.locator('ix-dropdown');
    await expect(dropdown).toHaveClass(/show/);
    await expect(
      dropdown.getByRole('menuitem', { name: 'Item 1' })
    ).toBeVisible();
  });

  regressionTest('show user-info', async ({ page, mount }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(
      `
      <ix-application-header name="Test">
        <ix-avatar username="foo" extra="bar">
        </ix-avatar>
      </ix-application-header>
    `
    );

    const avatar = page.locator('ix-avatar');
    await avatar.click();

    const userInfo = avatar.locator('.user-info');
    const username = userInfo.locator('.username');
    const extra = userInfo.locator('.extra');

    await expect(avatar.locator('.user-info')).toBeVisible();

    await expect(username).toHaveText(/foo/);
    await expect(extra).toHaveText(/bar/);

    await expect(avatar.locator('ix-divider')).not.toBeVisible();
  });

  regressionTest(
    'should show divider if a element is slotted',
    async ({ page, mount }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(
        `
      <ix-application-header name="Test">
        <ix-avatar username="foo" extra="bar">
          <ix-dropdown-item>test</ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
      );

      const avatar = page.locator('ix-avatar');
      await avatar.click();

      await expect(avatar.locator('ix-divider')).toBeVisible();
    }
  );

  regressionTest(
    'should hide user info if no username is provided',
    async ({ page, mount }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(
        `
      <ix-application-header name="Test">
        <ix-avatar>
          <ix-dropdown-item>Test</ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
      );

      const avatar = page.locator('ix-avatar');
      await avatar.click();

      const userInfo = avatar.locator('.user-info');

      await expect(userInfo).not.toBeVisible();
      await expect(avatar.locator('ix-divider')).not.toBeVisible();
    }
  );

  regressionTest('should show no tooltip', async ({ page, mount }) => {
    await mount(`<ix-avatar aria-label-tooltip="myTooltip"></ix-avatar>`);

    const avatar = page.locator('ix-avatar');
    await avatar.hover();

    const tooltip = avatar.getByLabel('myTooltip');
    await expect(tooltip).not.toBeAttached();
  });

  regressionTest(
    'should show tooltip text with username or tooltip-text',
    async ({ page, mount }) => {
      await mount(
        `<ix-avatar aria-label-tooltip="myTooltip" username="foo"></ix-avatar>`
      );

      const avatar = page.locator('ix-avatar');
      await avatar.hover();

      const tooltip = avatar.getByLabel('myTooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).toHaveClass(/visible/);
      await expect(tooltip).toHaveText(/foo/);

      await avatar.evaluate((avatar) =>
        avatar.setAttribute('tooltip-text', 'other text')
      );

      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).toHaveClass(/visible/);
      await expect(tooltip).toHaveText(/other text/);
    }
  );

  regressionTest(
    'tooltip should only appear when hovering the button, not hovering entire host element',
    async ({ page, mount }) => {
      await mount(
        `
      <ix-application-header name="Test">
        <ix-avatar username="foo" aria-label-tooltip="avatarTooltip">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-avatar>
      </ix-application-header>
    `
      );

      const avatar = page.locator('ix-avatar');
      const button = avatar.locator('button').first();
      const tooltip = avatar.getByLabel('avatarTooltip');
      const dropdownItem = page.getByRole('menuitem', { name: 'Item 1' });

      await button.hover();
      await expect(tooltip).toHaveClass(/visible/);

      await page.mouse.move(0, 0);
      await button.click();
      await expect(avatar.locator('ix-dropdown')).toHaveClass(/show/);

      await dropdownItem.hover();
      await expect(tooltip).not.toHaveClass(/visible/);

      await button.hover();
      await expect(tooltip).toHaveClass(/visible/);
    }
  );
});
