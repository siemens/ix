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

regressionTest.describe('inline-notification', () => {
  regressionTest('basic', async ({ page }) => {
    await page.goto('inline-notification/basic');
    await expect(
      page.locator('ix-inline-notification .action').first()
    ).toBeVisible();
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });

  regressionTest('compact', async ({ page }) => {
    await page.goto('inline-notification/basic');
    await page
      .locator('html')
      .evaluate((element) =>
        element.setAttribute('data-ix-density', 'compact')
      );
    await expect(
      page.locator('ix-inline-notification .action').first()
    ).toBeVisible();
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });

  regressionTest('states', async ({ mount, page }) => {
    const container = await mount(
      `<div style="display: grid; gap: 0.5rem; padding: 0.5rem; width: 40rem">
        <ix-inline-notification class="small-notification" heading="Title" message="Message" dismissible></ix-inline-notification>
        <ix-inline-notification class="large-notification" size="large" heading="Title" message="Message" dismissible></ix-inline-notification>
      </div>`
    );
    await page
      .locator('ix-inline-notification.small-notification')
      .evaluate((element) =>
        Object.assign(element, { actions: [{ id: 'action', label: 'Action' }] })
      );
    await page
      .locator('ix-inline-notification.large-notification')
      .evaluate((element) =>
        Object.assign(element, {
          actions: [
            { id: 'action-1', label: 'Action 1' },
            { id: 'action-2', label: 'Link action', href: '#' },
          ],
        })
      );

    const small = page.locator('ix-inline-notification.small-notification');
    const large = page.locator('ix-inline-notification.large-notification');
    const smallAction = small.getByRole('button', { name: 'Action' });

    await focusWithKeyboard(
      page,
      large.getByRole('button', { name: 'Close notification' })
    );
    await smallAction.hover();
    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot('states-close-focus-action-hover.png');

    // Shift+Tab from the close button lands on the link action
    await focusWithKeyboard(
      page,
      large.getByRole('link', { name: 'Link action' }),
      { key: 'Shift+Tab' }
    );
    await page.mouse.move(0, 0);
    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot('states-link-focus.png');

    await smallAction.hover();
    await page.mouse.down();
    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot('states-action-active.png');
    await page.mouse.up();
  });

  regressionTest('close button hover and active', async ({ page }) => {
    await page.goto('inline-notification/basic');
    // Keep notifications open when the press completes as a click
    await page.evaluate(() =>
      document.addEventListener('closeClick', (event) => event.preventDefault())
    );

    for (const variant of VARIANTS) {
      const notification = page
        .locator(`ix-inline-notification.one-action[variant="${variant}"]`)
        .first();

      await notification
        .getByRole('button', { name: 'Close notification' })
        .hover();
      expect(
        await notification.screenshot({ animations: 'disabled' })
      ).toMatchSnapshot(`close-hover-${variant}.png`);

      await page.mouse.down();
      expect(
        await notification.screenshot({ animations: 'disabled' })
      ).toMatchSnapshot(`close-active-${variant}.png`);
      await page.mouse.up();
    }
  });
});
