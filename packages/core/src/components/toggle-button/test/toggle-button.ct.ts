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

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`
    <ix-toggle-button>Default</ix-toggle-button>
    <ix-toggle-button disabled>Disabled</ix-toggle-button>
    <ix-toggle-button loading>Loading</ix-toggle-button>
  `);

  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-toggle-button>Content</ix-toggle-button>`);

  const button = page.locator('ix-toggle-button');
  await expect(button).toHaveAttribute('hydrated');
  await expect(button).toBeVisible();
});

for (const state of ['disabled', 'loading']) {
  regressionTest(
    `should not propagate click or emit pressedChange when ${state}`,
    async ({ mount, page }) => {
      await mount(
        `<div id="parent"><ix-toggle-button ${state}>Content</ix-toggle-button></div>`
      );
      const button = page.locator('ix-toggle-button');
      await expect(button).toHaveAttribute('hydrated');

      const counter = await page
        .locator('#parent')
        .evaluateHandle((parent) => {
          const count = { clicks: 0, pressedChange: 0 };
          parent.addEventListener('click', () => count.clicks++);
          parent.addEventListener('pressedChange', () => count.pressedChange++);
          return count;
        });

      await button.click({ force: true });

      const result = await counter.evaluate((count) => count);
      expect(result.clicks).toBe(0);
      expect(result.pressedChange).toBe(0);
    }
  );
}
