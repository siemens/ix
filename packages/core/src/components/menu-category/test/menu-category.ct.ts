/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { Page } from '@playwright/test';
import {
  expect,
  recordClicks,
  regressionTest,
  test,
  viewPorts,
} from '@utils/test';

const collapsedMenuWithCategory = `
  <ix-application>
    <ix-menu>
      <ix-menu-item>Other</ix-menu-item>
      <ix-menu-category label="Category label">
        <ix-menu-item>Test Item 1</ix-menu-item>
        <ix-menu-item>Test Item 2</ix-menu-item>
        <ix-menu-item>Test Item 3</ix-menu-item>
      </ix-menu-category>
    </ix-menu>
  </ix-application>
`;

async function collapseApplicationMenu(page: Page) {
  await page
    .locator('ix-application')
    .evaluate((app: HTMLIxApplicationElement) => (app.breakpoints = ['md']));
}

async function openCollapsedCategoryDropdown(page: Page) {
  const category = page.locator('ix-menu-category');
  await expect(category).toHaveAttribute('hydrated');
  await collapseApplicationMenu(page);
  await category.hover();

  const dropdown = category.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  return { category, dropdown };
}

async function requireBoundingBox(locator: {
  boundingBox: () => Promise<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>;
}) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Expected locator to have a bounding box');
  }
  return box;
}

function menuWithCategory(items: string, { expanded = false } = {}) {
  return `
    <ix-application>
      <ix-menu${expanded ? ' start-expanded' : ''}>
        <ix-menu-category label="Category label">
          ${items}
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `;
}

function getCategoryHeader(page: Page) {
  return page
    .locator('ix-menu-category')
    .getByRole('menuitem', { name: 'Category label' });
}

async function focusCategoryParent(page: Page) {
  const category = page.locator('ix-menu-category');
  const categoryHeader = getCategoryHeader(page);

  // ix-menu sets the item position while initializing its roving tabindex;
  // focusing before that can be dropped.
  await expect(categoryHeader).toHaveAttribute('aria-posinset', '1');
  await categoryHeader.focus();
  await expect(categoryHeader).toBeFocused();
  // ix-menu moves the roving tabindex to the focused category header
  await expect(categoryHeader).toHaveAttribute('tabindex', '0');
}

async function openCategoryAndFocusSecondItem(page: Page) {
  const category = page.locator('ix-menu-category');

  await focusCategoryParent(page);
  await page.keyboard.press('Enter');
  await expect(
    category.getByRole('menuitem', { name: 'Item 1' })
  ).toBeFocused();

  await page.keyboard.press('ArrowDown');
  const item2 = category.getByRole('menuitem', { name: 'Item 2' });
  await expect(item2).toBeFocused();

  return item2;
}

function recordMenuItemClicks(page: Page) {
  return recordClicks(page.locator('ix-menu-category ix-menu-item'));
}

function getUrlHash(page: Page) {
  return new URL(page.url()).hash;
}

/**
 * Waits a few animation frames, past the deferred (double requestAnimationFrame)
 * focus handling in ix-menu-category, so a later assertion sees the settled state.
 */
function waitForAnimationFrames(page: Page) {
  return page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
      )
  );
}

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label" notifications="5">
          <ix-menu-item notifications="5">Notifications</ix-menu-item>
          <ix-menu-item>Test</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `);

  const category = page.locator('ix-menu-category');
  await expect(category).toHaveAttribute('hydrated');

  const categoryParent = category.locator('.category-parent');
  const categoryBadge = categoryParent.locator('ix-badge');
  await expect(categoryBadge).toHaveAttribute('hydrated');
  await expect(categoryBadge).toHaveAttribute('type', 'counter');
  await expect(categoryBadge).toHaveAttribute('label', '5');
  await expect(categoryBadge).toBeVisible();

  await categoryParent.getByRole('menuitem').click();

  const notifiedMenuItem = category.locator('ix-menu-item[notifications="5"]');
  await expect(notifiedMenuItem).toHaveAttribute('hydrated');

  const itemBadge = notifiedMenuItem.locator('ix-badge');
  await expect(itemBadge).toHaveAttribute('hydrated');
  await expect(itemBadge).toHaveAttribute('type', 'counter');
  await expect(itemBadge).toHaveAttribute('label', '5');
  await expect(itemBadge).toBeVisible();

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test</ix-menu-item>
          <ix-menu-item>Test</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
    `);
  const element = page.locator('ix-menu-category');
  await expect(element).toHaveAttribute('hydrated');
});

