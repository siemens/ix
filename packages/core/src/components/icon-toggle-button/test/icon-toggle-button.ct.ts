/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { iconRocket } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(
    `
    <ix-icon-toggle-button icon="rocket" aria-label="Enabled"></ix-icon-toggle-button>
    <ix-icon-toggle-button icon="rocket" aria-label="Disabled" disabled></ix-icon-toggle-button>
  `,
    { icons: { iconRocket } }
  );

  const buttons = page.locator('ix-icon-toggle-button');
  await expect(buttons).toHaveCount(2);
  for (const button of await buttons.all()) {
    await expect(button).toHaveAttribute('hydrated');
  }

  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-icon-toggle-button icon="rocket"></ix-icon-toggle-button>`, {
    icons: { iconRocket },
  });

  const button = page.locator('ix-icon-toggle-button');
  await expect(button).toHaveAttribute('hydrated');
  await expect(button.locator('ix-icon')).toBeVisible();
});

regressionTest(
  'should not propagate click or emit pressedChange when disabled',
  async ({ mount, page }) => {
    await mount(
      `<div id="parent"><ix-icon-toggle-button icon="rocket" disabled></ix-icon-toggle-button></div>`,
      { icons: { iconRocket } }
    );
    const button = page.locator('ix-icon-toggle-button');
    await expect(button).toHaveAttribute('hydrated');

    const counter = await page.locator('#parent').evaluateHandle((parent) => {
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

regressionTest(
  'defaults to a 32px host and 20px glyph',
  async ({ mount, page }) => {
    await mount(
      `<ix-icon-toggle-button icon="rocket"></ix-icon-toggle-button>`,
      {
        icons: { iconRocket },
      }
    );

    const button = page.locator('ix-icon-toggle-button');
    await expect(button).toHaveAttribute('hydrated');
    await expect(button).toHaveClass(/btn-icon-32/);
    await expect(button.locator('ix-icon')).toHaveClass(/size-20/);
  }
);

regressionTest(
  'size 24 keeps a 32px host and 24px glyph',
  async ({ mount, page }) => {
    await mount(
      `<ix-icon-toggle-button icon="rocket" size="24"></ix-icon-toggle-button>`,
      {
        icons: { iconRocket },
      }
    );

    const button = page.locator('ix-icon-toggle-button');
    await expect(button).toHaveAttribute('hydrated');
    await expect(button).toHaveClass(/btn-icon-32/);
    await expect(button.locator('ix-icon')).toHaveClass(/size-24/);
  }
);
