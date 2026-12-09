/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { iconBulb } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-blind label="Example label">Some content</ix-blind>`);
  const blindElement = page.locator('ix-blind');
  await expect(blindElement).toHaveAttribute('hydrated');
});

regressionTest(
  'collapsed outline and filled share the same host height',
  async ({ mount, page }) => {
    await mount(`
    <ix-blind outline="false" collapsed label="Filled"></ix-blind>
    <ix-blind collapsed label="Outline"></ix-blind>
  `);

    const filled = page.locator('ix-blind').nth(0);
    const outline = page.locator('ix-blind').nth(1);
    await expect(filled).toHaveAttribute('hydrated');
    await expect(outline).toHaveAttribute('hydrated');

    const [filledHeight, outlineHeight] = await Promise.all([
      filled.evaluate((element) => element.getBoundingClientRect().height),
      outline.evaluate((element) => element.getBoundingClientRect().height),
    ]);

    expect(outlineHeight).toBe(filledHeight);
  }
);

regressionTest(
  'status and base blinds share the same header content inset',
  async ({ mount, page }) => {
    await mount(`
      <ix-blind id="base" label="Base"></ix-blind>
      <ix-blind id="status" variant="danger" label="Danger"></ix-blind>
    `);
    await expect(page.locator('#base')).toHaveAttribute('hydrated');
    await expect(page.locator('#status')).toHaveAttribute('hydrated');

    const readChevronLeft = (el: Element) => {
      const icon = el.shadowRoot!.querySelector(
        '.collapse-icon'
      ) as HTMLElement;
      return (
        icon.getBoundingClientRect().left - el.getBoundingClientRect().left
      );
    };

    const baseInset = await page.locator('#base').evaluate(readChevronLeft);
    const statusInset = await page.locator('#status').evaluate(readChevronLeft);
    expect(statusInset).toBe(baseInset);
  }
);

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`
    <ix-blind label="Example label">Some content</ix-blind>
    <ix-blind outline="false" label="Filled"></ix-blind>
    <ix-blind variant="danger" label="Danger"></ix-blind>
    <ix-blind variant="danger" outline="false" label="Danger filled"></ix-blind>
  `);

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest(
  'accessibility without label',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-blind aria-label="Details">Some content</ix-blind>
      <ix-blind>
        <span slot="custom-header">Custom header</span>
        Some content
      </ix-blind>
    `);
    await expect(page.locator('ix-blind').first()).toHaveAttribute('hydrated');

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  }
);

