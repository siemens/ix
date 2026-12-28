/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { Locator } from '@playwright/test';
import { regressionTest, expect, recordEvents } from '@utils/test';

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(`
  <ix-breadcrumb>
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item breadcrumb-key="item-3">Item 3</ix-breadcrumb-item>
  </ix-breadcrumb>`);

  const breadcrumb = page.locator('ix-breadcrumb');
  await breadcrumb.evaluate((bc: HTMLIxBreadcrumbElement) => {
    bc.nextItems = [{ label: 'Next Item 1', breadcrumbKey: 'next-item-1' }];
  });
  await expect(
    breadcrumb.getByRole('button', { name: 'Show next breadcrumb items' })
  ).toBeVisible();

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
  <ix-breadcrumb>
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
  </ix-breadcrumb>`);
  const breadcrumb = page.locator('ix-breadcrumb');
  const breadcrumbItem1 = page.locator('ix-breadcrumb-item').nth(0);
  const breadcrumbItem2 = page.locator('ix-breadcrumb-item').nth(1);
  const breadcrumbItem3 = page.locator('ix-breadcrumb-item').nth(2);
  await expect(breadcrumb).toHaveAttribute('hydrated');
  await expect(breadcrumbItem1).toBeVisible();
  await expect(breadcrumbItem2).toBeVisible();
  await expect(breadcrumbItem3).toBeVisible();
});

regressionTest('should show hidden items', async ({ mount, page }) => {
  await mount(`
  <ix-breadcrumb visible-item-count="2">
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
  </ix-breadcrumb>`);

  const breadcrumb = page.locator('ix-breadcrumb');

  await expect(breadcrumb).toHaveAttribute('hydrated');
  await breadcrumb.evaluate((breadcrumbElement: HTMLIxBreadcrumbElement) => {
    const item = document.createElement('ix-breadcrumb-item');
    item.label = 'NewItem';
    item.breadcrumbKey = 'new-item';

    breadcrumbElement.appendChild(item);
  });

  const breadcrumbItem1 = page.locator('ix-breadcrumb-item').nth(0);
  const breadcrumbItemNewItem = page.locator('ix-breadcrumb-item').nth(3);

  const showHiddenButton = breadcrumb.getByRole('button', {
    name: 'Show previous breadcrumb items',
  });

  await expect(breadcrumbItem1).not.toBeVisible();
  await expect(breadcrumbItemNewItem).toBeVisible();

  await showHiddenButton.click();

  await expect(showHiddenButton.locator('ix-dropdown')).toHaveClass(/show/);

  const dropdownElement = breadcrumb.locator('ix-dropdown').nth(0);
  const dropdownItem1 = showHiddenButton.getByRole('menuitem', {
    name: /Item 1/,
  });
  const dropdownItem2 = showHiddenButton.getByRole('menuitem', {
    name: /Item 2/,
  });
  await expect(dropdownElement).toBeVisible();
  await expect(dropdownItem1).toBeVisible();
  await expect(dropdownItem2).toBeVisible();
});

regressionTest.describe('hidden items with href', () => {
  const mountWithHiddenItems = (homeAttributes: string) => `
  <ix-breadcrumb visible-item-count="2">
    <ix-breadcrumb-item label="Home" breadcrumb-key="home" ${homeAttributes}></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Products" breadcrumb-key="products"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Detail" breadcrumb-key="detail"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Specs" breadcrumb-key="specs"></ix-breadcrumb-item>
  </ix-breadcrumb>`;

  const openPreviousItems = async (breadcrumb: Locator) => {
    const previousButton = breadcrumb.getByRole('button', {
      name: 'Show previous breadcrumb items',
    });
    await previousButton.click();
    await expect(previousButton.locator('ix-dropdown')).toHaveClass(/show/);
    return previousButton;
  };

  regressionTest(
    'should render a real anchor for hidden items',
    async ({ mount, page, makeAxeBuilder }) => {
      await mount(
        mountWithHiddenItems('href="#home" target="_blank" rel="noopener"')
      );
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');

      const previousButton = await openPreviousItems(breadcrumb);
      const anchor = previousButton
        .getByRole('menuitem', { name: 'Home' })
        .locator('a.dropdown-item');
      await expect(anchor).toHaveAttribute('href', '#home');
      await expect(anchor).toHaveAttribute('target', '_blank');
      await expect(anchor).toHaveAttribute('rel', 'noopener');
      await expect(
        previousButton.getByRole('menuitem', { name: 'Products' }).locator('a')
      ).toHaveCount(0);

      // Known issue: the menu is rendered inside the ix-dropdown-button host,
      // which has role="button", so a linked item is an interactive element
      // nested in a button (tracked separately).
      const results = await makeAxeBuilder()
        .disableRules(['nested-interactive'])
        .analyze();
      expect(results.violations).toEqual([]);
    }
  );

  regressionTest(
    'should update a hidden item when its link changes',
    async ({ mount, page }) => {
      await mount(mountWithHiddenItems('href="#home"'));
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');

      await page
        .locator('ix-breadcrumb-item[breadcrumb-key="home"]')
        .evaluate((item: HTMLIxBreadcrumbItemElement) => {
          item.href = '#start';
          item.target = '_blank';
          item.rel = 'noopener';
        });

      const previousButton = await openPreviousItems(breadcrumb);
      const anchor = previousButton
        .getByRole('menuitem', { name: 'Home' })
        .locator('a.dropdown-item');
      await expect(anchor).toHaveAttribute('href', '#start');
      await expect(anchor).toHaveAttribute('target', '_blank');
      await expect(anchor).toHaveAttribute('rel', 'noopener');
    }
  );

  regressionTest(
    'should navigate to the href with the keyboard',
    async ({ mount, page }) => {
      await mount(mountWithHiddenItems('href="#home"'));
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');
      const events = await recordEvents(breadcrumb, ['itemClick']);

      const previousButton = breadcrumb.getByRole('button', {
        name: 'Show previous breadcrumb items',
      });
      await previousButton.focus();
      await page.keyboard.press('ArrowDown');
      await expect(
        previousButton.getByRole('menuitem', { name: 'Home' })
      ).toHaveClass(/ix-focused/);
      await page.keyboard.press('Enter');

      await expect(page).toHaveURL(/#home$/);
      expect(await events()).toEqual([
        { type: 'itemClick', detail: { breadcrumbKey: 'home', label: 'Home' } },
      ]);
    }
  );

  regressionTest(
    'should emit itemClick and navigate to the href',
    async ({ mount, page }) => {
      await mount(mountWithHiddenItems('href="#home"'));
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');
      const events = await recordEvents(breadcrumb, ['itemClick']);

      const previousButton = await openPreviousItems(breadcrumb);
      await previousButton.getByRole('menuitem', { name: 'Home' }).click();

      await expect(page).toHaveURL(/#home$/);
      expect(await events()).toEqual([
        { type: 'itemClick', detail: { breadcrumbKey: 'home', label: 'Home' } },
      ]);
    }
  );

  regressionTest(
    'should open the href in a new page when target is _blank',
    async ({ mount, page }) => {
      await mount(mountWithHiddenItems('href="#home" target="_blank"'));
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');
      const initialUrl = page.url();

      const previousButton = await openPreviousItems(breadcrumb);
      const popupPromise = page.waitForEvent('popup');
      await previousButton.getByRole('menuitem', { name: 'Home' }).click();
      const popup = await popupPromise;

      await expect(popup).toHaveURL(/#home$/);
      expect(page.url()).toBe(initialUrl);
      await popup.close();
    }
  );

  const clicksThatOpenAnotherContext: {
    name: string;
    options: Parameters<Locator['click']>[0];
  }[] = [
    { name: 'Ctrl/Cmd-click', options: { modifiers: ['ControlOrMeta'] } },
    { name: 'Shift-click', options: { modifiers: ['Shift'] } },
    { name: 'middle-click', options: { button: 'middle' } },
  ];

  for (const { name, options } of clicksThatOpenAnotherContext) {
    regressionTest(
      `should open the href in a new page on ${name}`,
      async ({ mount, page }) => {
        await mount(mountWithHiddenItems('href="#home"'));
        const breadcrumb = page.locator('ix-breadcrumb');
        await expect(breadcrumb).toHaveAttribute('hydrated');
        const initialUrl = page.url();

        const previousButton = await openPreviousItems(breadcrumb);
        // The browser opens these in a new tab without an opener, so the
        // context reports a new page rather than the page reporting a popup
        const newPagePromise = page.context().waitForEvent('page');
        await previousButton
          .getByRole('menuitem', { name: 'Home' })
          .click(options);
        const newPage = await newPagePromise;

        await expect(newPage).toHaveURL(/#home$/);
        expect(page.url()).toBe(initialUrl);
        await newPage.close();
      }
    );
  }

  regressionTest(
    'should not navigate when the application cancels the click',
    async ({ mount, page }) => {
      await mount(mountWithHiddenItems('href="#home"'));
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');
      const initialUrl = page.url();
      const events = await recordEvents(breadcrumb, ['itemClick']);

      const previousButton = await openPreviousItems(breadcrumb);
      // A bubbling listener on the document, like a client-side router uses.
      await page.evaluate(() =>
        document.addEventListener('click', (event) => event.preventDefault())
      );
      await previousButton.getByRole('menuitem', { name: 'Home' }).click();

      await expect.poll(events).toEqual([
        {
          type: 'itemClick',
          detail: { breadcrumbKey: 'home', label: 'Home' },
        },
      ]);
      expect(page.url()).toBe(initialUrl);
    }
  );

  regressionTest(
    'should only emit itemClick for a hidden item without href',
    async ({ mount, page }) => {
      await mount(mountWithHiddenItems('href="#home"'));
      const breadcrumb = page.locator('ix-breadcrumb');
      await expect(breadcrumb).toHaveAttribute('hydrated');
      const initialUrl = page.url();
      const events = await recordEvents(breadcrumb, ['itemClick']);

      const previousButton = await openPreviousItems(breadcrumb);
      await previousButton.getByRole('menuitem', { name: 'Products' }).click();

      await expect.poll(events).toEqual([
        {
          type: 'itemClick',
          detail: { breadcrumbKey: 'products', label: 'Products' },
        },
      ]);
      expect(page.url()).toBe(initialUrl);
    }
  );
});

regressionTest('should change label', async ({ mount, page }) => {
  await mount(`
  <ix-breadcrumb>
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
  </ix-breadcrumb>`);
  const breadcrumbItem = page.locator('ix-breadcrumb-item').nth(2);

  await expect(breadcrumbItem).toHaveText(/Item 3/);

  await breadcrumbItem.evaluate((item: HTMLIxBreadcrumbItemElement) => {
    item.label = 'UPDATED';
  });
  await expect(breadcrumbItem).toHaveText(/UPDATED/);
});

regressionTest('should show next items', async ({ mount, page }) => {
  await mount(`
  <ix-breadcrumb>
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
  </ix-breadcrumb>`);
  const breadcrumb = page.locator('ix-breadcrumb');
  await breadcrumb.evaluate((bc: HTMLIxBreadcrumbElement) => {
    bc.nextItems = [
      { label: 'Next Item 1', breadcrumbKey: 'next-item-1' },
      { label: 'Next Item 2', breadcrumbKey: 'next-item-2' },
    ];
  });

  await page.waitForTimeout(1000);

  const lastItem = breadcrumb.locator('ix-dropdown-button', {
    hasText: /Item 3/,
  });
  await lastItem.click();

  const dropdownElement = lastItem.locator('ix-dropdown');

  await expect(dropdownElement).toHaveClass(/show/);

  const item1 = lastItem.getByRole('menuitem', { name: /Next Item 1/ });
  const item2 = lastItem.getByRole('menuitem', { name: /Next Item 2/ });
  await expect(dropdownElement).toBeVisible();

  await expect(item1).toHaveText(/Next Item 1/);
  await expect(item2).toHaveText(/Next Item 2/);
});

async function getByControlsBy(locator: Locator, component: Locator) {
  const controlsById = await locator.evaluate((element) => {
    console.log(element.getAttribute('aria-controls'));
    return element.getAttribute('aria-controls');
  });
  return component.locator(`#${controlsById}`);
}

