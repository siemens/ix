/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Locator, Page } from '@playwright/test';
import { regressionTest } from '@utils/test';

type Dimension = 'width' | 'height';

type OverflowRecord = {
  keys: string[];
  target: string;
  visibleIds: string[];
  hiddenIds: string[];
  visibleItems: string[];
  hiddenItems: string[];
  hiddenCount: number;
  hasOverflow: boolean;
};

declare global {
  var __overflowEvents: OverflowRecord[];
}

const ALL_FIT = 900;
const SOME_FIT = 350;
const FEWER_FIT = 250;
const TINY = 10;
const ALL_FIT_VERTICAL = 600;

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

const compactMenu = `<button slot="overflow-menu" style="width: 24px; overflow: hidden">More</button>`;

const createOverflow = (
  size: number,
  content: string,
  options: { vertical?: boolean; attributes?: string } = {}
) => {
  const { vertical = false, attributes = 'aria-label="Actions"' } = options;
  const containerStyle = vertical ? `height: ${size}px` : `width: ${size}px`;
  const overflowAttributes = vertical
    ? `orientation="vertical" style="height: 100%" ${attributes}`
    : attributes;

  return `
  <div>
    <button>Outside</button>
    <div data-testid="container" style="${containerStyle}">
      <ix-overflow ${overflowAttributes}>${content}</ix-overflow>
    </div>
  </div>`;
};