regressionTest('should collapse by click', async ({ mount, page }) => {
  await mount(`
  <ix-application>
    <ix-menu>
      <ix-menu-category label="Category label">
        <ix-menu-item>Test</ix-menu-item>
        <ix-menu-item aria-label="MenuItem2">Test 2</ix-menu-item>
      </ix-menu-category>
    </ix-menu>
  </ix-application>
  `);
  const categoryItem = page.locator('ix-menu-category');
  const app = page.locator('ix-application');
  const expandMenuButton = page
    .locator('ix-menu')
    .locator('ix-menu-expand-icon');

  await app.evaluate(
    (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
  );

  await categoryItem.click();

  const item = categoryItem.locator('ix-menu-item').nth(1);
  await item.evaluate((item: HTMLIxMenuItemElement) => (item.active = true));
  await expect(item).toHaveClass(/active/);

  await item.click();
  await expandMenuButton.click();

  await expect(categoryItem.locator('.menu-items')).toHaveClass(
    /menu-items--expanded/
  );

  await categoryItem.locator('.category-parent').click();

  await expect(categoryItem.locator('.menu-items')).not.toHaveClass(
    /menu-items--expanded/
  );
});

regressionTest('should expand items', async ({ mount, page }) => {
  await mount(`
  <ix-application>
    <ix-menu>
      <ix-menu-category label="Category label">
        <ix-menu-item>Test Item 1</ix-menu-item>
        <ix-menu-item>Test Item 2</ix-menu-item>
      </ix-menu-category>
    </ix-menu>
  </ix-application>
  `);

  const menu = page.locator('ix-menu');
  await page
    .locator('ix-application')
    .evaluate((menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md']));

  const menuButton = menu.locator('ix-menu-expand-icon');
  await menuButton.click();
  const menuCategory = page.locator('ix-menu-category');
  await menuCategory.click();

  await expect(menuCategory.locator('.menu-items')).toHaveClass(
    'menu-items menu-items--expanded'
  );
  const dropdown = menuCategory.locator('ix-dropdown');
  await expect(dropdown).not.toBeVisible();
});

regressionTest('should show items as dropdown', async ({ mount, page }) => {
  await mount(`
  <ix-application>
    <ix-menu>
      <ix-menu-category label="Category label">
        <ix-menu-item>Test Item 1</ix-menu-item>
        <ix-menu-item>Test Item 2</ix-menu-item>
      </ix-menu-category>
    </ix-menu>
  </ix-application>
  `);

  await page.waitForSelector('ix-menu');
  await page
    .locator('ix-application')
    .evaluate((menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md']));

  const menuCategory = page.locator('ix-menu-category');
  await menuCategory.hover();

  const dropdown = menuCategory.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();
  await expect(menuCategory.locator('.menu-items')).toHaveClass(
    'menu-items menu-items--collapsed'
  );

  const dropdownHeader = dropdown.locator(
    'ix-dropdown-item.category-dropdown-header'
  );
  await expect(dropdownHeader).toHaveText(/Category label/);

  const itemOne = page.locator('ix-menu-item').nth(0);
  const itemTwo = page.locator('ix-menu-item').nth(1);

  await expect(itemOne).toBeVisible();
  await expect(itemTwo).toBeVisible();
});

regressionTest(
  'should not close current category dropdown on own closeOtherCategories event',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-category label="Category 1">
            <ix-menu-item>Item 1</ix-menu-item>
          </ix-menu-category>
          <ix-menu-category label="Category 2">
            <ix-menu-item>Item 2</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
      );

    const categoryOne = page.locator('ix-menu-category').nth(0);
    const dropdownOne = categoryOne.locator('ix-dropdown');

    await categoryOne.hover();
    await expect(dropdownOne).toBeVisible();

    const sourceCategoryId = await categoryOne
      .locator('.category-parent')
      .getAttribute('id');

    expect(sourceCategoryId).toBeTruthy();

    await page.evaluate((id) => {
      window.dispatchEvent(
        new CustomEvent('closeOtherCategories', {
          detail: id,
          bubbles: true,
          composed: true,
        })
      );
    }, sourceCategoryId);

    await expect(dropdownOne).toBeVisible();

    const categoryTwo = page.locator('ix-menu-category').nth(1);
    const dropdownTwo = categoryTwo.locator('ix-dropdown');
    await categoryTwo.hover();
    await expect(dropdownTwo).toBeVisible();

    await page.evaluate((id) => {
      window.dispatchEvent(
        new CustomEvent('closeOtherCategories', {
          detail: id,
          bubbles: true,
          composed: true,
        })
      );
    }, sourceCategoryId);

    await expect(dropdownTwo).not.toBeVisible();
  }
);

regressionTest(
  'should collapse category after collapse menu',
  async ({ mount, page }) => {
    await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test Item 1</ix-menu-item>
          <ix-menu-item>Test Item 2</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `);

    await page.waitForSelector('ix-menu');
    const menu = page.locator('ix-menu');
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
      );

    const menuButton = menu.locator('ix-menu-expand-icon');
    await menuButton.click();

    const menuCategory = page.locator('ix-menu-category');
    await menuCategory.click();

    await expect(menuCategory.locator('.menu-items')).toHaveClass(
      'menu-items menu-items--expanded'
    );

    await menuButton.click();
    await expect(menuCategory.locator('.menu-items')).toHaveClass(
      'menu-items menu-items--collapsed'
    );
  }
);

regressionTest(
  'should hide menu-items when collapsed',
  async ({ mount, page }) => {
    await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test Item 1</ix-menu-item>
          <ix-menu-item>Test Item 2</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `);

    await page.waitForSelector('ix-menu');
    const menu = page.locator('ix-menu');
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
      );

    const menuButton = menu.locator('ix-menu-expand-icon');
    await menuButton.click();

    const menuCategory = page.locator('ix-menu-category');

    await expect(menuCategory.locator('.menu-items')).toHaveClass(
      'menu-items menu-items--collapsed'
    );
    await expect(menuCategory.locator('.menu-items')).toBeHidden();
  }
);

regressionTest(
  'should open category when collapsed initially and active',
  async ({ mount, page }) => {
    await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item active="true">Test Item 1</ix-menu-item>
          <ix-menu-item>Test Item 2</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `);

    await page.waitForSelector('ix-menu');
    const menu = page.locator('ix-menu');
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
      );

    const menuButton = menu.locator('ix-menu-expand-icon');
    await menuButton.click();

    const menuCategory = page.locator('ix-menu-category');
    await expect(menuCategory.locator('.menu-items')).toHaveClass(
      'menu-items menu-items--expanded'
    );

    await menuCategory.locator('.category-parent').click();
    await expect(menuCategory.locator('.menu-items')).toHaveClass(/menu-items/);
    await menuButton.click();
    await menuButton.click();

    await expect(menuCategory.locator('.menu-items')).toHaveClass(
      'menu-items menu-items--expanded'
    );
  }
);

regressionTest('do not show tooltip', async ({ mount, page }) => {
  await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test</ix-menu-item>
          <ix-menu-item>Test</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
    `);
  const categoryElement = page.locator('ix-menu-category');
  await expect(categoryElement).toHaveAttribute('hydrated');

  await categoryElement.hover();
  await page.waitForTimeout(1500);

  const tooltip = categoryElement
    .locator('ix-menu-item.category-parent')
    .locator('ix-tooltip');

  await expect(tooltip).not.toBeVisible();
});