regressionTest.describe('keyboard navigation', () => {
  regressionTest('previous items', async ({ mount, page }) => {
    await mount(`
  <ix-breadcrumb visible-item-count="3">
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 4" breadcrumb-key="item-4"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 5" breadcrumb-key="item-5"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 6" breadcrumb-key="item-6"></ix-breadcrumb-item>
  </ix-breadcrumb>`);

    const breadcrumb = page.locator('ix-breadcrumb');
    await breadcrumb.evaluate((bc: HTMLIxBreadcrumbElement) => {
      bc.nextItems = [
        { label: 'Next Item 1', breadcrumbKey: 'next-item-1' },
        { label: 'Next Item 2', breadcrumbKey: 'next-item-2' },
      ];
    });

    const previousButton = breadcrumb.getByRole('button', {
      name: 'Show previous breadcrumb items',
    });
    await previousButton.waitFor({ state: 'visible' });
    await expect(previousButton).toBeVisible();

    await previousButton.focus();
    await expect(previousButton).toBeFocused();

    await page.keyboard.press('ArrowDown');

    const previousDropdown = previousButton.locator('ix-dropdown');
    await expect(previousDropdown).toBeVisible();
    await expect(previousDropdown).toHaveClass(/show/);

    const item1 = previousButton.getByRole('menuitem', { name: 'Item 1' });
    await expect(item1).toBeVisible();
    await expect(item1).toHaveVisibleFocus();
  });

  regressionTest('next items', async ({ mount, page }) => {
    await mount(`
  <ix-breadcrumb visible-item-count="3">
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 4" breadcrumb-key="item-4"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 5" breadcrumb-key="item-5"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 6" breadcrumb-key="item-6" aria-label="Item 6"></ix-breadcrumb-item>
  </ix-breadcrumb>`);

    const breadcrumb = page.locator('ix-breadcrumb');
    await breadcrumb.evaluate((bc: HTMLIxBreadcrumbElement) => {
      bc.nextItems = [
        { label: 'Next Item 1', breadcrumbKey: 'next-item-1' },
        { label: 'Next Item 2', breadcrumbKey: 'next-item-2' },
      ];
    });

    await page.waitForTimeout(500);

    const nextButton = breadcrumb.locator('ix-dropdown-button', {
      hasText: /Item 6/,
    });

    await nextButton.focus();
    await expect(nextButton).toBeFocused();

    await page.keyboard.press('ArrowDown');

    const nextDropdown = nextButton.locator('ix-dropdown');
    await expect(nextDropdown).toBeVisible();
    await expect(nextDropdown).toHaveClass(/show/);

    const item1 = nextButton.getByRole('menuitem', { name: 'Next Item 1' });
    await expect(item1).toBeVisible();
    await expect(item1).toHaveVisibleFocus();

    await page.keyboard.press('ArrowDown');

    const item2 = nextButton.getByRole('menuitem', { name: 'Next Item 2' });
    await expect(item2).toBeVisible();
    await expect(item2).toHaveVisibleFocus();
  });
});

