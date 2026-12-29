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

const ALL_FIT = 900;
const SOME_FIT = 350;
const FEWER_FIT = 250;

const item = (name: string, attributes = '') => `
  <ix-overflow-item item-id="${name}" ${attributes}>
    <ix-button>${name}</ix-button>
  </ix-overflow-item>`;

const items = ['One', 'Two', 'Three', 'Four', 'Five'].map((name) => item(name));

const dropdownMenu = `
  <ix-dropdown-button slot="overflow-menu" label="More">
    <ix-dropdown-item label="Entry A"></ix-dropdown-item>
    <ix-dropdown-item label="Entry B"></ix-dropdown-item>
  </ix-dropdown-button>`;

const createOverflow = (width: number, content: string) => `
  <div>
    <button>Outside</button>
    <div data-testid="container" style="width: ${width}px">
      <ix-overflow aria-label="Actions">${content}</ix-overflow>
    </div>
  </div>`;

async function resize(page: Page, width: number) {
  await page
    .getByTestId('container')
    .evaluate((element, size) => (element.style.width = `${size}px`), width);
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

const hiddenItems = (page: Page) =>
  page.locator('ix-overflow-item[data-ix-overflow-hidden]');

regressionTest.describe('focus', () => {
  regressionTest(
    'moves to the menu when the focused item hides',
    async ({ mount, page }) => {
      await mount(createOverflow(ALL_FIT, items.join('') + dropdownMenu));
      await button(page, 'Five').focus();
      await expect(button(page, 'Five')).toBeFocused();

      await resize(page, SOME_FIT);

      await expect(button(page, 'More')).toBeFocused();
    }
  );

  regressionTest(
    'moves to the nearest visible item without a menu',
    async ({ mount, page }) => {
      await mount(createOverflow(ALL_FIT, items.join('')));
      await button(page, 'Five').focus();

      await resize(page, FEWER_FIT);

      await expect(hiddenItems(page)).not.toHaveCount(0);
      const lastVisible = page
        .locator('ix-overflow-item:not([data-ix-overflow-hidden])')
        .last();
      await expect(lastVisible.getByRole('button')).toBeFocused();
    }
  );

  regressionTest(
    'skips disabled controls when looking for a target',
    async ({ mount, page }) => {
      await mount(
        createOverflow(
          ALL_FIT,
          `${item('One', 'pinned')}
           <ix-overflow-item pinned><ix-button disabled>Two</ix-button></ix-overflow-item>
           ${items.slice(2).join('')}
           <ix-dropdown-button slot="overflow-menu" label="More" disabled></ix-dropdown-button>`
        )
      );
      await button(page, 'Three').focus();

      await resize(page, 200);

      await expect(button(page, 'One')).toBeFocused();
    }
  );

  regressionTest(
    'moves to the first returned item when the menu disappears',
    async ({ mount, page }) => {
      await mount(createOverflow(SOME_FIT, items.join('') + dropdownMenu));
      const firstHidden = await hiddenItems(page)
        .first()
        .getAttribute('item-id');
      await button(page, 'More').focus();

      await resize(page, ALL_FIT);

      await expect(button(page, firstHidden ?? '')).toBeFocused();
    }
  );

  regressionTest(
    'closes an open menu which disappears and keeps it closed',
    async ({ mount, page }) => {
      await mount(createOverflow(SOME_FIT, items.join('') + dropdownMenu));
      await button(page, 'More').focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem').first()).toBeVisible();

      await resize(page, ALL_FIT);
      await expect(hiddenItems(page)).toHaveCount(0);
      await expect(page.locator('ix-overflow-item button:focus')).toHaveCount(
        1
      );

      await resize(page, SOME_FIT);
      await expect(button(page, 'More')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
      await expect(page.getByRole('menuitem')).toHaveCount(0);
    }
  );

  regressionTest(
    'closes the dropdown of an item which hides',
    async ({ mount, page }) => {
      await mount(
        createOverflow(
          ALL_FIT,
          `${items.join('')}
           <ix-overflow-item>
             <ix-dropdown-button label="Last">
               <ix-dropdown-item label="Entry"></ix-dropdown-item>
             </ix-dropdown-button>
           </ix-overflow-item>
           <button slot="overflow-menu">More</button>`
        )
      );
      await button(page, 'Last').click();
      await expect(page.getByRole('menuitem')).toBeVisible();

      await resize(page, SOME_FIT);
      await expect(button(page, 'More')).toBeFocused();

      await resize(page, ALL_FIT);
      await expect(button(page, 'Last')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    }
  );

  regressionTest(
    'moves to the menu when the focused entry is removed',
    async ({ mount, page }) => {
      await mount(
        createOverflow(
          SOME_FIT,
          `${items.join('')}
           <div slot="overflow-menu">
             <button>More</button><button>Entry</button>
           </div>`
        )
      );
      const entry = button(page, 'Entry');
      await entry.focus();
      await expect(entry).toBeFocused();

      await entry.evaluate((element) => element.remove());

      await expect(button(page, 'More')).toBeFocused();
    }
  );

  regressionTest(
    'stays on the menu and forgets a removed active entry',
    async ({ mount, page }) => {
      await mount(createOverflow(SOME_FIT, items.join('') + dropdownMenu));
      const more = button(page, 'More');
      await more.focus();
      await page.keyboard.press('Enter');
      await expect(more).toHaveAttribute('aria-activedescendant', /.+/);

      await page
        .locator('ix-dropdown-item')
        .first()
        .evaluate((element) => element.remove());

      await expect(more).not.toHaveAttribute('aria-activedescendant');
      await expect(more).toBeFocused();
    }
  );

  regressionTest(
    'is not taken back after the user left the menu',
    async ({ mount, page }) => {
      await mount(
        createOverflow(
          SOME_FIT,
          `${items.join('')}
           <div slot="overflow-menu">
             <button>More</button><button>Entry</button>
           </div>`
        )
      );
      const entry = button(page, 'Entry');
      await entry.focus();
      await expect(entry).toBeFocused();
      await page.mouse.click(600, 500);
      await expect(entry).not.toBeFocused();

      await entry.evaluate((element) => element.remove());
      await expect(entry).toHaveCount(0);

      await expect(page.locator('body')).toBeFocused();
    }
  );

  regressionTest(
    'stays outside when items hide and return',
    async ({ mount, page }) => {
      await mount(createOverflow(ALL_FIT, items.join('') + dropdownMenu));
      const outside = button(page, 'Outside');
      await outside.focus();

      await resize(page, SOME_FIT);
      await expect(hiddenItems(page)).not.toHaveCount(0);
      await expect(outside).toBeFocused();

      await resize(page, ALL_FIT);
      await expect(hiddenItems(page)).toHaveCount(0);
      await expect(outside).toBeFocused();
    }
  );

  regressionTest(
    'moves to the menu inside of another shadow root',
    async ({ mount, page }) => {
      await mount('<div data-testid="host"></div>');
      await page.getByTestId('host').evaluate(
        (element, content) => {
          element.attachShadow({ mode: 'open' }).innerHTML = content;
        },
        createOverflow(ALL_FIT, items.join('') + dropdownMenu)
      );
      await expect(page.locator('ix-overflow')).toHaveAttribute('hydrated');
      await button(page, 'Five').focus();
      await expect(button(page, 'Five')).toBeFocused();

      await resize(page, SOME_FIT);

      await expect(button(page, 'More')).toBeFocused();
    }
  );
});
