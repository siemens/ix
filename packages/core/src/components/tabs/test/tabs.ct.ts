/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, type Page } from '@playwright/test';
import { Mount, regressionTest } from '@utils/test';

regressionTest.describe('accessibility', () => {
  regressionTest('default', async ({ mount, makeAxeBuilder }) => {
    await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
  `);

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  regressionTest('closable tab', async ({ mount, makeAxeBuilder }) => {
    await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1" label="Item 1<">/ix-tab-item>
      <ix-tab-item tab-key="tab-2" closable label="Item 2"></ix-tab-item>
      <ix-tab-item tab-key="tab-3" label="Item 3"></ix-tab-item>
    </ix-tabs>
  `);

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
  `);
  const tabs = page.locator('ix-tabs');
  const tab = page.locator('ix-tab-item').nth(0);

  await expect(tabs).toHaveAttribute('hydrated');
  await expect(tab).toHaveClass(/\bselected\b/);
});

regressionTest('preserves the tablist role', async ({ mount, page }) => {
  await mount(`
    <ix-tabs role="navigation" aria-label="Process steps">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
    </ix-tabs>
  `);
  const tabs = page.locator('ix-tabs');
  const tablist = tabs.getByRole('tablist');

  await expect(tabs).toHaveAttribute('role', 'navigation');
  await expect(tablist).toHaveAttribute('role', 'tablist');
  await expect(tablist).toHaveAttribute('aria-label', 'Process steps');
});

regressionTest('should change tab', async ({ mount, page }) => {
  await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
  `);
  const tabs = page.locator('ix-tabs');
  const tab = page.locator('ix-tab-item').nth(2);

  await tab.click();

  await expect(tabs).toHaveAttribute('hydrated');
  await expect(tab).toHaveClass(/\bselected\b/);
});

regressionTest(
  'should not change tab by tab click event',
  async ({ mount, page }) => {
    await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
  `);
    const tabs = page.locator('ix-tabs');
    const firstTab = page.locator('ix-tab-item').nth(0);
    const lastTab = page.locator('ix-tab-item').nth(2);

    lastTab.evaluate((tabElement) => {
      tabElement.addEventListener('tabClick', (event) =>
        event.preventDefault()
      );
    });

    await lastTab.click();

    await expect(tabs).toHaveAttribute('hydrated');
    await expect(firstTab).toHaveClass(/\bselected\b/);
    await expect(lastTab).not.toHaveClass(/\bselected\b/);
  }
);

regressionTest(
  'should not change tab by native click event on prevent default',
  async ({ mount, page }) => {
    await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
  `);
    const tabs = page.locator('ix-tabs');
    const firstTab = page.locator('ix-tab-item').nth(0);
    const secondTab = page.locator('ix-tab-item').nth(1);
    const lastTab = page.locator('ix-tab-item').nth(2);

    await lastTab.evaluate((lastTabElement) => {
      lastTabElement.addEventListener(
        'click',
        (event) => {
          event.preventDefault();
        },
        true
      );
    });

    await expect(tabs).toHaveAttribute('hydrated');
    await expect(firstTab).toHaveClass(/\bselected\b/);

    await secondTab.click();
    await lastTab.click();

    await expect(secondTab).toHaveClass(/\bselected\b/);
    await expect(lastTab).not.toHaveClass(/\bselected\b/);
  }
);

regressionTest(
  'should not change tab by tabs event',
  async ({ mount, page }) => {
    await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
  `);
    const tabs = page.locator('ix-tabs');
    const firstTab = page.locator('ix-tab-item').nth(0);
    const lastTab = page.locator('ix-tab-item').nth(2);

    tabs.evaluate((tabElement) => {
      tabElement.addEventListener('tabChange', (event) =>
        event.preventDefault()
      );
    });

    await lastTab.click();

    await expect(tabs).toHaveAttribute('hydrated');
    await expect(firstTab).toHaveClass(/\bselected\b/);
    await expect(lastTab).not.toHaveClass(/\bselected\b/);
  }
);

regressionTest('should update layout on resize', async ({ mount, page }) => {
  await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
    </ix-tabs>
    `);
  const tabs = page.locator('ix-tabs');

  await page.setViewportSize({ width: 200, height: 100 });

  await expect(tabs.locator('.overflow-shadow-container')).toHaveClass(
    /overflow-shadow(?!-)/
  );

  await page.setViewportSize({ width: 1000, height: 100 });

  await expect(tabs.locator('.overflow-shadow-container')).not.toHaveClass(
    /overflow-shadow(?!-)/
  );
});