regressionTest(
  'should set a translatable aria-label on the next dropdown button',
  async ({ mount, page }) => {
    await mount(`
  <ix-breadcrumb>
    <ix-breadcrumb-item label="Item 1" breadcrumb-key="item-1"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 2" breadcrumb-key="item-2"></ix-breadcrumb-item>
    <ix-breadcrumb-item label="Item 3" breadcrumb-key="item-3"></ix-breadcrumb-item>
  </ix-breadcrumb>`);

    const breadcrumb = page.locator('ix-breadcrumb');
    await breadcrumb.evaluate((bc: HTMLIxBreadcrumbElement) => {
      bc.nextItems = [{ label: 'Next Item 1', breadcrumbKey: 'next-item-1' }];
    });

    const nextButton = breadcrumb.getByRole('button', {
      name: 'Show next breadcrumb items',
    });
    await expect(nextButton).toBeVisible();
    await expect(nextButton).toHaveAttribute(
      'aria-label',
      'Show next breadcrumb items'
    );

    await breadcrumb.evaluate((bc: HTMLIxBreadcrumbElement) => {
      bc.ariaLabelNextButton = 'Weitere Breadcrumb-Elemente anzeigen';
    });
    await expect(
      breadcrumb.getByRole('button', {
        name: 'Weitere Breadcrumb-Elemente anzeigen',
      })
    ).toBeVisible();
  }
);
