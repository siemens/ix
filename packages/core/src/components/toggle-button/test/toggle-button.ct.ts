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

const resolveColor = (token: string) => {
  const probe = document.createElement('div');
  probe.style.color = `var(${token})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-toggle-button>Toggle</ix-toggle-button>`);

  await expect(page.locator('ix-toggle-button')).toHaveAttribute('hydrated');
  await expect(
    page.locator('ix-toggle-button').getByRole('button')
  ).toHaveAttribute('aria-pressed', 'false');
});

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(
    `
    <ix-toggle-button>Dark</ix-toggle-button>
    <ix-toggle-button pressed>Pressed</ix-toggle-button>
    <ix-toggle-button icon="star">Favorites</ix-toggle-button>
    <ix-toggle-button icon="star"></ix-toggle-button>
  `,
    { icons: { iconStar } }
  );

  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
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

regressionTest(
  'pressed secondary button uses the accent active text and border',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle-button variant="secondary" pressed>Pressed</ix-toggle-button>`
    );

    const accentActiveText = await page.evaluate(
      resolveColor,
      '--si-sys-color-text-accent-active'
    );
    const accentActiveBorder = await page.evaluate(
      resolveColor,
      '--si-sys-color-border-accent-active'
    );

    const button = page.locator('ix-toggle-button').getByRole('button');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveCSS('color', accentActiveText);
    await expect(button).toHaveCSS('border-top-color', accentActiveBorder);
  }
);