regressionTest('collapse after category blur', async ({ mount, page }) => {
  await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-item label="Other"></ix-menu-item>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test</ix-menu-item>
          <ix-menu-item>Test</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
    `);
  const menuItem = page.locator('ix-menu-item').filter({
    hasText: 'Other',
  });
  const categoryElement = page.locator('ix-menu-category');
  await expect(categoryElement).toHaveAttribute('hydrated');

  await categoryElement.hover();

  const dropdown = categoryElement.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await categoryElement.hover();
  await menuItem.hover();

  await expect(dropdown).not.toBeVisible();
});

regressionTest(
  'show category if items are focused',
  async ({ mount, page }) => {
    await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test</ix-menu-item>
          <ix-menu-item>Test</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
    `);
    const categoryElement = page.locator('ix-menu-category');
    await expect(categoryElement).toHaveAttribute('hydrated');

    // Navigate through skip link and burger button to the category
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect(categoryElement).toBeFocused();

    const dropdown = categoryElement.locator('ix-dropdown');
    await expect(dropdown).not.toBeVisible();

    await page.keyboard.press(' ');
    await expect(dropdown).toBeVisible();

    const item1 = categoryElement.locator('ix-menu-item').nth(0);
    const item2 = categoryElement.locator('ix-menu-item').nth(1);

    await expect(item1).toHaveVisibleFocus();
    await page.keyboard.press('ArrowDown');
    await expect(item2).toHaveVisibleFocus();
    await page.keyboard.press('ArrowDown');
    await expect(item1).toHaveVisibleFocus();

    await page.keyboard.press('Escape');
    await expect(dropdown).not.toBeVisible();
    await expect(categoryElement.locator('.category-parent')).toBeFocused();
  }
);

