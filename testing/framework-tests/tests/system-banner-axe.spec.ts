/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, test } from '@playwright/test';
import { createAxeBuilder, waitForReadiness } from './utils';

// Scoped to ix-application: the preview page wraps examples in its own main.
test('system banner - accessibility check', async ({ page }) => {
  await page.goto('/preview/system-banner');
  await waitForReadiness(page);

  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await skipLink.focus();
  await expect(page.getByRole('button', { name: 'Details' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Details' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Close banner' })
  ).toBeFocused();

  const results = await createAxeBuilder(page)
    .include('ix-application')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});
