/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, type Locator } from '@playwright/test';
import { regressionTest } from '@utils/test';

const getBoundingBox = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Expected locator to have a bounding box');
  }
  return box;
};

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`
    <ix-content>
      <ix-content-header slot="header" header-title="Forms"></ix-content-header>
      <ix-input label="Inspector Name"></ix-input>
    </ix-content>
  `);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-content>Page content</ix-content>`);

  const content = page.locator('ix-content');
  await expect(content).toHaveAttribute('hydrated');
  await expect(page.getByText('Page content')).toBeVisible();
});

regressionTest(
  'does not clip the focus outline of elements at the scroll container edges',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await mount(`
      <ix-content>
        <ix-content-header slot="header" header-title="Forms"></ix-content-header>
        <ix-input label="First" style="width: 100%"></ix-input>
        <div style="height: 1000px"></div>
        <ix-input label="Last" style="width: 100%"></ix-input>
      </ix-content>
    `);

    await expect(page.locator('ix-content')).toHaveAttribute('hydrated');
    await expect(page.locator('ix-input').last()).toHaveAttribute('hydrated');
    const scrollContainer = page.locator('ix-content').locator('.content');

    const isOutlineInside = (label: string) =>
      page.getByRole('textbox', { name: label }).evaluate((input) => {
        const ixInput = (input.getRootNode() as ShadowRoot).host;
        const container = ixInput
          .closest('ix-content')
          ?.shadowRoot?.querySelector('.content');
        if (!container) {
          throw new Error('Expected ix-content scroll container');
        }
        const style = getComputedStyle(input);
        const extent =
          parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
        const ring = input.getBoundingClientRect();
        const box = container.getBoundingClientRect();
        const clipRight = box.left + container.clientWidth;
        const clipBottom = box.top + container.clientHeight;

        return (
          extent > 0 &&
          ring.left - extent >= box.left &&
          ring.top - extent >= box.top &&
          ring.right + extent <= clipRight &&
          ring.bottom + extent <= clipBottom
        );
      });

    await page.getByRole('textbox', { name: 'First' }).focus();
    expect(await isOutlineInside('First')).toBe(true);

    await scrollContainer.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await page.getByRole('textbox', { name: 'Last' }).focus();
    expect(await isOutlineInside('Last')).toBe(true);
  }
);

regressionTest(
  'keeps content and slotted header at the default spacing',
  async ({ mount, page }) => {
    await mount(`
      <ix-content>
        <ix-content-header slot="header" header-title="Forms"></ix-content-header>
        <div data-testid="first">First</div>
      </ix-content>
      <ix-content id="no-header">
        <div data-testid="first-no-header">First</div>
      </ix-content>
    `);

    const contents = page.locator('ix-content');
    await expect(contents.first()).toHaveAttribute('hydrated');
    await expect(contents.last()).toHaveAttribute('hydrated');

    const host = await getBoundingBox(contents.first());
    const header = await getBoundingBox(page.locator('ix-content-header'));
    const first = await getBoundingBox(page.getByTestId('first'));
    expect(header.x - host.x).toBe(32);
    expect(header.y - host.y).toBe(12);
    expect(first.x - host.x).toBe(32);
    expect(first.y - (header.y + header.height)).toBe(24);

    const hostNoHeader = await getBoundingBox(contents.last());
    const firstNoHeader = await getBoundingBox(
      page.getByTestId('first-no-header')
    );
    expect(firstNoHeader.x - hostNoHeader.x).toBe(32);
    expect(firstNoHeader.y - hostNoHeader.y).toBe(12);
  }
);

regressionTest(
  'keeps the slotted header in place while content scrolls',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await mount(`
      <ix-content>
        <ix-content-header slot="header" header-title="Forms"></ix-content-header>
        <div style="height: 1000px">Scrollable content</div>
      </ix-content>
    `);

    const header = page.locator('ix-content-header');
    await expect(page.locator('ix-content')).toHaveAttribute('hydrated');
    await expect(header).toHaveAttribute('hydrated');
    await expect(
      page.locator('ix-content').locator('.content-header')
    ).toHaveClass(/\bslotted\b/);
    const headerTop = async () => (await getBoundingBox(header)).y;
    const before = await headerTop();

    await page
      .locator('ix-content')
      .locator('.content')
      .evaluate((el) => (el.scrollTop = 300));

    expect(await headerTop()).toBe(before);
    await expect(header).toBeInViewport();
  }
);

regressionTest(
  'lets slotted elements with 100% height fill the content area',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await mount(`
      <ix-content>
        <div data-testid="fill" style="height: 100%"></div>
      </ix-content>
    `);

    await expect(page.locator('ix-content')).toHaveAttribute('hydrated');
    const { height } = await getBoundingBox(page.getByTestId('fill'));
    expect(height).toBeGreaterThan(300);
  }
);