regressionTest.describe('overflow threshold', () => {
  const mountSizedTabs = async (mount: Mount, page: Page) => {
    await mount(`
      <div id="panel" style="width: 1000px;">
        <ix-tabs active-tab-key="tab-1">
          <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
          <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
          <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
        </ix-tabs>
      </div>
    `);
    await expect(page.getByRole('tab')).toHaveCount(3);
    await expect(page.locator('ix-tabs')).toHaveAttribute('hydrated');
    for (const item of await page.locator('ix-tab-item').all()) {
      await expect(item).toHaveAttribute('hydrated');
    }

    const tabsWidth = await page
      .locator('ix-tab-item')
      .evaluateAll((items) =>
        items.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0)
      );

    const setSpare = (spare: number) =>
      page
        .locator('#panel')
        .evaluate(
          (el, width) => (el.style.width = `${width}px`),
          tabsWidth + spare
        );

    const overflowButton = page
      .locator('ix-tabs')
      .getByRole('button', { name: 'Show all tabs' });

    return { setSpare, overflowButton };
  };

  // Below the 44px reserved end padding, which used to count as overflow
  regressionTest(
    'should not show overflow button when tabs fit with little spare space',
    async ({ mount, page }) => {
      const { setSpare, overflowButton } = await mountSizedTabs(mount, page);

      for (const spare of [40, 20, 2]) {
        await setSpare(spare);

        await expect(
          page.locator('ix-tabs .overflow-shadow-container')
        ).not.toHaveClass(/overflow-shadow(?!-)/);
        await expect(overflowButton).toHaveCount(0);
        await expect(page.locator('ix-tab-item').last()).toBeInViewport({
          ratio: 1,
        });
      }
    }
  );

  regressionTest(
    'should show working overflow button when tabs do not fit',
    async ({ mount, page }) => {
      const { setSpare, overflowButton } = await mountSizedTabs(mount, page);

      await setSpare(-20);
      await expect(overflowButton).toBeVisible();

      await overflowButton.click();
      const items = page.locator('ix-tabs ix-dropdown-item');
      await expect(items).toHaveCount(3);
      await items.last().click();

      await expect(page.locator('ix-tabs')).toHaveAttribute(
        'active-tab-key',
        'tab-3'
      );
    }
  );

  regressionTest(
    'should hide overflow button again once tabs fit',
    async ({ mount, page }) => {
      const { setSpare, overflowButton } = await mountSizedTabs(mount, page);

      await setSpare(-20);
      await expect(overflowButton).toBeVisible();

      await setSpare(20);
      await expect(overflowButton).toHaveCount(0);
    }
  );
});

regressionTest(
  'should scroll selected tab into view',
  async ({ mount, page }) => {
    await mount(`
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      <ix-tab-item tab-key="tab-3">Item 3</ix-tab-item>
      <ix-tab-item tab-key="tab-4">Item 4</ix-tab-item>
      <ix-tab-item tab-key="tab-5">Item 5</ix-tab-item>
      <ix-tab-item tab-key="tab-6">Item 6</ix-tab-item>
    </ix-tabs>
  `);
    await page.setViewportSize({ width: 300, height: 100 });
    const clickedTab = page.locator('ix-tab-item').nth(3);
    const lastTab = page.locator('ix-tab-item').last();

    await clickedTab.click();

    await expect(clickedTab).toBeInViewport();
    await expect(lastTab).not.toBeInViewport();
  }
);

