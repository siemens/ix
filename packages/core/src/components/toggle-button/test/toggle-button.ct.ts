/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Page } from '@playwright/test';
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

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`<ix-toggle-button pressed>Toggle</ix-toggle-button>`);

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-toggle-button>Toggle</ix-toggle-button>`);

  const toggleButton = page.locator('ix-toggle-button');
  await expect(toggleButton).toHaveAttribute('hydrated');
  await expect(toggleButton.getByRole('button')).toHaveAttribute(
    'aria-pressed',
    'false'
  );
});

regressionTest(
  'pressed secondary uses the active accent border at rest and while clicked',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle-button variant="secondary" pressed>Toggle</ix-toggle-button>`
    );

    const button = page.locator('ix-toggle-button').getByRole('button');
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

    const button = page.locator('ix-toggle-button').getByRole('button');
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
