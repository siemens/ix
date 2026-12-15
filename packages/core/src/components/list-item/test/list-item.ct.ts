/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { expectAccessibleNode, regressionTest } from '@utils/test';

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`
    <ix-list>
      <ix-list-item label="Project Alpha" description="Updated today">
        <button slot="action" aria-label="Open project">Open</button>
      </ix-list-item>
    </ix-list>
  `);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest(
  'restores the primary action label after removing an external name',
  async ({ mount, page }) => {
    await mount(`
    <span id="external">Open project</span>
    <ix-list-item label="Project Alpha" aria-labelledby="external">
      <button slot="action">Archive</button>
    </ix-list-item>
  `);
    const item = page.locator('ix-list-item');
    await expect(item).toHaveAttribute('hydrated');
    await expectAccessibleNode(page, { role: 'button', name: 'Open project' });
    await item.evaluate((host) => host.removeAttribute('aria-labelledby'));
    await expectAccessibleNode(page, { role: 'button', name: 'Project Alpha' });
    await expect(item.getByRole('button', { name: 'Archive' })).toBeVisible();
  }
);

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-list-item label="Project Alpha">
      <button slot="action">Open</button>
    </ix-list-item>
  `);

  const item = page.locator('ix-list-item');
  await expect(item).toHaveAttribute('hydrated');
  await expect(item).toBeVisible();
  await expect(item).toHaveAttribute('role', 'listitem');
  await expect(item.locator('.label')).toHaveText('Project Alpha');
  await expect(item.locator('.label')).toBeVisible();
});

regressionTest(
  'keeps default slot content inline with standard content',
  async ({ mount, page }) => {
    await mount(`
    <ix-list-item label="Project Alpha">
      <span class="inline-extra">Extra</span>
    </ix-list-item>
  `);

    const item = page.locator('ix-list-item');
    const primaryAction = item.locator('.primary-action');
    const label = item.locator('.label');
    const extra = item.locator('.inline-extra');

    await expect(item).toHaveAttribute('hydrated');
    await expect(primaryAction).toHaveCSS('display', 'flex');
    await expect(label).toBeVisible();
    await expect(extra).toBeVisible();

    const labelRect = await label.boundingBox();
    const extraRect = await extra.boundingBox();

    expect(labelRect).not.toBeNull();
    expect(extraRect).not.toBeNull();

    const verticalOffset = Math.abs(
      (labelRect?.y ?? 0) - (extraRect?.y ?? Number.POSITIVE_INFINITY)
    );

    expect(verticalOffset).toBeLessThan(4);
  }
);

regressionTest(
  'focuses the primary action with the keyboard',
  async ({ mount, page }) => {
    await mount(`
    <div>
      <button id="before-list-item">Before list item</button>
      <ix-list-item label="Project Alpha"></ix-list-item>
    </div>
  `);

    const item = page.locator('ix-list-item');
    const primaryAction = item.locator('.primary-action');
    await expect(item).toHaveAttribute('hydrated');
    await expect(primaryAction).toHaveAttribute('tabindex', '0');
    await page.locator('#before-list-item').focus();
    await page.keyboard.press('Tab');

    await expect(primaryAction).toBeFocused();
  }
);

regressionTest(
  'navigates standalone action controls with arrow keys',
  async ({ mount, page }) => {
    await mount(`
    <ix-list-item label="Project Alpha">
      <div slot="action">
        <button>First action</button>
        <button>Second action</button>
      </div>
    </ix-list-item>
  `);

    const item = page.locator('ix-list-item');
    const primaryAction = item.locator('.primary-action');
    const firstAction = item.locator('[slot="action"] button').first();
    const secondAction = item.locator('[slot="action"] button').last();

    await primaryAction.focus();
    await primaryAction.press('ArrowRight');
    await expect(firstAction).toBeFocused();

    await firstAction.press('ArrowRight');
    await expect(secondAction).toBeFocused();

    await secondAction.press('ArrowLeft');
    await expect(firstAction).toBeFocused();
  }
);

regressionTest(
  'renders standard content and custom content',
  async ({ mount, page }) => {
    await mount(`
    <div>
      <ix-list-item
        label="Standard label"
        description="Description"
      ></ix-list-item>
      <ix-list-item label="Hidden fallback">
        <span class="custom-content">Custom content</span>
      </ix-list-item>
    </div>
  `);

    const items = page.locator('ix-list-item');
    await expect(items.nth(0).locator('.label')).toHaveText('Standard label');
    await expect(items.nth(0).locator('.description')).toHaveText(
      'Description'
    );
    await expect(items.nth(1).locator('.custom-content')).toHaveText(
      'Custom content'
    );
    await expect(items.nth(1).locator('.label')).toHaveText('Hidden fallback');
  }
);

regressionTest(
  'changes selection only when the checkbox is activated',
  async ({ mount, page }) => {
    await mount(
      `<ix-list-item label="Selectable" checkbox selected active aria-label-checkbox="Select this item"></ix-list-item>`
    );

    const item = page.locator('ix-list-item');
    const primaryAction = item.locator('.primary-action');
    const selectedChanges = await item.evaluateHandle((element) => {
      const details: boolean[] = [];
      element.addEventListener('selectedChange', (event) =>
        details.push((event as CustomEvent<boolean>).detail)
      );
      return details;
    });
    const itemClicks = await item.evaluateHandle((element) => {
      const count = { value: 0 };
      element.addEventListener('itemClick', () => count.value++);
      return count;
    });

    const checkbox = item.locator('ix-checkbox input');

    await expect(primaryAction).not.toHaveAttribute('role', 'checkbox');
    await expect(primaryAction).not.toHaveAttribute('aria-checked', 'true');
    await expect(checkbox).toBeChecked();
    await expect(checkbox).toHaveAttribute('aria-label', 'Select this item');
    await primaryAction.click();
    expect(await selectedChanges.evaluate((details) => details)).toEqual([]);
    await expect(primaryAction).toBeFocused();
    await checkbox.click();

    expect(await selectedChanges.evaluate((details) => details)).toEqual([
      false,
    ]);
    expect(await itemClicks.evaluate((count) => count.value)).toBe(1);
    await expect(item).toHaveAttribute('selected', '');
  }
);

regressionTest(
  'emits itemClick for non-interactive item areas only',
  async ({ mount, page }) => {
    await mount(`
    <ix-list-item label="Project Alpha" checkbox active>
      <span class="custom-content">Custom content</span>
      <button slot="action">Action</button>
    </ix-list-item>
  `);

    const item = page.locator('ix-list-item');
    const eventCounter = await item.evaluateHandle((element) => {
      const counter = { itemClick: 0 };
      element.addEventListener('itemClick', () => counter.itemClick++);
      return counter;
    });

    await item.locator('.primary-action').click();
    await item.locator('.custom-content').click();
    await item.locator('.item-surface').click({ position: { x: 2, y: 2 } });
    await item.locator('ix-checkbox input').click();
    await item.locator('[slot="action"]').click();

    expect(await eventCounter.evaluate((counter) => counter.itemClick)).toBe(3);
  }
);

regressionTest(
  'activates the item only when active without affecting child controls',
  async ({ mount, page }) => {
    await mount(`
      <ix-list-item label="Inactive item">
        <button slot="action">Inactive child</button>
      </ix-list-item>
      <ix-list-item label="Active item" active>
        <button slot="action">Active child</button>
      </ix-list-item>
    `);

    const items = page.locator('ix-list-item');
    const counters = await items.first().evaluateHandle((firstItem) => {
      const elements = [firstItem, firstItem.nextElementSibling].filter(
        (element): element is Element => element !== null
      );
      const counts = {
        itemClicks: [0, 0],
        childClicks: [0, 0],
      };
      elements.forEach((element, index) => {
        element.addEventListener('itemClick', () => counts.itemClicks[index]++);
        element
          .querySelector('[slot="action"]')
          ?.addEventListener('click', () => counts.childClicks[index]++);
      });
      return counts;
    });

    await expect(items.nth(0)).not.toHaveAttribute('active', '');
    await items.nth(0).locator('.primary-action').click();
    await items.nth(0).locator('[slot="action"]').click();
    await items.nth(1).locator('.primary-action').click();
    await items.nth(1).locator('[slot="action"]').click();

    expect(await counters.evaluate((counts) => counts.itemClicks)).toEqual([
      0, 1,
    ]);
    expect(await counters.evaluate((counts) => counts.childClicks)).toEqual([
      1, 1,
    ]);
  }
);

regressionTest('shows actions by default', async ({ mount, page }) => {
  await mount(`
    <ix-list-item label="Project Alpha">
      <button slot="action">Action</button>
    </ix-list-item>
  `);

  await expect(page.locator('ix-list-item .action')).toHaveCSS(
    'visibility',
    'visible'
  );
});

regressionTest('aligns action slot content', async ({ mount, page }) => {
  await mount(`
    <div>
      <ix-list-item label="Centered action">
        <button slot="action">Action</button>
      </ix-list-item>
      <ix-list-item label="Start action" action-slot-alignment="start">
        <button slot="action">Action</button>
      </ix-list-item>
    </div>
  `);

  const items = page.locator('ix-list-item');
  await expect(items.nth(0)).toHaveAttribute('action-slot-alignment', 'center');
  await expect(items.nth(0).locator('.action')).toHaveCSS(
    'align-items',
    'center'
  );
  await expect(items.nth(1).locator('.action')).toHaveCSS(
    'align-items',
    'start'
  );
});

regressionTest(
  'does not show the item pressed state for interactive controls',
  async ({ mount, page }) => {
    await mount(`
    <ix-list-item label="Project Alpha" checkbox active>
      <button slot="action">Action</button>
    </ix-list-item>
  `);

    const itemSurface = page.locator('ix-list-item .item-surface');
    const controls = [
      page.locator('ix-list-item ix-checkbox input'),
      page.locator('ix-list-item [slot="action"]'),
    ];

    for (const control of controls) {
      await control.hover();
      const hoverBackground = await itemSurface.evaluate(
        (element) => getComputedStyle(element).backgroundColor
      );

      await page.mouse.down();
      await expect(itemSurface).toHaveCSS('background-color', hoverBackground);
      await page.mouse.up();
    }
  }
);

regressionTest(
  'reveals actions on hover and focus when configured',
  async ({ mount, page }) => {
    await mount(`
    <ix-list-item label="Project Alpha" action-on-hover>
      <button slot="action">Action</button>
    </ix-list-item>
  `);

    const item = page.locator('ix-list-item');
    const action = item.locator('.action');

    await expect(action).toHaveCSS('visibility', 'hidden');
    await item.hover();
    await expect(action).toHaveCSS('visibility', 'visible');

    await page.mouse.move(0, 0);
    await item.focus();
    await expect(action).toHaveCSS('visibility', 'visible');
  }
);

regressionTest(
  'disables the primary and action regions',
  async ({ mount, page }) => {
    await mount(`
    <ix-list-item label="Disabled" description="Unavailable" disabled>
      <button slot="action">Action</button>
    </ix-list-item>
  `);

    const item = page.locator('ix-list-item');
    // The colour property only resolves once the component styles are applied
    await expect(item).toHaveAttribute('hydrated');
    const disabledTextColor = await item.evaluate((element) => {
      const resolver = document.createElement('span');
      resolver.style.color = getComputedStyle(element)
        .getPropertyValue('--ix-list-item--color--disabled')
        .trim();
      element.append(resolver);
      const color = getComputedStyle(resolver).color;
      resolver.remove();
      return color;
    });
    await expect(item.locator('.primary-action')).toBeDisabled();
    await expect(item.locator('.action')).toHaveAttribute('inert', '');
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await expect(item.locator('.label')).toHaveCSS('color', disabledTextColor);
    await expect(item.locator('.description')).toHaveCSS(
      'color',
      disabledTextColor
    );
  }
);

regressionTest('uses selected state colors', async ({ mount, page }) => {
  await mount(`<ix-list-item label="Selected" selected></ix-list-item>`);

  const item = page.locator('ix-list-item');
  // The colour property only resolves once the component styles are applied
  await expect(item).toHaveAttribute('hydrated');
  const selectedColor = await item.evaluate((element) => {
    const resolver = document.createElement('span');
    resolver.style.backgroundColor = getComputedStyle(element)
      .getPropertyValue('--ix-list-item--background--selected')
      .trim();
    element.append(resolver);
    const color = getComputedStyle(resolver).backgroundColor;
    resolver.remove();
    return color;
  });

  await expect(item.locator('.item-surface')).toHaveCSS(
    'background-color',
    selectedColor
  );
});
