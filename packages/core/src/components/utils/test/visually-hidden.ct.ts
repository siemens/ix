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

regressionTest.describe('ix-visually-hidden-focusable', () => {
  const skipLink = `<a class="ix-visually-hidden-focusable" href="#main">Skip to main content</a><main id="main" tabindex="-1">Main content</main>`;

  regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
    await mount(skipLink);

    const link = page.getByRole('link', { name: 'Skip to main content' });
    await expect(link).toHaveAccessibleName('Skip to main content');
    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);

    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
  });

  regressionTest('is hidden while unfocused', async ({ mount, page }) => {
    await mount(skipLink);

    const boundingBox = await page
      .getByRole('link', { name: 'Skip to main content' })
      .boundingBox();

    expect(boundingBox?.width).toBeLessThanOrEqual(1);
    expect(boundingBox?.height).toBeLessThanOrEqual(1);
  });

  regressionTest(
    'becomes visible on keyboard focus',
    async ({ mount, page }) => {
      await mount(skipLink);

      const link = page.getByRole('link', { name: 'Skip to main content' });
      await page.keyboard.press('Tab');

      await expect(link).toBeFocused();

      const boundingBox = await link.boundingBox();
      expect(boundingBox?.width).toBeGreaterThan(1);
      expect(boundingBox?.height).toBeGreaterThan(1);

      await page.keyboard.press('Tab');
      const hiddenBox = await link.boundingBox();
      expect(hiddenBox?.width).toBeLessThanOrEqual(1);
      expect(hiddenBox?.height).toBeLessThanOrEqual(1);
    }
  );

  regressionTest(
    'becomes visible when a descendant receives focus',
    async ({ mount, page }) => {
      await mount(
        `<div class="ix-visually-hidden-focusable"><a href="#main">Skip to main content</a></div><main id="main" tabindex="-1">Main content</main>`
      );

      const container = page.locator('.ix-visually-hidden-focusable');
      const hiddenBox = await container.boundingBox();
      expect(hiddenBox?.width).toBeLessThanOrEqual(1);
      expect(hiddenBox?.height).toBeLessThanOrEqual(1);

      await page.keyboard.press('Tab');
      await expect(
        page.getByRole('link', { name: 'Skip to main content' })
      ).toBeFocused();

      const visibleBox = await container.boundingBox();
      expect(visibleBox?.width).toBeGreaterThan(1);
      expect(visibleBox?.height).toBeGreaterThan(1);
    }
  );
});