regressionTest(
  'should scroll selected tab into view and fully visible inside narrow container',
  async ({ mount, page }) => {
    await mount(`
      <div style="width: 350px; border: 1px solid #ccc; padding: 10px;">
        <ix-tabs style="width: 100%;">
          <ix-tab-item tab-key="tab-1" style="min-width: 100px;">Item 1</ix-tab-item>
          <ix-tab-item tab-key="tab-2" style="min-width: 100px;">Item 2</ix-tab-item>
          <ix-tab-item tab-key="tab-3" style="min-width: 100px;">Item 3</ix-tab-item>
          <ix-tab-item tab-key="tab-4" style="min-width: 100px;">Item 4</ix-tab-item>
          <ix-tab-item tab-key="tab-5" style="min-width: 100px;">Item 5</ix-tab-item>
          <ix-tab-item tab-key="tab-6" style="min-width: 100px;">Item 6</ix-tab-item>
          <ix-tab-item tab-key="tab-7" style="min-width: 100px;">Item 7</ix-tab-item>
          <ix-tab-item tab-key="tab-8" style="min-width: 100px;">Item 8</ix-tab-item>
          <ix-tab-item tab-key="tab-9" style="min-width: 100px;">Item 9</ix-tab-item>
          <ix-tab-item tab-key="tab-10" style="min-width: 100px;">Item 10</ix-tab-item>
        </ix-tabs>
      </div>
    `);

    const tabs = page.locator('ix-tabs');
    const clickedTab = page.locator('ix-tab-item').nth(7);
    const firstTab = page.locator('ix-tab-item').nth(0);

    await expect(firstTab).toBeInViewport();
    await expect(clickedTab).not.toBeInViewport();

    await clickedTab.click();

    await expect(clickedTab).toBeInViewport();
    await expect(firstTab).not.toBeInViewport();

    const [tabBox, firstTabBox, containerBox] = await Promise.all([
      clickedTab.boundingBox(),
      firstTab.boundingBox(),
      tabs.evaluate((el) => {
        const container = el.shadowRoot?.querySelector('.tabs');
        return container?.getBoundingClientRect();
      }),
    ]);

    expect(tabBox).not.toBeNull();
    expect(containerBox).not.toBeNull();
    expect(firstTabBox).not.toBeNull();

    if (!tabBox || !containerBox || !firstTabBox) {
      throw new Error('Expected tab bounding boxes');
    }

    const ARROW_WIDTH = 32;

    expect(tabBox.x).toBeGreaterThanOrEqual(containerBox.x + ARROW_WIDTH);

    expect(tabBox.x + tabBox.width).toBeLessThanOrEqual(
      containerBox.x + containerBox.width - ARROW_WIDTH
    );

    expect(firstTabBox.x + firstTabBox.width).toBeLessThan(
      containerBox.x + ARROW_WIDTH
    );
  }
);