for (const key of ['Enter', ' ']) {
  regressionTest(
    `should activate item in collapsed category dropdown with "${key}"`,
    async ({ mount, page }) => {
      await mount(
        menuWithCategory(`
          <ix-menu-item>Item 1</ix-menu-item>
          <ix-menu-item>Item 2</ix-menu-item>
        `)
      );
      const category = page.locator('ix-menu-category');
      const getClicks = await recordMenuItemClicks(page);

      await openCategoryAndFocusSecondItem(page);
      await page.keyboard.press(key);

      await expect.poll(() => getClicks()).toEqual(['Item 2']);
      await expect(category.locator('ix-dropdown')).not.toBeVisible();
      await expect(getCategoryHeader(page)).toBeFocused();
      // Checked again after the dropdown closed to rule out a second activation
      expect(await getClicks()).toEqual(['Item 2']);
    }
  );

  regressionTest(
    `should activate item in expanded category with "${key}"`,
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(
        menuWithCategory(
          `
          <ix-menu-item>Item 1</ix-menu-item>
          <ix-menu-item>Item 2</ix-menu-item>
        `,
          { expanded: true }
        )
      );
      const category = page.locator('ix-menu-category');
      const getClicks = await recordMenuItemClicks(page);

      const item2 = await openCategoryAndFocusSecondItem(page);
      await page.keyboard.press(key);

      await expect.poll(() => getClicks()).toEqual(['Item 2']);
      await expect(category.locator('.menu-items')).toHaveClass(
        /\bmenu-items--expanded\b/
      );
      await expect(item2).toBeFocused();
      // Checked again after the category settled to rule out a second activation
      expect(await getClicks()).toEqual(['Item 2']);
    }
  );

  for (const expanded of [false, true]) {
    const mode = expanded ? 'expanded category' : 'collapsed category dropdown';

    regressionTest(
      `should follow item href in ${mode} with "${key}"`,
      async ({ mount, page }) => {
        if (expanded) {
          await page.setViewportSize(viewPorts.lg);
        }
        await mount(
          menuWithCategory(
            `
            <ix-menu-item href="#item-1">Item 1</ix-menu-item>
            <ix-menu-item href="#item-2">Item 2</ix-menu-item>
          `,
            { expanded }
          )
        );

        await openCategoryAndFocusSecondItem(page);
        await page.keyboard.press(key);

        await expect.poll(() => getUrlHash(page)).toBe('#item-2');
      }
    );
  }

  regressionTest(
    `should follow anchor wrapping an item in collapsed category dropdown with "${key}"`,
    async ({ mount, page }) => {
      await mount(
        menuWithCategory(`
          <a href="#link-1"><ix-menu-item>Item 1</ix-menu-item></a>
          <a href="#link-2"><ix-menu-item>Item 2</ix-menu-item></a>
        `)
      );

      await openCategoryAndFocusSecondItem(page);
      await page.keyboard.press(key);

      await expect.poll(() => getUrlHash(page)).toBe('#link-2');
    }
  );

  regressionTest(
    `should skip disabled item and activate the next one in collapsed category dropdown with "${key}"`,
    async ({ mount, page }) => {
      await mount(
        menuWithCategory(`
          <ix-menu-item disabled href="#item-1">Item 1</ix-menu-item>
          <ix-menu-item href="#item-2">Item 2</ix-menu-item>
        `)
      );
      const category = page.locator('ix-menu-category');

      await focusCategoryParent(page);
      await page.keyboard.press('Enter');
      await expect(category.locator('ix-dropdown')).toBeVisible();

      await page.keyboard.press('ArrowDown');
      await expect(
        category.getByRole('menuitem', { name: 'Item 2' })
      ).toBeFocused();

      await page.keyboard.press(key);

      await expect.poll(() => getUrlHash(page)).toBe('#item-2');
    }
  );
}

regressionTest(
  'should activate item once and close collapsed category dropdown on click',
  async ({ mount, page }) => {
    await mount(
      menuWithCategory(`
        <ix-menu-item>Item 1</ix-menu-item>
        <ix-menu-item>Item 2</ix-menu-item>
      `)
    );
    const getClicks = await recordMenuItemClicks(page);

    const { category, dropdown } = await openCollapsedCategoryDropdown(page);
    await category.getByRole('menuitem', { name: 'Item 2' }).click();

    await expect.poll(() => getClicks()).toEqual(['Item 2']);
    await expect(dropdown).not.toBeVisible();
    // Checked again after the dropdown closed to rule out a second activation
    expect(await getClicks()).toEqual(['Item 2']);
  }
);

