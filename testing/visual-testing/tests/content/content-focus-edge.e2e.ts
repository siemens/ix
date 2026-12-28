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

// Scrollbars are hidden in headless Chromium by default; this snapshot covers
// their position next to the focus outline.
regressionTest.use({
  launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
});

regressionTest.describe('content', () => {
  regressionTest('focus outline at edges', async ({ page }) => {
    await page.goto('content/focus-edge');

    const input = page.getByRole('textbox', { name: 'Input at left edge' });
    await input.focus();
    await expect(input).toBeFocused();

    expect(await page.screenshot()).toMatchSnapshot();
  });
});