for (const keyFirst of [true, false]) {
  regressionTest(
    `dynamic tabs - restores active tab when ${
      keyFirst ? 'key' : 'item'
    } changes first`,
    async ({ mount, page }) => {
      await mount(`
        <ix-tabs active-tab-key="tab-1">
          <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
          <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
        </ix-tabs>
      `);

      const tabs = page.locator('ix-tabs');
      await expect(tabs).toHaveAttribute('hydrated');
      await expect(tabs.getByRole('tab', { name: 'Item 1' })).toHaveAttribute(
        'aria-selected',
        'true'
      );

      await tabs.evaluate((element: HTMLIxTabsElement) => {
        element.activeTabKey = 'tab-2';
        element.querySelector('ix-tab-item')!.remove();
      });
      await expect(tabs.getByRole('tab', { name: 'Item 2' })).toHaveAttribute(
        'aria-selected',
        'true'
      );

      const changes = await tabs.evaluateHandle((element) => {
        const details: (string | undefined)[] = [];
        element.addEventListener(
          'tabChange',
          (event: CustomEvent<string | undefined>) => {
            details.push(event.detail);
          }
        );
        return details;
      });

      await tabs.evaluate((element: HTMLIxTabsElement, keyFirst) => {
        if (keyFirst) {
          element.activeTabKey = 'tab-1';
        }
        const firstTab = document.createElement('ix-tab-item');
        firstTab.textContent = 'Item 1';
        element.prepend(firstTab);
        firstTab.tabKey = 'tab-1';
        if (!keyFirst) {
          element.activeTabKey = 'tab-1';
        }
      }, keyFirst);

      await expect(tabs.getByRole('tab', { name: 'Item 1' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(tabs.getByRole('tab', { name: 'Item 2' })).toHaveAttribute(
        'aria-selected',
        'false'
      );
      await expect(tabs).toHaveJSProperty('activeTabKey', 'tab-1');
      expect(await changes.jsonValue()).toEqual([]);
    }
  );
}

regressionTest(
  'dynamic tabs - should preserve default classes when adding custom classes during re-render',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      </ix-tabs>
    `);

    await page.evaluate(() => {
      const tabsElement = document.querySelector('ix-tabs');

      if (!tabsElement) {
        throw new Error('Expected ix-tabs element');
      }

      tabsElement.innerHTML = `
        <ix-tab-item tab-key="tab-1" class="new">Item 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2" class="new">Item 2</ix-tab-item>
      `;
    });

    const tabs = page.locator('ix-tab-item');

    await expect(tabs.nth(0)).toHaveAttribute('hydrated');
    await expect(tabs.nth(1)).toHaveAttribute('hydrated');
    for (const className of ['new', 'bottom']) {
      await expect(tabs.nth(0)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
      await expect(tabs.nth(1)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
    }

    await tabs.nth(0).click();
    await expect(tabs.nth(0)).toHaveClass(/\bselected\b/);

    await tabs.nth(1).click();
    await expect(tabs.nth(0)).not.toHaveClass(/\bselected\b/);
    await expect(tabs.nth(1)).toHaveClass(/\bselected\b/);
  }
);

regressionTest(
  'dynamic tabs - should preserve top placement classes when adding custom classes',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs placement="top">
        <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      </ix-tabs>
    `);

    await page.evaluate(() => {
      const tabsElement = document.querySelector('ix-tabs');

      if (!tabsElement) {
        throw new Error('Expected ix-tabs element');
      }

      tabsElement.innerHTML = `
        <ix-tab-item tab-key="tab-1" class="new">Item 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2" class="new">Item 2</ix-tab-item>
      `;
    });

    const tabs = page.locator('ix-tab-item');

    await expect(tabs.nth(0)).toHaveAttribute('hydrated');
    await expect(tabs.nth(1)).toHaveAttribute('hydrated');
    for (const className of ['new', 'top']) {
      await expect(tabs.nth(0)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
      await expect(tabs.nth(1)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
    }
  }
);

regressionTest(
  'dynamic tabs - should preserve stretched layout classes when adding custom classes',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs layout="stretched">
        <ix-tab-item tab-key="tab-1">Item 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Item 2</ix-tab-item>
      </ix-tabs>
    `);

    await page.evaluate(() => {
      const tabsElement = document.querySelector('ix-tabs');

      if (!tabsElement) {
        throw new Error('Expected ix-tabs element');
      }

      tabsElement.innerHTML = `
        <ix-tab-item tab-key="tab-1" class="new">Item 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2" class="new">Item 2</ix-tab-item>
      `;
    });

    const tabs = page.locator('ix-tab-item');

    await expect(tabs.nth(0)).toHaveAttribute('hydrated');

    for (const className of ['new', 'bottom', 'stretched']) {
      await expect(tabs.nth(0)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
      await expect(tabs.nth(1)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
    }
  }
);

regressionTest(
  'dynamic tabs - should handle disabled state and class changes',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1">Tab 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Tab 2</ix-tab-item>
      </ix-tabs>
    `);

    await page.evaluate(() => {
      const tabsElement = document.querySelector('ix-tabs');

      if (!tabsElement) {
        throw new Error('Expected ix-tabs element');
      }

      tabsElement.innerHTML = `
        <ix-tab-item tab-key="tab-1" disabled class="new">Tab 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2" class="new">Tab 2</ix-tab-item>
      `;
    });

    const tabs = page.locator('ix-tab-item');

    await expect(tabs.nth(0)).toHaveAttribute('hydrated');
    await expect(tabs.nth(1)).toHaveAttribute('hydrated');
    for (const className of ['new', 'bottom']) {
      await expect(tabs.nth(0)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
      await expect(tabs.nth(1)).toHaveClass(
        new RegExp(String.raw`\b${className}\b`)
      );
    }

    await expect(tabs.nth(0)).toHaveAttribute('disabled', '');
    await expect(tabs.nth(0)).toHaveClass(/\bdisabled\b/);

    await expect(tabs.nth(1)).not.toHaveAttribute('disabled');
    await expect(tabs.nth(1)).not.toHaveClass(/\bdisabled\b/);

    await expect(tabs.nth(0)).not.toHaveClass(/\bselected\b/);

    await tabs.nth(1).click();
    await expect(tabs.nth(0)).not.toHaveClass(/\bselected\b/);
    await expect(tabs.nth(1)).toHaveClass(/\bselected\b/);
  }
);

regressionTest(
  'should set active tab via activeTabKey prop',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-2">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
        <ix-tab-item tab-key="tab-3" label="Tab 3"></ix-tab-item>
      </ix-tabs>
    `);

    const secondTab = page.locator('ix-tab-item').nth(1);
    await expect(secondTab).toHaveClass(/\bselected\b/);
    await expect(page.locator('ix-tab-item').nth(0)).not.toHaveClass(
      /\bselected\b/
    );
  }
);

regressionTest(
  'should emit tabChange event with tabKey on tab click',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
        <ix-tab-item tab-key="tab-3" label="Tab 3"></ix-tab-item>
      </ix-tabs>
    `);

    const tabs = page.locator('ix-tabs');

    const eventPromise = tabs.evaluate((e) => {
      return new Promise<string>((resolve) => {
        e.addEventListener('tabChange', (event: any) => resolve(event.detail));
      });
    });

    await page.locator('ix-tab-item').nth(2).click();

    const detail = await eventPromise;
    expect(detail).toBe('tab-3');
  }
);

