/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, type Page } from '@playwright/test';
import { regressionTest } from '@utils/test';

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
