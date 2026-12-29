/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { regressionTest } from '@utils/test';

const getBoundingBox = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Expected locator to have a bounding box');
  }
  return box;
};

const pageHtml = `
  <div style="width: 640px; height: 320px">
    <ix-content>
      <div slot="header" style="display: flex; justify-content: flex-end">
        <span id="header-action">Header action</span>
      </div>
      <div style="display: flex; justify-content: flex-end">
        <span id="action">Right-aligned action</span>
      </div>
      <div id="filler" style="height: 20px"></div>
    </ix-content>
  </div>
`;

function readLayout(page: Page) {
  return page.evaluate(() => {
    const host = document.querySelector('ix-content') as HTMLElement;
    const scroll = host.shadowRoot!.querySelector('.content') as HTMLElement;
    const hostBox = host.getBoundingClientRect();
    const fromEnd = (id: string) => {
      const element = document.getElementById(id);
      if (!element) {
        throw new Error(`Missing #${id}`);
      }
      return hostBox.right - element.getBoundingClientRect().right;
    };

    return {
      hostPaddingInlineEnd: getComputedStyle(host).paddingInlineEnd,
      scrollPaddingInlineEnd: getComputedStyle(scroll).paddingInlineEnd,
      scrollbarGutter: getComputedStyle(scroll).scrollbarGutter,
      actionFromEnd: fromEnd('action'),
      headerFromEnd: fromEnd('header-action'),
    };
  });
}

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

regressionTest(
  'keeps a right-aligned action in place when the page grows',
  async ({ mount, page }) => {
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-ix-density', 'default');
    });
    await mount(pageHtml);

    const content = page.locator('ix-content');
    await expect(content).toHaveAttribute('hydrated');
    await expect(content.locator('.content-header')).toHaveClass(/slotted/);

    const short = await readLayout(page);
    expect(short.hostPaddingInlineEnd).toBe('0px');
    expect(short.scrollbarGutter).toBe('stable');
    expect(short.scrollPaddingInlineEnd).toBe('24px');
    expect(short.actionFromEnd).toBeCloseTo(32, 0);
    expect(short.headerFromEnd).toBeCloseTo(short.actionFromEnd, 0);

    await page.locator('#filler').evaluate((element) => {
      element.style.height = '2000px';
    });

    const long = await readLayout(page);
    expect(long.actionFromEnd).toBeCloseTo(short.actionFromEnd, 0);
    expect(long.headerFromEnd).toBeCloseTo(long.actionFromEnd, 0);
    expect(long.scrollbarGutter).toBe('stable');
  }
);

regressionTest(
  'uses the compact end spacing when density is compact',
  async ({ mount, page }) => {
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-ix-density', 'compact');
    });
    await mount(pageHtml);

    const content = page.locator('ix-content');
    await expect(content).toHaveAttribute('hydrated');
    await expect(content.locator('.content-header')).toHaveClass(/slotted/);

    const layout = await readLayout(page);
    expect(layout.scrollPaddingInlineEnd).toBe('16px');
    expect(layout.actionFromEnd).toBeCloseTo(24, 0);
    expect(layout.headerFromEnd).toBeCloseTo(layout.actionFromEnd, 0);
  }
);

regressionTest(
  'reserves no gutter when scrollbar-gutter is auto',
  async ({ mount, page }) => {
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-ix-density', 'default');
    });
    await mount(pageHtml);

    const content = page.locator('ix-content');
    await expect(content).toHaveAttribute('hydrated');
    await content.evaluate((element) => {
      element.style.setProperty('--ix-content--scrollbar-gutter', 'auto');
    });

    const layout = await readLayout(page);
    expect(layout.scrollbarGutter).toBe('auto');
    expect(layout.scrollPaddingInlineEnd).toBe('24px');
    expect(layout.actionFromEnd).toBeCloseTo(24, 0);
  }
);