regressionTest(
  'should update active tab when activeTabKey changes programmatically',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
        <ix-tab-item tab-key="tab-3" label="Tab 3"></ix-tab-item>
      </ix-tabs>
    `);

    await expect(page.locator('ix-tab-item').nth(0)).toHaveClass(
      /\bselected\b/
    );

    await page.evaluate(() => {
      document.querySelector('ix-tabs')!.activeTabKey = 'tab-3';
    });

    await expect(page.locator('ix-tab-item').nth(2)).toHaveClass(
      /\bselected\b/
    );
    await expect(page.locator('ix-tab-item').nth(0)).not.toHaveClass(
      /\bselected\b/
    );
  }
);

regressionTest(
  'should not emit tabChange when activeTabKey changes programmatically',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
      </ix-tabs>
    `);

    const tabs = page.locator('ix-tabs');
    await expect(tabs).toHaveAttribute('hydrated', '');

    const changes = await tabs.evaluateHandle((element) => {
      const details: (string | undefined)[] = [];
      element.addEventListener('tabChange', (event: CustomEvent) =>
        details.push(event.detail)
      );
      return details;
    });

    await tabs.evaluate((element: HTMLIxTabsElement) => {
      element.activeTabKey = 'tab-2';
    });

    await expect(page.locator('ix-tab-item').nth(1)).toHaveClass(
      /\bselected\b/
    );

    await page.locator('ix-tab-item').nth(0).click();
    await expect(page.locator('ix-tab-item').nth(0)).toHaveClass(
      /\bselected\b/
    );

    expect(await changes.jsonValue()).toEqual(['tab-1']);
  }
);

regressionTest(
  'should not select or emit on render after keyboard interaction',
  async ({ mount, page }) => {
    await mount(
      `<button id="render">Render tabs</button><div id="host"></div>`
    );

    const changes = await page.evaluateHandle(() => {
      const details: (string | undefined)[] = [];
      document.querySelector('#render')?.addEventListener('click', () => {
        const host = document.querySelector('#host');
        if (!host) {
          return;
        }
        host.innerHTML = `
          <ix-tabs id="tabs">
            <ix-tab-item tab-key="a">Tab A</ix-tab-item>
            <ix-tab-item tab-key="b">Tab B</ix-tab-item>
          </ix-tabs>`;
        document
          .querySelector('#tabs')
          ?.addEventListener('tabChange', (event: Event) =>
            details.push((event as CustomEvent).detail)
          );
      });
      return details;
    });

    await page.keyboard.press('Tab');
    await expect(page.locator('#render')).toBeFocused();
    await page.keyboard.press('Enter');

    const tabs = page.locator('ix-tabs');
    await expect(tabs).toHaveAttribute('hydrated', '');
    await expect(page.locator('ix-tab-item').nth(0)).toHaveAttribute(
      'hydrated',
      ''
    );
    await expect(page.locator('ix-tab-item').nth(0)).not.toHaveClass(
      /\bselected\b/
    );
    await expect(page.locator('ix-tab-item').nth(1)).not.toHaveClass(
      /\bselected\b/
    );
    expect(await changes.jsonValue()).toEqual([]);
  }
);

