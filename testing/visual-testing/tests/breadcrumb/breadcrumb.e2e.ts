/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from '@playwright/test';
import { focusWithKeyboard, regressionTest } from '@utils/test';

regressionTest.describe('breadcrumb', () => {
  regressionTest('basic', async ({ page }) => {
    await page.goto('breadcrumb/basic');

    await page.waitForTimeout(1000);
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });

  regressionTest('lazyLoaded', async ({ page }) => {
    await page.goto('breadcrumb/lazyLoaded');
    const nextButton = page.getByRole('button', {
      name: 'Show next breadcrumb items',
    });
    await nextButton.click();
    // Menu items are slotted into the dropdown button host, not the trigger
    await expect(
      page
        .locator('ix-dropdown-button.next-button')
        .getByRole('menuitem', { name: 'Next Item 1' })
    ).toBeVisible();

    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });
});

regressionTest('should show focus-visible outline', async ({ mount, page }) => {
  const container = await mount(
    `<div style="padding: 0.5rem; width: fit-content">
      <ix-breadcrumb><ix-breadcrumb-item label="Home"></ix-breadcrumb-item><ix-breadcrumb-item label="Page"></ix-breadcrumb-item></ix-breadcrumb>
    </div>`
  );

  await focusWithKeyboard(page, page.locator('ix-breadcrumb-item >> nth=0'));

  expect(
    await container.screenshot({ animations: 'disabled' })
  ).toMatchSnapshot();
});