regressionTest(
  'should keep focus moved by item action after collapsed category dropdown closes',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-category label="Category label">
            <ix-menu-item>Item 1</ix-menu-item>
            <ix-menu-item>Item 2</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
      <button id="target">Target</button>
    `);
    const category = page.locator('ix-menu-category');

    // Simulates an item action moving focus elsewhere asynchronously, e.g. to
    // the main content after a route change
    await page.evaluate(() => {
      document
        .querySelectorAll('ix-menu-category ix-menu-item')
        .forEach((item) =>
          item.addEventListener('click', () =>
            setTimeout(() => document.getElementById('target')?.focus())
          )
        );
    });

    await openCategoryAndFocusSecondItem(page);
    await page.keyboard.press('Enter');

    await expect(category.locator('ix-dropdown')).not.toBeVisible();
    const target = page.getByRole('button', { name: 'Target' });
    await expect(target).toBeFocused();
    // The deferred focus restore runs after the dropdown closed; wait until
    // the menu has had a chance to move focus back before asserting again.
    await waitForAnimationFrames(page);
    await expect(target).toBeFocused();
  }
);

regressionTest(
  'should activate href item once when Space is held down',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(
      menuWithCategory(
        `
        <ix-menu-item href="#item-1">Item 1</ix-menu-item>
        <ix-menu-item href="#item-2">Item 2</ix-menu-item>
      `,
        { expanded: true }
      )
    );
    const getClicks = await recordMenuItemClicks(page);

    await openCategoryAndFocusSecondItem(page);
    // Repeated keydown without keyup is sent with `repeat: true`
    await page.keyboard.down(' ');
    await page.keyboard.down(' ');
    await page.keyboard.down(' ');
    await page.keyboard.up(' ');

    await expect.poll(() => getUrlHash(page)).toBe('#item-2');
    expect(await getClicks()).toEqual(['Item 2']);
  }
);

regressionTest(
  'should not reopen collapsed category dropdown when Enter is held down after activating an item',
  async ({ mount, page }) => {
    await mount(
      menuWithCategory(`
        <ix-menu-item>Item 1</ix-menu-item>
        <ix-menu-item>Item 2</ix-menu-item>
      `)
    );
    const category = page.locator('ix-menu-category');
    const dropdown = category.locator('ix-dropdown');
    const categoryHeader = getCategoryHeader(page);
    const getClicks = await recordMenuItemClicks(page);

    await openCategoryAndFocusSecondItem(page);
    await page.keyboard.down('Enter');
    await expect(dropdown).not.toBeVisible();
    await expect(categoryHeader).toBeFocused();

    // Auto-repeated keydowns (`repeat: true`) now reach the category header
    await page.keyboard.down('Enter');
    await waitForAnimationFrames(page);
    await page.keyboard.down('Enter');
    await waitForAnimationFrames(page);
    await page.keyboard.up('Enter');

    await expect(dropdown).not.toBeVisible();
    await expect(categoryHeader).toBeFocused();
    expect(await getClicks()).toEqual(['Item 2']);
  }
);

for (const key of ['Enter', ' ']) {
  for (const expanded of [false, true]) {
    const mode = expanded ? 'expanded menu' : 'collapsed menu';

    regressionTest(
      `should open category without activating the first item when "${key}" is held on the header in ${mode}`,
      async ({ mount, page }) => {
        if (expanded) {
          await page.setViewportSize(viewPorts.lg);
        }
        await mount(
          menuWithCategory(
            `
            <ix-menu-item>Item 1</ix-menu-item>
            <ix-menu-item>Item 2</ix-menu-item>
          `,
            { expanded }
          )
        );
        const category = page.locator('ix-menu-category');
        const item1 = category.getByRole('menuitem', { name: 'Item 1' });
        const getClicks = await recordMenuItemClicks(page);

        await focusCategoryParent(page);
        await page.keyboard.down(key);
        await expect(item1).toBeFocused();

        // Auto-repeated keydowns (`repeat: true`) and the keyup now reach the first item
        await page.keyboard.down(key);
        await waitForAnimationFrames(page);
        await page.keyboard.down(key);
        await waitForAnimationFrames(page);
        await page.keyboard.up(key);
        await waitForAnimationFrames(page);

        expect(await getClicks()).toEqual([]);
        await expect(item1).toBeFocused();
      }
    );
  }
}

test('should adjust height when items are added dynamically', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-application>
      <ix-menu>
        <ix-menu-category label="Category label">
          <ix-menu-item>Test</ix-menu-item>
          <ix-menu-item>Test</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `);

  const menuCategory = page.locator('ix-menu-category');

  await page.locator('ix-menu-expand-icon').click();
  await menuCategory.click();

  // wait for dropdown items to be visible
  await page.waitForTimeout(300);

  const initialHeight = await menuCategory
    .boundingBox()
    .then((box) => box?.height);

  await page.evaluate(() => {
    const menuCategory = document.querySelector('ix-menu-category');

    const newMenuItem1 = document.createElement('ix-menu-item');
    const newMenuItem2 = document.createElement('ix-menu-item');

    newMenuItem1.textContent = 'Dynamically Added';
    newMenuItem2.textContent = 'Dynamically Added';

    menuCategory?.appendChild(newMenuItem1);
    menuCategory?.appendChild(newMenuItem2);
  });

  // wait for new items to be visible
  await page.waitForTimeout(300);

  const newHeight = await menuCategory.boundingBox().then((box) => box?.height);

  expect(initialHeight).toBeDefined();
  expect(newHeight).toBeDefined();
  expect(initialHeight).toBe(136);
  expect(newHeight).toBe(216);
});