regressionTest(
  'should keep unselected tabs reachable by keyboard',
  async ({ mount, page }) => {
    await mount(`
      <button>Before</button>
      <ix-tabs>
        <ix-tab-item tab-key="a" disabled>Tab A</ix-tab-item>
        <ix-tab-item tab-key="b">Tab B</ix-tab-item>
        <ix-tab-item tab-key="c">Tab C</ix-tab-item>
      </ix-tabs>
    `);

    const tabB = page.getByRole('tab', { name: 'Tab B' });
    const tabC = page.getByRole('tab', { name: 'Tab C' });
    await expect(tabB).toHaveAttribute('hydrated', '');

    await page.getByRole('button', { name: 'Before' }).focus();
    await page.keyboard.press('Tab');
    await expect(tabB).toBeFocused();
    await expect(tabB).toHaveAttribute('aria-selected', 'false');

    await page.keyboard.press('ArrowRight');
    await expect(tabC).toBeFocused();
    await expect(tabC).toHaveAttribute('aria-selected', 'true');
    await expect(tabB).toHaveAttribute('tabindex', '-1');
  }
);

regressionTest(
  'should emit tabChange once and roll back when tab change is prevented',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
        <ix-tab-item tab-key="tab-3" label="Tab 3"></ix-tab-item>
      </ix-tabs>
    `);

    const tabs = page.locator('ix-tabs');
    const thirdTab = page.locator('ix-tab-item').nth(2);

    const emitCount = tabs.evaluate((element) => {
      return new Promise<number>((resolve) => {
        let count = 0;

        element.addEventListener(
          'tabChange',
          (event) => {
            count += 1;
            event.preventDefault();
            resolve(count);
          },
          { once: true }
        );
      });
    });

    await thirdTab.click();

    expect(await emitCount).toBe(1);
    await expect(page.locator('ix-tab-item').nth(0)).toHaveClass(
      /\bselected\b/
    );
    await expect(thirdTab).not.toHaveClass(/\bselected\b/);
  }
);

regressionTest(
  'should render label prop in tab item',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs>
        <ix-tab-item tab-key="tab-1" label="First Label"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Second Label"></ix-tab-item>
      </ix-tabs>
    `);

    await expect(page.locator('ix-tab-item').nth(0)).toContainText(
      'First Label'
    );
    await expect(page.locator('ix-tab-item').nth(1)).toContainText(
      'Second Label'
    );
  }
);

