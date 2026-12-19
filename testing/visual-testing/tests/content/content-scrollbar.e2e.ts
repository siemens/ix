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

// Headless Chromium hides scrollbars unless this flag is dropped. The
// snapshots show the bar on the content edge, first on a short page and then
// after the page grows.
regressionTest.use({
  launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
});

regressionTest.describe('content', () => {
  regressionTest('scrollbar at content edge', async ({ page }) => {
    await page.goto('content/scrollbar');
    await expect(page.locator('ix-content')).toHaveAttribute('hydrated');
    await expect(page.locator('#action')).toBeVisible();

    expect(await page.screenshot()).toMatchSnapshot();

    await page.locator('#filler').evaluate((element) => {
      element.style.height = '2000px';
    });

    expect(await page.screenshot()).toMatchSnapshot();
  });
});