async function resize(
  page: Page,
  size: number,
  dimension: Dimension = 'width'
) {
  await page.getByTestId('container').evaluate(
    (element, [name, value]) => {
      element.style[name as Dimension] = `${value}px`;
    },
    [dimension, size] as const
  );
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

const hiddenItems = (page: Page) =>
  page.locator('ix-overflow-item[data-ix-overflow-hidden]');

const shown = (page: Page) => page.locator('ix-overflow-item:visible');

const menuElement = (page: Page) =>
  page.locator('ix-overflow > [slot="overflow-menu"]');

async function box(locator: Locator) {
  const result = await locator.boundingBox();
  if (!result) {
    throw new Error('Element has no bounding box');
  }
  return result;
}

const frames = (page: Page, count = 5) =>
  page.evaluate(
    (total) =>
      new Promise<void>((resolve) => {
        const next = (left: number) =>
          left === 0 ? resolve() : requestAnimationFrame(() => next(left - 1));
        next(total);
      }),
    count
  );

const settle = (overflow: Locator) =>
  overflow.evaluate((element: HTMLIxOverflowElement) => element.recalculate());

// The recorder is installed before the markup, to also catch the first event.
async function mountOverflow(
  mount: (markup: string) => Promise<unknown>,
  page: Page,
  markup: string
) {
  await mount('');
  await page.evaluate(() => {
    globalThis.__overflowEvents = [];
    const name = (item: Element) => item.getAttribute('item-id') ?? item.id;
    document.addEventListener('overflowChange', (event) => {
      const detail = (event as CustomEvent).detail;
      globalThis.__overflowEvents.push({
        keys: Object.keys(detail).sort(),
        target: (event.target as Element).id,
        visibleIds: detail.visibleIds,
        hiddenIds: detail.hiddenIds,
        visibleItems: detail.visibleItems.map(name),
        hiddenItems: detail.hiddenItems.map(name),
        hiddenCount: detail.hiddenCount,
        hasOverflow: detail.hasOverflow,
      });
    });
  });
  await page
    .locator('#mount')
    .evaluate((element, html) => (element.innerHTML = html), markup);

  const overflow = page.locator('ix-overflow').first();
  await expect(overflow).toHaveAttribute('hydrated');
  await settle(overflow);

  return {
    overflow,
    events: () => page.evaluate(() => globalThis.__overflowEvents),
    clearEvents: () =>
      page.evaluate(() => (globalThis.__overflowEvents.length = 0)),
  };
}

type Metrics = {
  sizes: Record<string, number>;
  gap: number;
  menu: number;
  // Size at which exactly these items (and the menu) fit.
  fit: (
    ids: string[],
    options?: { withMenu?: boolean; extra?: number; extraCount?: number }
  ) => number;
};

// Reads the natural sizes while everything is visible.
async function measure(
  page: Page,
  dimension: Dimension = 'width'
): Promise<Metrics> {
  const sizes: Record<string, number> = {};
  for (const element of await page.locator('ix-overflow-item').all()) {
    sizes[(await element.getAttribute('item-id')) ?? ''] = (await box(element))[
      dimension
    ];
  }

  const gap = await page
    .locator('ix-overflow')
    .first()
    .evaluate((element, name) => {
      const style = getComputedStyle(element);
      return parseFloat(name === 'width' ? style.columnGap : style.rowGap);
    }, dimension);

  let menu = 0;
  const menuLocator = menuElement(page);
  if ((await menuLocator.count()) > 0) {
    const original = await page
      .getByTestId('container')
      .evaluate((element, name) => element.style[name], dimension);
    await resize(page, TINY, dimension);
    await expect(menuLocator).toBeVisible();
    menu = (await box(menuLocator))[dimension];
    await page
      .getByTestId('container')
      .evaluate(
        (element, [name, value]) => (element.style[name as Dimension] = value),
        [dimension, original] as const
      );
    await expect(hiddenItems(page)).toHaveCount(0);
  }

  return {
    sizes,
    gap,
    menu,
    fit: (ids, { withMenu = true, extra = 0, extraCount = 0 } = {}) => {
      const hasMenu = withMenu && menu > 0;
      const count = ids.length + extraCount + (hasMenu ? 1 : 0);
      return (
        ids.reduce((sum, id) => sum + sizes[id], 0) +
        extra +
        (hasMenu ? menu : 0) +
        Math.max(0, count - 1) * gap
      );
    },
  };
}

async function mountMeasured(
  mount: (markup: string) => Promise<unknown>,
  page: Page,
  content: string,
  options: { vertical?: boolean; attributes?: string } = {}
) {
  const dimension: Dimension = options.vertical ? 'height' : 'width';
  const size = options.vertical ? ALL_FIT_VERTICAL : ALL_FIT;
  const mounted = await mountOverflow(
    mount,
    page,
    createOverflow(size, content, options)
  );
  const metrics = await measure(page, dimension);
  await mounted.clearEvents();

  return {
    ...mounted,
    metrics,
    dimension,
    resize: (value: number) => resize(page, value, dimension),
  };
}

const lastEvent = async (events: () => Promise<OverflowRecord[]>) =>
  (await events()).at(-1);

const menuEntries = (page: Page) => page.getByRole('menuitem');

regressionTest.describe('accessibility', () => {
  regressionTest(
    'has no violations with nothing hidden',
    async ({ mount, page, makeAxeBuilder }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join('') + dropdownMenu)
      );
      await expect(shown(page)).toHaveCount(5);

      const results = await makeAxeBuilder().analyze();
      expect(results.violations).toEqual([]);
    }
  );

  regressionTest(
    'has no violations with items hidden',
    async ({ mount, page, makeAxeBuilder }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(SOME_FIT, items.join('') + dropdownMenu)
      );
      await expect(button(page, 'More')).toBeVisible();
      await expect(shown(page)).not.toHaveCount(5);

      const results = await makeAxeBuilder().analyze();
      expect(results.violations).toEqual([]);
    }
  );

  regressionTest(
    'has no violations with the menu open',
    async ({ mount, page, makeAxeBuilder }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(SOME_FIT, items.join('') + dropdownMenu)
      );
      await button(page, 'More').click();
      await expect(menuEntries(page)).toHaveCount(2);

      const results = await makeAxeBuilder().analyze();
      expect(results.violations).toEqual([]);
    }
  );
});

regressionTest.describe('renders', () => {
  regressionTest('hydrates both components', async ({ mount, page }) => {
    await mountOverflow(
      mount,
      page,
      createOverflow(ALL_FIT, items.join('') + dropdownMenu)
    );

    await expect(page.locator('ix-overflow')).toHaveAttribute('hydrated');
    await expect(page.locator('ix-overflow-item').first()).toHaveAttribute(
      'hydrated'
    );
  });

  regressionTest(
    'shows all items and no menu when everything fits',
    async ({ mount, page }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join('') + dropdownMenu)
      );

      await expect(shown(page)).toHaveText([
        'One',
        'Two',
        'Three',
        'Four',
        'Five',
      ]);
      await expect(button(page, 'More')).not.toBeVisible();
    }
  );
});