regressionTest(
  'should set tabindex=-1 on anchor wrappers inside category',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-category label="Category label">
            <a href="#link1" id="cat-anchor1">
              <ix-menu-item>Item 1</ix-menu-item>
            </a>
            <a href="#link2" id="cat-anchor2">
              <ix-menu-item>Item 2</ix-menu-item>
            </a>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const anchor1 = page.locator('#cat-anchor1');
    const anchor2 = page.locator('#cat-anchor2');

    await expect(anchor1).toHaveAttribute('tabindex', '-1');
    await expect(anchor2).toHaveAttribute('tabindex', '-1');
  }
);

regressionTest(
  'should open dropdown and move focus across items wrapped with <a> tags via keyboard',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-category label="Category label">
            <a href="#link1">
              <ix-menu-item>Test</ix-menu-item>
            </a>
            <a href="#link2">
              <ix-menu-item>Test 2</ix-menu-item>
            </a>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const categoryElement = page.locator('ix-menu-category');
    await expect(categoryElement).toHaveAttribute('hydrated');

    // Navigate through skip link and burger button to the category
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect(categoryElement).toBeFocused();

    const dropdown = categoryElement.locator('ix-dropdown');
    await expect(dropdown).not.toBeVisible();

    await page.keyboard.press(' ');
    await expect(dropdown).toBeVisible();

    const item1 = categoryElement.locator('ix-menu-item').nth(0);
    const item2 = categoryElement.locator('ix-menu-item').nth(1);

    await expect(item1).toHaveVisibleFocus();
    await page.keyboard.press('ArrowDown');
    await expect(item2).toHaveVisibleFocus();

    await page.keyboard.press('Escape');
    await expect(dropdown).not.toBeVisible();
    await expect(categoryElement.locator('.category-parent')).toBeFocused();
  }
);

regressionTest(
  'should not retain inline max-height after expanding category with many items',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 1280, height: 500 });

    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-category label="Category label">
            <ix-menu-item>Item 1</ix-menu-item>
            <ix-menu-item>Item 2</ix-menu-item>
            <ix-menu-item>Item 3</ix-menu-item>
            <ix-menu-item>Item 4</ix-menu-item>
            <ix-menu-item>Item 5</ix-menu-item>
            <ix-menu-item>Item 6</ix-menu-item>
            <ix-menu-item>Item 7</ix-menu-item>
            <ix-menu-item>Item 8</ix-menu-item>
            <ix-menu-item>Item 9</ix-menu-item>
            <ix-menu-item>Item 10</ix-menu-item>
            <ix-menu-item>Item 11</ix-menu-item>
            <ix-menu-item>Item 12</ix-menu-item>
            <ix-menu-item>Item 13</ix-menu-item>
            <ix-menu-item>Item 14</ix-menu-item>
            <ix-menu-item>Item 15</ix-menu-item>
            <ix-menu-item>Item 16</ix-menu-item>
            <ix-menu-item>Item 17</ix-menu-item>
            <ix-menu-item>Item 18</ix-menu-item>
            <ix-menu-item>Item 19</ix-menu-item>
            <ix-menu-item>Item 20</ix-menu-item>
          </ix-menu-category>
          <ix-menu-category label="Other Category">
            <ix-menu-item>Other Item</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    await page
      .locator('ix-application')
      .evaluate((app: HTMLIxApplicationElement) => (app.breakpoints = ['md']));

    const menuCategory = page.locator('ix-menu-category').first();

    const otherCategory = page.locator('ix-menu-category').nth(1);
    const otherItem = otherCategory.locator(
      'ix-menu-item:not(.category-parent)'
    );
    await otherItem.evaluate((el: HTMLIxMenuItemElement) => (el.active = true));
    await expect(otherItem).toHaveClass(/active/);

    await page.locator('ix-menu').locator('ix-menu-expand-icon').click();

    await menuCategory.click();

    await page.waitForTimeout(300);

    const menuItems = menuCategory.locator('.menu-items');
    await expect(menuItems).toHaveClass(/menu-items--expanded/);

    // The inline max-height must be cleared after the animation so the CSS
    // class (max-height: 999999999px) takes over and nothing clips the items.
    const inlineMaxHeight = await menuItems.evaluate(
      (el) => el.style.maxHeight
    );
    expect(inlineMaxHeight).toBe('');

    // The last item should be scrollable into view, not clipped by
    // overflow:hidden + an incorrect inline max-height.
    const lastItem = menuCategory
      .locator('ix-menu-item:not(.category-parent)')
      .last();
    await expect(lastItem).toBeVisible();
  }
);

