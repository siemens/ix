/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from '@playwright/test';
import { iconStar } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-toggle-button>Dark</ix-toggle-button>`);

  await expect(page.locator('ix-toggle-button')).toHaveAttribute('hydrated');
});

regressionTest(
  'restores icon name when text is removed',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle-button icon="star"><span>Favorites</span></ix-toggle-button>`,
      { icons: { iconStar } }
    );
    await expect(
      page.getByRole('button', { name: 'Favorites', exact: true })
    ).toHaveCount(1);

    await page.locator('ix-toggle-button span').evaluate((el) => el.remove());

    await expect(
      page.getByRole('button', { name: 'Star', exact: true })
    ).toHaveCount(1);
  }
);

regressionTest('hidden text keeps icon name', async ({ mount, page }) => {
  await mount(
    `<ix-toggle-button icon="star"><span hidden>Favorites</span></ix-toggle-button>`,
    { icons: { iconStar } }
  );

  await expect(
    page.getByRole('button', { name: 'Star', exact: true })
  ).toHaveCount(1);
});

regressionTest('accessible name', async ({ mount, page }) => {
  await mount(
    `
    <ix-toggle-button>Dark</ix-toggle-button>
    <ix-toggle-button icon="star">Favorites</ix-toggle-button>
    <ix-toggle-button icon="star" aria-label="Pin">Starred</ix-toggle-button>
    <ix-toggle-button icon="star"></ix-toggle-button>
  `,
    { icons: { iconStar } }
  );

  await expect(
    page.getByRole('button', { name: 'Dark', exact: true })
  ).toHaveCount(1);
  await expect(
    page.getByRole('button', { name: 'Favorites', exact: true })
  ).toHaveCount(1);
  await expect(
    page.getByRole('button', { name: 'Pin', exact: true })
  ).toHaveCount(1);
  await expect(
    page.getByRole('button', { name: 'Star', exact: true })
  ).toHaveCount(1);
});

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(
    `
    <ix-toggle-button>Dark</ix-toggle-button>
    <ix-toggle-button icon="star">Favorites</ix-toggle-button>
    <ix-toggle-button icon="star"></ix-toggle-button>
  `,
    { icons: { iconStar } }
  );

  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
});