regressionTest.describe('aria', () => {
  regressionTest('adds no role without a name', async ({ mount, page }) => {
    const { overflow } = await mountOverflow(
      mount,
      page,
      createOverflow(ALL_FIT, items.join(''), { attributes: '' })
    );

    await expect(overflow).not.toHaveAttribute('role');
    await expect(page.getByRole('group')).toHaveCount(0);
  });

  regressionTest('names the group with aria-label', async ({ mount, page }) => {
    await mountOverflow(mount, page, createOverflow(ALL_FIT, items.join('')));

    await expect(page.getByRole('group', { name: 'Actions' })).toBeVisible();
  });

  regressionTest(
    'names the group with aria-labelledby',
    async ({ mount, page }) => {
      await mountOverflow(
        mount,
        page,
        `<h2 id="title">Document actions</h2>
         ${createOverflow(ALL_FIT, items.join(''), {
           attributes: 'aria-labelledby="title"',
         })}`
      );

      await expect(
        page.getByRole('group', { name: 'Document actions' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'adds the role when a name is added later',
    async ({ mount, page }) => {
      const { overflow } = await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join(''), { attributes: '' })
      );

      await overflow.evaluate((element) =>
        element.setAttribute('aria-label', 'Later')
      );

      await expect(page.getByRole('group', { name: 'Later' })).toBeVisible();
    }
  );

  regressionTest(
    'removes the role when the name goes',
    async ({ mount, page }) => {
      const { overflow } = await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join(''))
      );
      await expect(overflow).toHaveAttribute('role', 'group');

      await overflow.evaluate((element) =>
        element.removeAttribute('aria-label')
      );

      await expect(overflow).not.toHaveAttribute('role');
    }
  );

  regressionTest(
    'keeps a role of the author, also without a name',
    async ({ mount, page }) => {
      const { overflow } = await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join(''), {
          attributes: 'role="toolbar" aria-label="Actions"',
        })
      );
      await expect(
        page.getByRole('toolbar', { name: 'Actions' })
      ).toBeVisible();

      await overflow.evaluate((element) =>
        element.removeAttribute('aria-label')
      );

      await expect(overflow).toHaveAttribute('role', 'toolbar');
    }
  );

  regressionTest(
    'preserves an author role assigned after the group role',
    async ({ mount, page }) => {
      const { overflow } = await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join(''))
      );

      await expect(overflow).toHaveAttribute('role', 'group');

      await overflow.evaluate((element) =>
        element.setAttribute('role', 'toolbar')
      );
      await overflow.evaluate((element) =>
        element.removeAttribute('aria-label')
      );

      await expect(overflow).toHaveAttribute('role', 'toolbar');
      await expect(page.getByRole('toolbar')).toBeVisible();
    }
  );

  regressionTest(
    'adds no role to the menu element',
    async ({ mount, page }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(SOME_FIT, items.join('') + compactMenu)
      );
      await expect(button(page, 'More')).toBeVisible();

      await expect(menuElement(page)).not.toHaveAttribute('role');
    }
  );

  regressionTest(
    'removes hidden items from the accessibility tree',
    async ({ mount, page }) => {
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + dropdownMenu
      );
      await setSize(metrics.fit(['One', 'Two', 'Three']));

      await expect(button(page, 'More')).toBeVisible();
      await expect(button(page, 'Three')).toBeVisible();
      await expect(button(page, 'Four')).toHaveCount(0);
      await expect(button(page, 'Five')).toHaveCount(0);
    }
  );
});