regressionTest(
  'should emit tabClose event when closable tab close button is clicked',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1" closable></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
      </ix-tabs>
    `);

    const tabs = page.locator('ix-tabs');

    const eventPromise = tabs.evaluate((e) => {
      return new Promise<string>((resolve) => {
        e.addEventListener('tabClose', (event: any) =>
          resolve(event.detail.tabKey)
        );
      });
    });

    const closeButton = page
      .locator('ix-tab-item')
      .nth(0)
      .locator('ix-icon-button');
    await closeButton.click();

    const closedTabKey = await eventPromise;
    expect(closedTabKey).toBe('tab-1');
  }
);

regressionTest('tab re-selection algorithm', async ({ mount, page }) => {
  await mount(`
      <ix-tabs active-tab-key="tab-3">
        <ix-tab-item tab-key="tab-1">Tab 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Tab 2</ix-tab-item>
        <ix-tab-item tab-key="tab-3">Tab 3</ix-tab-item>
        <ix-tab-item tab-key="tab-4">Tab 4</ix-tab-item>
        <ix-tab-item tab-key="tab-5">Tab 5</ix-tab-item>
      </ix-tabs>
    `);

  await expect(page.locator('ix-tab-item').nth(2)).toHaveClass(/\bselected\b/);

  // Remove Tab 3, select Tab 4 as replacement
  await page.evaluate(() => {
    const tabs = document.querySelector('ix-tabs')!;
    tabs.innerHTML = `
        <ix-tab-item tab-key="tab-1">Tab 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Tab 2</ix-tab-item>
        <ix-tab-item tab-key="tab-4">Tab 4</ix-tab-item>
        <ix-tab-item tab-key="tab-5">Tab 5</ix-tab-item>
      `;
    tabs.activeTabKey = 'tab-4';
  });

  await expect(page.locator('ix-tab-item').nth(2)).toHaveClass(/\bselected\b/);

  // Select Tab 5, then remove it, select Tab 4
  await page.locator('ix-tab-item').nth(3).click();
  await expect(page.locator('ix-tab-item').nth(3)).toHaveClass(/\bselected\b/);

  await page.evaluate(() => {
    const tabs = document.querySelector('ix-tabs')!;
    tabs.innerHTML = `
        <ix-tab-item tab-key="tab-1">Tab 1</ix-tab-item>
        <ix-tab-item tab-key="tab-2">Tab 2</ix-tab-item>
        <ix-tab-item tab-key="tab-4">Tab 4</ix-tab-item>
      `;
    tabs.activeTabKey = 'tab-4';
  });

  await expect(page.locator('ix-tab-item').nth(2)).toHaveClass(/\bselected\b/);

  // Reduce to single tab
  await page.evaluate(() => {
    const tabs = document.querySelector('ix-tabs')!;
    tabs.innerHTML = `<ix-tab-item tab-key="tab-1">Tab 1</ix-tab-item>`;
    tabs.activeTabKey = 'tab-1';
  });

  await expect(page.locator('ix-tab-item').nth(0)).toHaveClass(/\bselected\b/);
});

regressionTest(
  'disabled tab should not be selectable by click',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2" disabled></ix-tab-item>
        <ix-tab-item tab-key="tab-3" label="Tab 3"></ix-tab-item>
      </ix-tabs>
    `);

    const tab1 = page.locator('ix-tab-item').nth(0);
    const tab2 = page.locator('ix-tab-item').nth(1);
    const tab3 = page.locator('ix-tab-item').nth(2);

    await tab1.click();
    await expect(tab1).toHaveClass(/\bselected\b/);
    await expect(tab2).toHaveClass(/\bdisabled\b/);

    await tab2.dispatchEvent('click');
    await expect(tab1).toHaveClass(/\bselected\b/);
    await expect(tab2).not.toHaveClass(/\bselected\b/);

    await tab3.click();
    await expect(tab3).toHaveClass(/\bselected\b/);
    await expect(tab1).not.toHaveClass(/\bselected\b/);
  }
);

regressionTest(
  'disabled tab should be skipped during keyboard navigation',
  async ({ mount, page }) => {
    await mount(`
      <ix-tabs active-tab-key="tab-1">
        <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
        <ix-tab-item tab-key="tab-2" label="Tab 2" disabled></ix-tab-item>
        <ix-tab-item tab-key="tab-3" label="Tab 3"></ix-tab-item>
      </ix-tabs>
    `);

    const tab1 = page.locator('ix-tab-item').nth(0);
    const tab3 = page.locator('ix-tab-item').nth(2);

    await tab1.click();
    await expect(tab1).toHaveClass(/\bselected\b/);

    await page.keyboard.press('ArrowRight');

    await expect(tab3).toHaveClass(/\bselected\b/);
    await expect(tab3).toBeFocused();

    await page.keyboard.press('ArrowLeft');

    await expect(tab1).toHaveClass(/\bselected\b/);
    await expect(tab1).toBeFocused();
  }
);

regressionTest(
  'disabled tab in overflow dropdown should not be selectable',
  async ({ mount, page }) => {
    await mount(`
      <div style="width: 200px;">
        <ix-tabs active-tab-key="tab-1">
          <ix-tab-item tab-key="tab-1" label="Tab 1"></ix-tab-item>
          <ix-tab-item tab-key="tab-2" label="Tab 2"></ix-tab-item>
          <ix-tab-item tab-key="tab-3" label="Tab 3" disabled></ix-tab-item>
          <ix-tab-item tab-key="tab-4" label="Tab 4"></ix-tab-item>
          <ix-tab-item tab-key="tab-5" label="Tab 5"></ix-tab-item>
        </ix-tabs>
      </div>
    `);

    const tabs = page.locator('ix-tabs');
    const overflowButton = tabs.locator('ix-dropdown-button.tabs-context-menu');

    await expect(overflowButton).toBeVisible();

    await overflowButton.click();

    const disabledItem = page.locator('ix-dropdown-item', {
      hasText: 'Tab 3',
    });
    await expect(disabledItem).toBeVisible();
    await expect(disabledItem).toHaveAttribute('disabled', '');

    await disabledItem.click({ force: true });
    await expect(page.locator('ix-tab-item').nth(0)).toHaveClass(
      /\bselected\b/
    );
  }
);