regressionTest.describe('header button accessible name', () => {
  regressionTest('is named by label', async ({ mount, page }) => {
    await mount(`<ix-blind label="Details">Some content</ix-blind>`);

    await expect(
      page.getByRole('button', { name: 'Details', exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Details', exact: true })
    ).toBeVisible();
  });

  regressionTest(
    'is named by aria-label forwarded from host without label',
    async ({ mount, page }) => {
      await mount(`<ix-blind aria-label="Details">Some content</ix-blind>`);
      const blind = page.locator('ix-blind');
      await expect(blind).toHaveAttribute('hydrated');

      await expect(
        page.getByRole('button', { name: 'Details', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('region', { name: 'Details', exact: true })
      ).toBeVisible();
      await expect(blind).not.toHaveAttribute('aria-label');
    }
  );

  regressionTest(
    'prefers aria-label from host over label',
    async ({ mount, page }) => {
      await mount(
        `<ix-blind label="Details" aria-label="Order details">Some content</ix-blind>`
      );

      await expect(
        page.getByRole('button', { name: 'Order details', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'is named by custom-header content without label',
    async ({ mount, page }) => {
      await mount(`
        <ix-blind>
          <span slot="custom-header">Custom header</span>
          Some content
        </ix-blind>
      `);

      await expect(
        page.getByRole('button', { name: 'Custom header', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('region', { name: 'Custom header', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'prefers aria-label from host over custom-header content',
    async ({ mount, page }) => {
      await mount(`
        <ix-blind aria-label="Order details">
          <span slot="custom-header">Custom header</span>
          Some content
        </ix-blind>
      `);

      await expect(
        page.getByRole('button', { name: 'Order details', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('region', { name: 'Order details', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'is not labelled by an empty title without label',
    async ({ mount, page }) => {
      await mount(`
        <ix-blind id="no-label">Some content</ix-blind>
        <ix-blind id="empty-label" label="">Some content</ix-blind>
        <ix-blind id="blank-label" label="   ">Some content</ix-blind>
      `);

      for (const id of ['no-label', 'empty-label', 'blank-label']) {
        const blind = page.locator(`#${id}`);
        await expect(blind).toHaveAttribute('hydrated');
        await expect(blind.getByRole('button')).not.toHaveAttribute(
          'aria-labelledby'
        );
      }
    }
  );

  regressionTest(
    'falls back to label when aria-label is blank',
    async ({ mount, page }) => {
      await mount(
        `<ix-blind label="Details" aria-label="   ">Some content</ix-blind>`
      );
      const blind = page.locator('ix-blind');
      await expect(blind).toHaveAttribute('hydrated');

      await expect(
        page.getByRole('button', { name: 'Details', exact: true })
      ).toBeVisible();
      await expect(blind).not.toHaveAttribute('aria-label');
    }
  );

  regressionTest(
    'ignores blank aria-label without label',
    async ({ mount, page }) => {
      await mount(`<ix-blind aria-label="   ">Some content</ix-blind>`);
      const blind = page.locator('ix-blind');
      await expect(blind).toHaveAttribute('hydrated');

      const header = page.getByRole('button');
      await expect(header).not.toHaveAttribute('aria-label');
      await expect(header).not.toHaveAttribute('aria-labelledby');
      await expect(blind).not.toHaveAttribute('aria-label');
    }
  );

  regressionTest(
    'updates when aria-label on host changes',
    async ({ mount, page }) => {
      await mount(
        `<ix-blind label="Details" aria-label="Order details">Some content</ix-blind>`
      );
      const blind = page.locator('ix-blind');
      const header = page.getByRole('button');
      await expect(blind).toHaveAttribute('hydrated');
      await expect(header).toHaveAccessibleName('Order details');

      await blind.evaluate((element) =>
        element.setAttribute('aria-label', 'Shipping details')
      );
      await expect(header).toHaveAccessibleName('Shipping details');

      await blind.evaluate((element) => element.removeAttribute('aria-label'));
      await expect(header).toHaveAccessibleName('Details');
    }
  );

  regressionTest(
    'is named by aria-label added at runtime',
    async ({ mount, page }) => {
      await mount(`<ix-blind>Some content</ix-blind>`);
      const blind = page.locator('ix-blind');
      const header = page.getByRole('button');
      await expect(blind).toHaveAttribute('hydrated');
      await expect(header).not.toHaveAttribute('aria-label');

      await blind.evaluate((element) =>
        element.setAttribute('aria-label', 'Details')
      );
      await expect(header).toHaveAccessibleName('Details');
      await expect(
        page.getByRole('region', { name: 'Details', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'toggles aria-labelledby when label changes at runtime',
    async ({ mount, page }) => {
      await mount(`<ix-blind label="">Some content</ix-blind>`);
      const blind = page.locator('ix-blind');
      const header = page.getByRole('button');
      await expect(blind).toHaveAttribute('hydrated');
      await expect(header).not.toHaveAttribute('aria-labelledby');

      await blind.evaluate((element) =>
        element.setAttribute('label', 'Details')
      );
      await expect(header).toHaveAttribute('aria-labelledby');
      await expect(header).toHaveAccessibleName('Details');

      await blind.evaluate((element) => element.setAttribute('label', ''));
      await expect(header).not.toHaveAttribute('aria-labelledby');
    }
  );

  regressionTest(
    'keeps other ARIA attributes on the host',
    async ({ mount, page }) => {
      await mount(
        `<ix-blind label="Details" aria-describedby="hint">Some content</ix-blind><p id="hint">Hint</p>`
      );
      const blind = page.locator('ix-blind');
      await expect(blind).toHaveAttribute('hydrated');

      await expect(blind).toHaveAttribute('aria-describedby', 'hint');
      await expect(page.getByRole('button')).not.toHaveAttribute(
        'aria-describedby'
      );
    }
  );
});

regressionTest(
  'header icons match the primary header text color',
  async ({ mount, page }) => {
    const variants = [
      'base',
      'danger',
      'warning',
      'caution',
      'information',
      'accent',
      'critical',
      'success',
      'neutral',
    ];

    await mount(
      [
        `<ix-blind outline="false" icon="bulb" label="filled"></ix-blind>`,
        ...variants.map(
          (variant) =>
            `<ix-blind variant="${variant}" icon="bulb" label="${variant}"></ix-blind>`
        ),
      ].join(''),
      { icons: { iconBulb } }
    );

    const blinds = page.locator('ix-blind');
    await expect(blinds).toHaveCount(variants.length + 1);

    for (const blind of await blinds.all()) {
      await expect(blind).toHaveAttribute('hydrated');
      const colors = await blind.evaluate((element) => {
        const shadowRoot = element.shadowRoot!;
        const color = (selector: string) =>
          getComputedStyle(shadowRoot.querySelector(selector)!).color;

        return {
          collapseIcon: color('.collapse-icon'),
          headerIcon: color('.blind-header-title-icon'),
          headerText: color('.blind-header-title-label'),
        };
      });

      expect(colors.collapseIcon).toBe(colors.headerText);
      expect(colors.headerIcon).toBe(colors.headerText);
    }
  }
);

regressionTest(
  'header focus-visible outline uses a positive offset',
  async ({ mount, page }) => {
    await mount(`<ix-blind label="Example label">Some content</ix-blind>`);
    const blindElement = page.locator('ix-blind');
    await expect(blindElement).toHaveAttribute('hydrated');

    await page.keyboard.press('Tab');

    const header = page.getByRole('button', { name: 'Example label' });
    await expect(header).toBeFocused();
    await expect(header).toHaveCSS('outline-style', 'solid');
    await expect(header).toHaveCSS('outline-offset', '1px');
  }
);
