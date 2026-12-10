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

regressionTest.describe('system-banner', () => {
  regressionTest('basic', async ({ page }) => {
    await page.goto('system-banner/basic');
    await expect(
      page.locator('ix-system-banner .action').first()
    ).toBeVisible();
    await expect(page.locator('ix-application')).toHaveClass(/banner-visible/);
    expect(await page.screenshot({ fullPage: true })).toMatchSnapshot();
  });
});