regressionTest.describe('behavior', () => {
  regressionTest(
    'reports the state after the first measurement',
    async ({ mount, page }) => {
      const { events } = await mountOverflow(
        mount,
        page,
        createOverflow(ALL_FIT, items.join('') + dropdownMenu)
      );

      await expect.poll(async () => (await events()).length).toBe(1);
      expect((await events())[0]).toMatchObject({
        visibleIds: ['One', 'Two', 'Three', 'Four', 'Five'],
        hiddenIds: [],
        hiddenCount: 0,
        hasOverflow: false,
      });
    }
  );

  regressionTest(
    'hides the last items and shows the menu after the last visible item',
    async ({ mount, page }) => {
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + dropdownMenu
      );

      await setSize(metrics.fit(['One', 'Two', 'Three']));

      await expect(shown(page)).toHaveText(['One', 'Two', 'Three']);
      const three = await box(page.locator('ix-overflow-item').nth(2));
      const menu = await box(button(page, 'More'));
      expect(menu.x).toBeGreaterThanOrEqual(three.x + three.width);
    }
  );

  regressionTest(
    'hides one more item 1px below the exact fit',
    async ({ mount, page }) => {
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + compactMenu
      );
      const exact = metrics.fit(['One', 'Two', 'Three']);

      await setSize(exact);
      await expect(shown(page)).toHaveText(['One', 'Two', 'Three']);

      await setSize(exact - 1);
      await expect(shown(page)).toHaveText(['One', 'Two']);
    }
  );

  regressionTest(
    'reports the hidden items of the first collapse',
    async ({ mount, page }) => {
      const {
        metrics,
        resize: setSize,
        events,
      } = await mountMeasured(mount, page, items.join('') + dropdownMenu);

      await setSize(metrics.fit(['One', 'Two', 'Three']));

      await expect
        .poll(async () => (await lastEvent(events))?.hiddenIds)
        .toEqual(['Four', 'Five']);
    }
  );

  regressionTest(
    'returns the items and removes the menu when space grows',
    async ({ mount, page }) => {
      const {
        metrics,
        resize: setSize,
        events,
      } = await mountMeasured(mount, page, items.join('') + dropdownMenu);
      await setSize(metrics.fit(['One', 'Two', 'Three']));
      await expect(shown(page)).toHaveCount(3);

      await setSize(
        metrics.fit(['One', 'Two', 'Three', 'Four', 'Five'], {
          withMenu: false,
        })
      );

      await expect(shown(page)).toHaveCount(5);
      await expect(button(page, 'More')).not.toBeVisible();
      await expect
        .poll(async () => (await lastEvent(events))?.hiddenCount)
        .toBe(0);
    }
  );

  regressionTest('hides items without a menu', async ({ mount, page }) => {
    const {
      metrics,
      resize: setSize,
      events,
    } = await mountMeasured(mount, page, items.join(''));

    await setSize(metrics.fit(['One', 'Two', 'Three'], { withMenu: false }));

    await expect(shown(page)).toHaveText(['One', 'Two', 'Three']);
    await expect
      .poll(async () => (await lastEvent(events))?.hiddenIds)
      .toEqual(['Four', 'Five']);
  });

  regressionTest(
    'reports the exact detail in DOM order',
    async ({ mount, page }) => {
      const content = [
        item('One'),
        item('Two', 'priority="3"'),
        item('Three'),
        item('Four', 'priority="3"'),
        item('Five'),
      ].join('');
      const {
        metrics,
        resize: setSize,
        events,
      } = await mountMeasured(mount, page, content + compactMenu);

      await setSize(metrics.fit(['Two', 'Four']));

      await expect(shown(page)).toHaveText(['Two', 'Four']);
      await expect
        .poll(async () => (await lastEvent(events))?.hiddenIds)
        .toEqual(['One', 'Three', 'Five']);
      expect(await lastEvent(events)).toEqual({
        keys: [
          'hasOverflow',
          'hiddenCount',
          'hiddenIds',
          'hiddenItems',
          'visibleIds',
          'visibleItems',
        ],
        target: '',
        visibleIds: ['Two', 'Four'],
        hiddenIds: ['One', 'Three', 'Five'],
        visibleItems: ['Two', 'Four'],
        hiddenItems: ['One', 'Three', 'Five'],
        hiddenCount: 3,
        hasOverflow: true,
      });
    }
  );

  regressionTest(
    'fires no event while the hidden items stay the same',
    async ({ mount, page }) => {
      const {
        metrics,
        resize: setSize,
        events,
      } = await mountMeasured(mount, page, items.join('') + dropdownMenu);
      const threeFit = metrics.fit(['One', 'Two', 'Three']);
      await setSize(threeFit);
      await expect.poll(async () => (await events()).length).toBe(1);

      await setSize(threeFit + 5);
      await frames(page);
      await setSize(threeFit + 2);
      await frames(page);

      expect(await events()).toHaveLength(1);
    }
  );

  regressionTest(
    'renaming visible and hidden item ids emits only the relevant event',
    async ({ mount, page }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(SOME_FIT, items.join('') + compactMenu)
      );

      const visibleItem = page
        .locator('ix-overflow-item:not([data-ix-overflow-hidden])')
        .first();
      await visibleItem.evaluate((element) =>
        element.setAttribute('item-id', 'renamed-visible')
      );
      await frames(page);

      const visibleEvents = await page.evaluate(
        () => globalThis.__overflowEvents
      );
      expect(visibleEvents).toHaveLength(1);

      const hiddenItem = hiddenItems(page).first();
      await hiddenItem.evaluate((element) =>
        element.setAttribute('item-id', 'renamed-hidden')
      );

      await expect
        .poll(
          async () =>
            (await page.evaluate(() => globalThis.__overflowEvents)).at(-1)
              ?.hiddenIds
        )
        .toContain('renamed-hidden');
    }
  );

  regressionTest(
    'counts unidentified items without adding them to id lists',
    async ({ mount, page }) => {
      const unidentified = ['One', 'Two', 'Three']
        .map(
          (name) =>
            `<ix-overflow-item><ix-button>${name}</ix-button></ix-overflow-item>`
        )
        .join('');
      const { overflow } = await mountOverflow(
        mount,
        page,
        createOverflow(TINY, unidentified + compactMenu)
      );

      const state = await overflow.evaluate(
        async (element: HTMLIxOverflowElement) => element.getOverflowState()
      );

      expect(state.hiddenCount).toBeGreaterThan(0);
      expect(state.visibleIds).toEqual([]);
      expect(state.hiddenIds).toEqual([]);
      expect(state.hiddenItems.length).toBe(state.hiddenCount);
    }
  );

  regressionTest(
    'recalculates when items are added, removed, hidden or relabeled',
    async ({ mount, page }) => {
      const { events, overflow } = await mountOverflow(
        mount,
        page,
        createOverflow(SOME_FIT, items.join('') + compactMenu)
      );

      await overflow.evaluate((element) => {
        const added = document.createElement('ix-overflow-item');
        added.setAttribute('item-id', 'Added');
        added.innerHTML = '<ix-button>Added</ix-button>';
        element.append(added);
      });
      await expect(
        page.locator(
          'ix-overflow-item[item-id="Added"][data-ix-overflow-hidden]'
        )
      ).toHaveCount(1);

      await overflow.evaluate((element) => {
        element.querySelector('[item-id="Added"]')?.remove();
        const first = element.querySelector('ix-overflow-item');
        if (first) {
          first.toggleAttribute('hidden', true);
        }
      });
      await expect(
        page.locator('ix-overflow-item[item-id="One"]')
      ).toHaveAttribute('hidden', '');
      await expect.poll(async () => (await events()).length).toBeGreaterThan(1);

      await overflow.evaluate((element) => {
        const first = element.querySelector('ix-overflow-item:not([hidden])');
        const label = first?.querySelector('ix-button');
        if (label) {
          label.textContent = 'This label is substantially longer';
        }
      });
      await frames(page);
      await expect(await hiddenItems(page).count()).toBeGreaterThan(0);
    }
  );

  regressionTest(
    'recalculates after detach and remount',
    async ({ mount, page }) => {
      await mount(createOverflow(SOME_FIT, items.join('') + compactMenu));

      await page.evaluate(() => {
        const container = document.querySelector('[data-testid="container"]');
        if (container) {
          container.remove();
          const overflow = container.querySelector('ix-overflow');
          if (overflow) {
            overflow.setAttribute(
              'style',
              overflow.getAttribute('style') ?? ''
            );
          }
          document.body.append(container);
        }
      });

      await resize(page, ALL_FIT);
      await expect(page.locator('ix-overflow')).toHaveAttribute('hydrated');
      await expect(hiddenItems(page)).toHaveCount(0);
      await expect(menuElement(page)).not.toBeVisible();
    }
  );

  regressionTest('works inside a modal', async ({ mount, page }) => {
    await mount(`
        <ix-modal>
          <ix-modal-header>Overflow</ix-modal-header>
          <ix-modal-content>
            <div style="width: 350px">
              <ix-overflow aria-label="Actions">
                ${items.join('')}
                ${compactMenu}
              </ix-overflow>
            </div>
          </ix-modal-content>
        </ix-modal>
      `);

    await page
      .locator('ix-modal')
      .evaluate((element: HTMLIxModalElement) => element.showModal());
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(hiddenItems(page)).not.toHaveCount(0);
  });

  regressionTest('works inside a popover', async ({ mount, page }) => {
    await mount(`
        <ix-button id="overflow-popover-trigger">Open</ix-button>
        <ix-popover id="overflow-popover" trigger="overflow-popover-trigger">
          <ix-popover-content>
            <div style="width: 350px">
              <ix-overflow aria-label="Actions">
                ${items.join('')}
                ${compactMenu}
              </ix-overflow>
            </div>
          </ix-popover-content>
        </ix-popover>
      `);

    await button(page, 'Open').click();
    await expect(page.locator('ix-popover-content')).toBeVisible();
    await expect(hiddenItems(page)).not.toHaveCount(0);
  });

  regressionTest(
    'shrinks and grows in flex-column sizing layouts',
    async ({ mount, page }) => {
      await mount(`
        <div data-testid="align-column" style="display:flex; flex-direction:column; align-items:center; width:500px">
          <ix-overflow aria-label="Actions" style="width:100%">
            ${items.join('')}
            ${compactMenu}
          </ix-overflow>
        </div>
        <div data-testid="fixed-height-column" style="display:flex; flex-direction:column; height:200px; width:500px">
          <ix-overflow aria-label="Fixed height actions" style="flex:none">
            ${items.join('')}
            ${compactMenu}
          </ix-overflow>
        </div>
      `);

      await expect(page.locator('ix-overflow').first()).toHaveAttribute(
        'hydrated'
      );

      await page
        .getByTestId('align-column')
        .evaluate((element) => (element.style.width = '250px'));
      await expect(
        page
          .getByTestId('align-column')
          .locator('ix-overflow-item[data-ix-overflow-hidden]')
      ).not.toHaveCount(0);

      await page
        .getByTestId('align-column')
        .evaluate((element) => (element.style.width = '500px'));
      await expect(
        page
          .getByTestId('align-column')
          .locator('ix-overflow-item[data-ix-overflow-hidden]')
      ).toHaveCount(0);

      await page
        .getByTestId('fixed-height-column')
        .evaluate((element) => (element.style.width = '250px'));
      await expect(
        page
          .getByTestId('fixed-height-column')
          .locator('ix-overflow-item[data-ix-overflow-hidden]')
      ).not.toHaveCount(0);

      await page
        .getByTestId('fixed-height-column')
        .evaluate((element) => (element.style.width = '500px'));
      await expect(
        page
          .getByTestId('fixed-height-column')
          .locator('ix-overflow-item[data-ix-overflow-hidden]')
      ).toHaveCount(0);
    }
  );

  regressionTest('responds to density changes', async ({ mount, page }) => {
    await mount(createOverflow(SOME_FIT, items.join('') + compactMenu));

    await page.evaluate(() => {
      document.body.setAttribute('data-ix-density', 'compact');
    });
    await frames(page);

    await page.evaluate(() => {
      document.body.removeAttribute('data-ix-density');
    });
    await resize(page, ALL_FIT);
    await expect(hiddenItems(page)).toHaveCount(0);
    await expect(menuElement(page)).not.toBeVisible();
  });

  regressionTest(
    'hides by priority and never hides a pinned item',
    async ({ mount, page }) => {
      const content = [
        item('Save', 'pinned'),
        item('Edit', 'priority="1"'),
        item('Duplicate'),
        item('Archive', 'priority="2"'),
      ].join('');
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        content + compactMenu
      );

      await setSize(metrics.fit(['Save', 'Edit', 'Archive']));
      await expect(shown(page)).toHaveText(['Save', 'Edit', 'Archive']);

      await setSize(metrics.fit(['Save', 'Archive']));
      await expect(shown(page)).toHaveText(['Save', 'Archive']);

      await setSize(TINY);
      await expect(shown(page)).toHaveText(['Save']);
    }
  );

  regressionTest(
    'keeps a pinned item whatever its priority',
    async ({ mount, page }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(
          TINY,
          item('One', 'pinned priority="-5"') +
            items.slice(1).join('') +
            compactMenu
        )
      );

      await expect(shown(page)).toHaveText(['One']);
    }
  );

  regressionTest(
    'hides the first item first with direction start',
    async ({ mount, page }) => {
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + compactMenu,
        { attributes: 'aria-label="Actions" overflow-direction="start"' }
      );

      await setSize(metrics.fit(['Three', 'Four', 'Five']));

      await expect(shown(page)).toHaveText(['Three', 'Four', 'Five']);
    }
  );

  regressionTest(
    're-measures after switching orientation back and forth',
    async ({ mount, page }) => {
      const sevenItems = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']
        .map((name) => item(name))
        .join('');

      await mount(`
        <div data-testid="container" style="width: 330px; height: 200px">
          <ix-overflow aria-label="Actions" style="height: 100%">
            ${sevenItems}
            ${compactMenu}
          </ix-overflow>
        </div>
      `);

      const overflow = page.locator('ix-overflow');
      await expect(overflow).toHaveAttribute('hydrated');
      const horizontalHiddenCount = await hiddenItems(page).count();
      await expect(hiddenItems(page)).toHaveCount(horizontalHiddenCount);

      await overflow.evaluate((element: HTMLIxOverflowElement) => {
        element.orientation = 'vertical';
      });
      await expect(overflow).toHaveAttribute('orientation', 'vertical');
      await expect(hiddenItems(page)).not.toHaveCount(7);
      await overflow.evaluate(
        (element) =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          })
      );

      await overflow.evaluate((element: HTMLIxOverflowElement) => {
        element.orientation = 'horizontal';
      });
      await expect(overflow).toHaveAttribute('orientation', 'horizontal');
      await expect(hiddenItems(page)).toHaveCount(horizontalHiddenCount);
    }
  );

  regressionTest(
    'keeps the minimum number of items visible',
    async ({ mount, page }) => {
      await mountOverflow(
        mount,
        page,
        createOverflow(TINY, items.join('') + compactMenu, {
          attributes: 'aria-label="Actions" minimum-visible="2"',
        })
      );

      await expect(shown(page)).toHaveText(['One', 'Two']);
    }
  );

  regressionTest(
    'hides from the bottom in a vertical layout',
    async ({ mount, page }) => {
      const {
        metrics,
        resize: setSize,
        events,
      } = await mountMeasured(mount, page, items.join('') + dropdownMenu, {
        vertical: true,
      });

      await setSize(metrics.fit(['One', 'Two', 'Three']));

      await expect(shown(page)).toHaveText(['One', 'Two', 'Three']);
      const three = await box(page.locator('ix-overflow-item').nth(2));
      const menu = await box(button(page, 'More'));
      expect(menu.y).toBeGreaterThanOrEqual(three.y + three.height);
      await expect
        .poll(async () => (await lastEvent(events))?.hiddenIds)
        .toEqual(['Four', 'Five']);
    }
  );

  regressionTest(
    'returns the items in a vertical layout',
    async ({ mount, page }) => {
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + dropdownMenu,
        { vertical: true }
      );
      await setSize(metrics.fit(['One', 'Two']));
      await expect(shown(page)).toHaveCount(2);

      await setSize(ALL_FIT_VERTICAL);

      await expect(shown(page)).toHaveCount(5);
      await expect(button(page, 'More')).not.toBeVisible();
    }
  );

  regressionTest(
    'hides chips and reports them for a custom menu',
    async ({ mount, page }) => {
      const chips = ['Status', 'Owner', 'Priority', 'Label']
        .map(
          (name) => `
          <ix-overflow-item item-id="${name}">
            <ix-chip>${name}: value</ix-chip>
          </ix-overflow-item>`
        )
        .join('');
      const {
        metrics,
        resize: setSize,
        events,
      } = await mountMeasured(
        mount,
        page,
        `${chips}<button slot="overflow-menu">More</button>`
      );

      await setSize(metrics.fit(['Status', 'Owner']));

      await expect(shown(page)).toHaveCount(2);
      await expect(button(page, 'More')).toBeVisible();
      await expect(menuElement(page)).not.toHaveAttribute('role');
      await expect
        .poll(async () => (await lastEvent(events))?.hiddenIds)
        .toEqual(['Priority', 'Label']);
    }
  );

  regressionTest(
    'keeps unwrapped children visible and counts their size',
    async ({ mount, page }) => {
      const label =
        '<span data-testid="label">Filters applied right now:</span>';
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        label + items.join('') + compactMenu
      );
      const labelSize = (await box(page.getByTestId('label'))).width;
      expect(labelSize).toBeGreaterThan(metrics.sizes['Three'] + metrics.gap);

      await setSize(
        metrics.fit(['One', 'Two'], { extra: labelSize, extraCount: 1 })
      );

      await expect(shown(page)).toHaveText(['One', 'Two']);
      await expect(page.getByTestId('label')).toBeVisible();
    }
  );

  regressionTest(
    'measures gap and item margins after recalculate',
    async ({ mount, page }) => {
      const { overflow, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + compactMenu
      );

      await overflow.evaluate(async (element: HTMLIxOverflowElement) => {
        element.style.columnGap = '40px';
        const firstItem = element.querySelector('ix-overflow-item');
        if (firstItem) {
          firstItem.style.margin = '0 20px';
        }
        await element.recalculate();
      });
      await setSize(350);

      await expect(hiddenItems(page)).not.toHaveCount(0);
    }
  );

  regressionTest(
    'tabs through the visible items and then the menu',
    async ({ mount, page }) => {
      const { metrics, resize: setSize } = await mountMeasured(
        mount,
        page,
        items.join('') + dropdownMenu
      );
      await setSize(metrics.fit(['One', 'Two', 'Three']));
      await expect(shown(page)).toHaveCount(3);
      await button(page, 'Outside').focus();

      for (const name of ['One', 'Two', 'Three', 'More']) {
        await page.keyboard.press('Tab');
        await expect(button(page, name)).toBeFocused();
      }
    }
  );

  regressionTest('mirrors the layout in RTL', async ({ mount, page }) => {
    const {
      metrics,
      resize: setSize,
      events,
    } = await mountMeasured(mount, page, items.join('') + dropdownMenu, {
      attributes: 'aria-label="Actions" dir="rtl"',
    });

    await setSize(metrics.fit(['One', 'Two', 'Three']));

    await expect(shown(page)).toHaveText(['One', 'Two', 'Three']);
    const container = await box(page.getByTestId('container'));
    const boxes = await Promise.all(
      [0, 1, 2].map((index) => box(page.locator('ix-overflow-item').nth(index)))
    );
    const menu = await box(button(page, 'More'));
    expect(boxes[0].x).toBeGreaterThan(boxes[1].x);
    expect(boxes[1].x).toBeGreaterThan(boxes[2].x);
    expect(menu.x + menu.width).toBeLessThanOrEqual(boxes[2].x);
    for (const inner of [...boxes, menu]) {
      expect(inner.x).toBeGreaterThanOrEqual(container.x - 0.5);
      expect(inner.x + inner.width).toBeLessThanOrEqual(
        container.x + container.width + 0.5
      );
    }
    await expect
      .poll(async () => (await lastEvent(events))?.hiddenIds)
      .toEqual(['Four', 'Five']);
  });
});

