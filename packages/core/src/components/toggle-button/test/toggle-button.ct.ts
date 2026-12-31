/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Page } from '@playwright/test';
import { iconStar } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

/** Resolves a system color token to the computed `rgb()` value of the active theme. */
const resolveColorToken = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${name})`;
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);

regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
  await mount(
    `
    <ix-toggle-button>Dark</ix-toggle-button>
    <ix-toggle-button pressed>Pressed</ix-toggle-button>
    <ix-toggle-button icon="star">Favorites</ix-toggle-button>
    <ix-toggle-button icon="star"></ix-toggle-button>
  `,
    { icons: { iconStar } }
  );

  await expect(page.locator('ix-toggle-button').first()).toHaveAttribute(
    'hydrated'
  );
  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-toggle-button>Dark</ix-toggle-button>`);

  await expect(page.locator('ix-toggle-button')).toHaveAttribute('hydrated');
  await expect(
    page.getByRole('button', { name: 'Dark', exact: true })
  ).toHaveAttribute('aria-pressed', 'false');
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
  'pressed secondary uses the active accent border at rest and while clicked',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle-button variant="secondary" pressed>Toggle</ix-toggle-button>`
    );

    const button = page.getByRole('button', { name: 'Toggle', exact: true });
    await expect(button).toHaveAttribute('aria-pressed', 'true');

    const accentActive = await resolveColorToken(
      page,
      '--si-sys-color-border-accent-active'
    );
    const accentHover = await resolveColorToken(
      page,
      '--si-sys-color-border-accent-hover'
    );
    expect(accentActive).not.toBe(accentHover);

    await expect(button).toHaveCSS('border-top-color', accentActive);

    await button.hover();
    await expect(button).toHaveCSS('border-top-color', accentHover);

    await page.mouse.down();
    await expect(button).toHaveCSS('border-top-color', accentActive);
    await page.mouse.up();
  }
);

regressionTest(
  'pressed primary uses the active accent background at rest and while clicked',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle-button variant="primary" pressed>Toggle</ix-toggle-button>`
    );

    const button = page.getByRole('button', { name: 'Toggle', exact: true });
    await expect(button).toHaveAttribute('aria-pressed', 'true');

    const accentActive = await resolveColorToken(
      page,
      '--si-sys-color-background-accent-active'
    );
    const accentHover = await resolveColorToken(
      page,
      '--si-sys-color-background-accent-hover'
    );
    expect(accentActive).not.toBe(accentHover);

    await expect(button).toHaveCSS('background-color', accentActive);

    await button.hover();
    await expect(button).toHaveCSS('background-color', accentHover);

    await page.mouse.down();
    await expect(button).toHaveCSS('background-color', accentActive);
    await page.mouse.up();
  }
);
