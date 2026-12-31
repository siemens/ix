/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from '@playwright/test';
import { focusWithKeyboard, regressionTest } from '@utils/test';

const VARIANTS = [
  'information',
  'success',
  'caution',
  'warning',
  'error',
  'danger',
  'critical',
];

regressionTest.describe('system-banner', () => {
  regressionTest('basic', async ({ page }) => {
    await page.goto('system-banner/basic');
    await expect(
      page.locator('ix-system-banner .action').first()
    ).toBeVisible();
    await expect(page.locator('ix-application')).toHaveClass(/banner-visible/);
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });

  regressionTest('compact', async ({ page }) => {
    await page.goto('system-banner/basic');
    await page
      .locator('html')
      .evaluate((element) =>
        element.setAttribute('data-ix-density', 'compact')
      );
    await expect(
      page.locator('ix-system-banner .action').first()
    ).toBeVisible();
    await expect(page.locator('ix-application')).toHaveClass(/banner-visible/);
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });

  regressionTest('states', async ({ mount, page }) => {
    const container = await mount(
      `<div style="display: grid; gap: 0.5rem; padding: 0.5rem; width: 40rem">
        <ix-system-banner class="first" message="Message" dismissible has-icon></ix-system-banner>
        <ix-system-banner class="second" message="Message" dismissible has-icon></ix-system-banner>
      </div>`
    );
    await page
      .locator('ix-system-banner')
      .evaluateAll((elements) =>
        elements.forEach((element) =>
          Object.assign(element, { action: { id: 'action', label: 'Action' } })
        )
      );

    const first = page.locator('ix-system-banner.first');
    const second = page.locator('ix-system-banner.second');
    const firstAction = first.getByRole('button', { name: 'Action' });

    await focusWithKeyboard(
      page,
      second.getByRole('button', { name: 'Close banner' })
    );
    await firstAction.hover();
    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot('states-close-focus-action-hover.png');

    // Shift+Tab from the close button lands on the action
    await focusWithKeyboard(
      page,
      second.getByRole('button', { name: 'Action' }),
      { key: 'Shift+Tab' }
    );
    await page.mouse.move(0, 0);
    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot('states-action-focus.png');

    await firstAction.hover();
    await page.mouse.down();
    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot('states-action-active.png');
    await page.mouse.up();
  });

  regressionTest('close button hover and active', async ({ page }) => {
    await page.goto('system-banner/basic');
    // Keep banners open when the press completes as a click
    await page.evaluate(() =>
      document.addEventListener('closeClick', (event) => event.preventDefault())
    );

    for (const variant of VARIANTS) {
      const banner = page
        .locator(`.stack ix-system-banner.with-action[variant="${variant}"]`)
        .first();

      await banner.getByRole('button', { name: 'Close banner' }).hover();
      expect(
        await banner.screenshot({ animations: 'disabled' })
      ).toMatchSnapshot(`close-hover-${variant}.png`);

      await page.mouse.down();
      expect(
        await banner.screenshot({ animations: 'disabled' })
      ).toMatchSnapshot(`close-active-${variant}.png`);
      await page.mouse.up();
    }
  });
});
