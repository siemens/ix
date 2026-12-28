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

regressionTest('split layout', async ({ page }) => {
  await page.goto('split-layout');
  const layouts = page.locator('.layouts ix-split-layout');
  await expect(layouts).toHaveCount(4);
  for (const layout of await layouts.all()) {
    await expect(layout).toHaveAttribute('hydrated');
  }

  expect(await page.locator('.layouts').screenshot()).toMatchSnapshot();
});

regressionTest('split layout, splitter focused', async ({ page }) => {
  await page.goto('split-layout');
  const layout = page.locator('#thumb-horizontal');
  await expect(layout).toHaveAttribute('hydrated');
  await layout.getByRole('separator').focus();

  expect(await layout.screenshot()).toMatchSnapshot();
});

regressionTest('split layout, panes', async ({ page }) => {
  await page.goto('split-layout');
  const layout = page.locator('#panes');
  await expect(layout).toHaveAttribute('hydrated');
  await expect(page.getByText('Collapsed')).toBeHidden();

  expect(await page.locator('.panes').screenshot()).toMatchSnapshot();
});