regressionTest(
  'should move into expanded category items when pressing ArrowDown on category button',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });

    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-category label="Category label">
            <ix-menu-item active>Active Item</ix-menu-item>
            <ix-menu-item>Item 2</ix-menu-item>
            <ix-menu-item>Item 3</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const categoryElement = page.locator('ix-menu-category');
    const categoryButton = categoryElement.locator('.category-parent');
    const items = categoryElement.locator(':scope > ix-menu-item');

    // Category should be expanded initially because one item is active
    const menuItems = categoryElement.locator('.menu-items');
    await expect(menuItems).toHaveClass(/menu-items--expanded/);

    // Wait for hydration before programmatic focus — otherwise focus is lost when
    // Stencil replaces the light DOM / attaches the shadow button (delegatesFocus).
    await expect(categoryButton).toHaveAttribute('hydrated');
    await categoryButton.focus();
    await expect(categoryButton).toBeFocused();

    // Press ArrowDown should move focus to the first nested item
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(0)).toHaveVisibleFocus();

    // Press ArrowDown again should move to second item
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toHaveVisibleFocus();

    // Press ArrowUp should wrap around to last item (not exit to category)
    await page.keyboard.press('ArrowUp');
    await expect(items.nth(0)).toHaveVisibleFocus();
  }
);

regressionTest(
  'should keep navigation keys in a text field nested in a category item',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);

    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-category label="Category label">
            <ix-menu-item active>Item 1</ix-menu-item>
            <ix-menu-item><ix-input label="Filter"></ix-input></ix-menu-item>
            <ix-menu-item>Item 3</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const categoryElement = page.locator('ix-menu-category');
    await expect(categoryElement.locator('.menu-items')).toHaveClass(
      /menu-items--expanded/
    );

    const field = page.getByRole('textbox', { name: 'Filter' });
    await field.click();
    await page.keyboard.type('ab');

    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      await page.keyboard.press(key);
      await expect(field).toBeFocused();
    }

    await page.keyboard.type('c');
    await expect(field).toHaveValue('abc');

    // Navigation from the item itself still works
    const items = categoryElement.locator(':scope > ix-menu-item');
    await items.nth(0).focus();
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toHaveVisibleFocus();
  }
);

regressionTest(
  'should keep navigation keys in a text field nested in a collapsed category item',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-item>Other</ix-menu-item>
          <ix-menu-category label="Category label">
            <ix-menu-item>Item 1</ix-menu-item>
            <ix-menu-item><ix-input label="Filter"></ix-input></ix-menu-item>
            <ix-menu-item>Item 3</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const { dropdown } = await openCollapsedCategoryDropdown(page);

    const field = page.getByRole('textbox', { name: 'Filter' });
    await field.click();
    await page.keyboard.type('ab');

    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      await page.keyboard.press(key);
      await expect(field).toBeFocused();
    }

    await page.keyboard.type('c');
    await expect(field).toHaveValue('abc');
    await expect(dropdown).toBeVisible();
  }
);

regressionTest(
  'keeps collapsed category dropdown open when pointer slowly crosses the gap',
  async ({ mount, page }) => {
    await mount(collapsedMenuWithCategory);
    const { category, dropdown } = await openCollapsedCategoryDropdown(page);

    const categoryBox = await requireBoundingBox(category);
    const dropdownBox = await requireBoundingBox(dropdown);
    const y = categoryBox.y + categoryBox.height / 2;
    const gapX = (categoryBox.x + categoryBox.width + dropdownBox.x) / 2;

    await page.mouse.move(categoryBox.x + categoryBox.width - 1, y);
    await page.mouse.move(gapX, y, { steps: 10 });
    await page.waitForTimeout(400);
    await expect(dropdown).toBeVisible();
    await page.mouse.move(dropdownBox.x + 8, y, { steps: 20 });

    await expect(dropdown).toBeVisible();
    await expect(
      page.locator('ix-menu-item').filter({ hasText: 'Test Item 1' })
    ).toBeVisible();
  }
);

