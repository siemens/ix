/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from '@playwright/test';
import { regressionTest } from '@utils/test';

regressionTest.describe('inline-notification', () => {
  regressionTest('basic', async ({ page }) => {
    await page.goto('inline-notification/basic');
    await expect(
      page.locator('ix-inline-notification .action').first()
    ).toBeVisible();
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });
});