regressionTest(
  'mixed-width shrink and grow use the same hidden counts',
  async ({ mount, page }) => {
    const mixedItems = [
      'A',
      'Medium',
      'Save all documents',
      'X',
      'Export report',
      'C',
      'Archive',
      'D',
      'Print',
      'E',
      'Share',
      'F',
    ]
      .map((name) => item(name))
      .join('');

    await mountOverflow(
      mount,
      page,
      createOverflow(
        900,
        mixedItems +
          '<button slot="overflow-menu" style="white-space: nowrap">More</button>'
      )
    );
    await page.locator('ix-overflow').evaluate((element) => {
      element.addEventListener('overflowChange', (event) => {
        const menu = element.querySelector('[slot="overflow-menu"]');
        if (menu) {
          menu.textContent = `+${(event as CustomEvent).detail.hiddenCount}`;
        }
      });
    });
    await page
      .locator('ix-overflow')
      .evaluate(async (element: HTMLIxOverflowElement) =>
        element.recalculate()
      );

    const counts = new Map<number, number>();

    for (let size = 900; size >= 160; size -= 40) {
      await resize(page, size);
      await frames(page);
      counts.set(size, await hiddenItems(page).count());
    }

    for (let size = 160; size <= 900; size += 40) {
      await resize(page, size);
      await frames(page);
      if (counts.has(size)) {
        expect(await hiddenItems(page).count()).toBe(counts.get(size));
      }
    }
  }
);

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