regressionTest(
  'keeps collapsed category dropdown open during diagonal pointer movement',
  async ({ mount, page }) => {
    await mount(collapsedMenuWithCategory);
    const { category, dropdown } = await openCollapsedCategoryDropdown(page);

    const nestedItem = page
      .locator('ix-menu-item')
      .filter({ hasText: 'Test Item 3' });
    const categoryBox = await requireBoundingBox(category);
    const itemBox = await requireBoundingBox(nestedItem);

    await page.mouse.move(
      categoryBox.x + categoryBox.width / 2,
      categoryBox.y + categoryBox.height / 2
    );
    await page.mouse.move(
      itemBox.x + itemBox.width / 2,
      itemBox.y + itemBox.height / 2,
      { steps: 40 }
    );

    await expect(dropdown).toBeVisible();
    await expect(nestedItem).toBeVisible();
  }
);

regressionTest(
  'keeps second-level navigation selectable after moving onto a nested item',
  async ({ mount, page }) => {
    await mount(collapsedMenuWithCategory);
    const { category, dropdown } = await openCollapsedCategoryDropdown(page);

    const nestedItem = page
      .locator('ix-menu-item')
      .filter({ hasText: 'Test Item 2' });
    const categoryBox = await requireBoundingBox(category);
    const itemBox = await requireBoundingBox(nestedItem);

    await page.mouse.move(
      categoryBox.x + categoryBox.width - 1,
      categoryBox.y + categoryBox.height / 2
    );
    await page.mouse.move(itemBox.x + 12, itemBox.y + itemBox.height / 2, {
      steps: 30,
    });

    await expect(dropdown).toBeVisible();
    await nestedItem.hover();
    await expect(nestedItem).toBeVisible();
    await expect(dropdown).toBeVisible();
  }
);

regressionTest(
  'scrolls collapsed category dropdown when nested items overflow',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 1280, height: 500 });

    const nestedItems = Array.from(
      { length: 20 },
      (_, index) => `<ix-menu-item>Overflow Item ${index + 1}</ix-menu-item>`
    ).join('');

    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-item>Other</ix-menu-item>
          <ix-menu-category label="Category label">
            ${nestedItems}
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const { dropdown } = await openCollapsedCategoryDropdown(page);
    const dropdownBody = dropdown.locator('.category-dropdown-body');
    const lastItem = page
      .locator('ix-menu-item')
      .filter({ hasText: 'Overflow Item 20' });

    await expect(dropdown).toBeVisible();
    await expect(dropdownBody).toHaveCSS('overflow-y', 'auto');
    await expect(lastItem).not.toBeInViewport();

    const { clientHeight, scrollHeight } = await dropdownBody.evaluate(
      (element) => ({
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
      })
    );
    expect(scrollHeight).toBeGreaterThan(clientHeight);
  }
);

regressionTest(
  'does not shrink flyout header when viewport is shorter than 50vh cap',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 1024, height: 400 });
    await page.addStyleTag({
      content: 'html, body { height: 85vh; }',
    });

    await mount(`
      <ix-menu>
        <ix-menu-category label="Menu Category">
          <ix-menu-item>Item 1</ix-menu-item>
          <ix-menu-item>Item 2</ix-menu-item>
          <ix-menu-item>Item 3</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    `);

    const category = page.locator('ix-menu-category');
    await expect(category).toHaveAttribute('hydrated');
    await category.hover();

    const dropdown = category.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    const header = dropdown.locator('.category-dropdown-header');
    await expect(header).toHaveCSS('height', '40px');
  }
);

regressionTest(
  'can disable tooltip on category parent',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });

    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-category label="Category label" disable-tooltip>
            <ix-menu-item>Test Item 1</ix-menu-item>
          </ix-menu-category>
        </ix-menu>
      </ix-application>
    `);

    const categoryParent = page
      .locator('ix-menu-category')
      .locator('.category-parent');
    await expect(categoryParent).toHaveAttribute('hydrated');

    await categoryParent.hover();
    await page.waitForTimeout(1500);

    await expect(categoryParent.locator('ix-tooltip')).toHaveCount(0);
  }
);
