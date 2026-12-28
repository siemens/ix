/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { iconDragGripper } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

function assertNotNull<T>(value: T | null): asserts value is T {
  expect(value).not.toBeNull();
}

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`
    <ix-list aria-label="Projects">
      <ix-list-item label="Project Alpha" tooltip-text=""></ix-list-item>
      <ix-list-item label="Project Beta" tooltip-text=""></ix-list-item>
      <ix-list-item label="Project Gamma" tooltip-text="" disabled></ix-list-item>
    </ix-list>
  `);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-list>
      <ix-list-item label="Project Alpha"></ix-list-item>
    </ix-list>
  `);

  const list = page.locator('ix-list');
  await expect(list).toHaveAttribute('hydrated');
  await expect(list).toBeVisible();
  await expect(list).toHaveAttribute('role', 'list');
  await expect(list.locator('ix-list-item')).toHaveAttribute(
    'role',
    'listitem'
  );
});

regressionTest(
  'synchronizes items after the list reconnects',
  async ({ mount, page }) => {
    await mount(`
      <div>
        <ix-list>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
        </ix-list>
      </div>
    `);

    const items = page.locator('ix-list-item');
    await expect(items.first()).toHaveAttribute('tabindex', '0');

    await page.evaluate(() => {
      const list = document.querySelector('ix-list');
      if (!list) {
        throw new Error('Expected ix-list to exist');
      }

      list.remove();
      document.querySelector('div')?.append(list);
    });

    await items.first().evaluate((element) => {
      element.setAttribute('disabled', '');
    });

    await expect(items.nth(1)).toHaveAttribute('tabindex', '0');
  }
);

regressionTest('renders draggable grippers', async ({ mount, page }) => {
  await mount(
    `
      <ix-list draggable aria-label="Projects">
        <ix-list-item label="Project Alpha"></ix-list-item>
        <ix-list-item label="Project Beta" disabled></ix-list-item>
      </ix-list>
    `,
    { icons: { iconDragGripper } }
  );

  const grippers = page.locator('.drag-gripper');
  await expect(grippers).toHaveCount(2);
  await expect(grippers.first()).toBeVisible();
  await expect(grippers.first()).toHaveAttribute(
    'aria-label',
    'Reorder list item'
  );
  await expect(grippers.nth(1)).toBeDisabled();
});

regressionTest(
  'keeps drag gripper pressed state through list item re-renders',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable aria-label="Projects">
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const item = page.locator('ix-list-item').first();
    const gripper = item.locator('.drag-gripper');

    await expect(item).toHaveAttribute('hydrated');
    await expect(gripper).toBeEnabled();
    await gripper.focus();
    await expect(gripper).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(item).toHaveClass(/\bdragging\b/);
    await expect(gripper).toHaveAttribute('aria-pressed', 'true');

    await item.evaluate((element) => {
      element.label = 'Project Alpha updated';
    });

    await expect(gripper).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');

    await expect(item).not.toHaveClass(/\bdragging\b/);
    await expect(gripper).toHaveAttribute('aria-pressed', 'false');
  }
);

regressionTest(
  'uses one remembered tab stop per item focus group',
  async ({ mount, page }) => {
    await mount(
      `
        <div>
          <button id="before-list">Before list</button>
          <ix-list draggable aria-label="Projects">
            <ix-list-item label="Project Alpha" checkbox>
              <div slot="action">
                <button>First action</button>
                <button>Second action</button>
              </div>
            </ix-list-item>
            <ix-list-item label="Project Beta" checkbox>
              <button slot="action">Inactive action</button>
            </ix-list-item>
          </ix-list>
          <button id="after-list">After list</button>
        </div>
      `,
      { icons: { iconDragGripper } }
    );

    const items = page.locator('ix-list-item');
    const firstItem = items.first();
    const firstPrimaryAction = firstItem.locator('.primary-action');
    const firstGripper = firstItem.locator('.drag-gripper');
    const firstCheckbox = firstItem.locator('ix-checkbox input');
    const firstAction = firstItem.locator('[slot="action"] button').first();
    const secondAction = firstItem.locator('[slot="action"] button').last();

    await expect(firstGripper).toHaveAttribute('tabindex', '0');
    await expect(firstCheckbox).toHaveAttribute('tabindex', '-1');
    await expect(firstAction).toHaveAttribute('tabindex', '0');
    await expect(secondAction).toHaveAttribute('tabindex', '-1');
    await expect(items.nth(1).locator('.drag-gripper')).toHaveAttribute(
      'tabindex',
      '-1'
    );
    await expect(items.nth(1).locator('ix-checkbox input')).toHaveAttribute(
      'tabindex',
      '-1'
    );
    await expect(items.nth(1).locator('[slot="action"]')).toHaveAttribute(
      'tabindex',
      '-1'
    );

    await page.locator('#before-list').focus();
    await page.keyboard.press('Tab');
    await expect(firstPrimaryAction).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(firstGripper).toBeFocused();

    await firstGripper.press('ArrowRight');
    await expect(firstCheckbox).toBeFocused();
    await expect(firstGripper).toHaveAttribute('tabindex', '-1');
    await expect(firstCheckbox).toHaveAttribute('tabindex', '0');

    await firstCheckbox.press('ArrowRight');
    await expect(firstGripper).toBeFocused();
    await firstGripper.press('ArrowLeft');
    await expect(firstCheckbox).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(firstAction).toBeFocused();

    await firstAction.press('ArrowLeft');
    await expect(secondAction).toBeFocused();
    await expect(firstAction).toHaveAttribute('tabindex', '-1');
    await expect(secondAction).toHaveAttribute('tabindex', '0');

    await page.keyboard.press('Tab');
    await expect(page.locator('#after-list')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(secondAction).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(firstCheckbox).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(firstPrimaryAction).toBeFocused();

    await firstPrimaryAction.press('ArrowLeft');
    await expect(firstPrimaryAction).toBeFocused();
    await firstPrimaryAction.press('ArrowRight');
    await expect(firstGripper).toBeFocused();

    await expect(firstGripper).toHaveCSS('outline-style', 'solid');
    await expect(firstGripper).toHaveCSS('outline-offset', '-2px');
  }
);

regressionTest(
  'updates group tab stops when focus moves to another item',
  async ({ mount, page }) => {
    await mount(`
      <div>
        <ix-list checkbox>
          <ix-list-item label="Project Alpha">
            <ix-icon-button
              slot="action"
              aria-label="First action"
            ></ix-icon-button>
          </ix-list-item>
          <ix-list-item label="Project Beta">
            <ix-icon-button
              slot="action"
              aria-label="Second action"
            ></ix-icon-button>
          </ix-list-item>
        </ix-list>
        <button id="after-list">After list</button>
      </div>
    `);

    const items = page.locator('ix-list-item');
    const secondPrimaryAction = items.nth(1).locator('.primary-action');
    const secondCheckbox = items.nth(1).locator('ix-checkbox input');
    const secondAction = items.nth(1).getByLabel('Second action');

    await expect(page.locator('ix-list')).toHaveAttribute('hydrated');
    await expect(items.nth(1)).toHaveAttribute('hydrated');
    const firstPrimaryAction = items.first().locator('.primary-action');
    await firstPrimaryAction.focus();
    await firstPrimaryAction.press('ArrowDown');

    await expect(secondPrimaryAction).toBeFocused();
    await expect(secondCheckbox).toHaveAttribute('tabindex', '0');
    await expect(secondAction).toHaveAttribute('tabindex', '0');

    await page.keyboard.press('Tab');
    await expect(secondCheckbox).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(secondAction).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after-list')).toBeFocused();
  }
);

regressionTest(
  'roves to previous and next items from drag gripper with arrow keys',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable aria-label="Projects">
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const firstGripper = page.locator(
      'ix-list-item[label="Project Alpha"] .drag-gripper'
    );
    const secondPrimaryAction = page
      .locator('ix-list-item .primary-action')
      .nth(1);
    const firstPrimaryAction = page
      .locator('ix-list-item .primary-action')
      .first();

    await firstGripper.focus();
    await firstGripper.press('ArrowDown');
    await expect(secondPrimaryAction).toBeFocused();

    await secondPrimaryAction.press('ArrowRight');
    const secondGripper = page.locator(
      'ix-list-item[label="Project Beta"] .drag-gripper'
    );
    await expect(secondGripper).toBeFocused();

    await secondGripper.press('ArrowUp');
    await expect(firstPrimaryAction).toBeFocused();
  }
);

regressionTest(
  'does not display grippers by default',
  async ({ mount, page }) => {
    await mount(`<ix-list><ix-list-item label="Project Alpha" /></ix-list>`);

    await expect(page.locator('.drag-gripper')).toBeHidden();
  }
);

regressionTest(
  'draggable list is accessible',
  async ({ mount, makeAxeBuilder }) => {
    await mount(
      `
        <ix-list draggable aria-label="Projects">
          <ix-list-item label="Project Alpha" tooltip-text=""></ix-list-item>
          <ix-list-item label="Project Beta" tooltip-text=""></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest(
  'reorders items with the pointer and emits itemOrderChange',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const list = page.locator('ix-list');
    const items = list.locator('ix-list-item');
    const eventPromise = list.evaluate(
      (element) =>
        new Promise<{ oldIndex: number; newIndex: number; label?: string }>(
          (resolve) => {
            element.addEventListener('itemOrderChange', (event: Event) => {
              const detail = (
                event as CustomEvent<{
                  item: HTMLIxListItemElement;
                  oldIndex: number;
                  newIndex: number;
                }>
              ).detail;
              resolve({
                oldIndex: detail.oldIndex,
                newIndex: detail.newIndex,
                label: detail.item.label,
              });
            });
          }
        )
    );
    const gripperBounds = await items
      .first()
      .locator('.drag-gripper')
      .boundingBox();
    const targetBounds = await items.nth(2).boundingBox();

    assertNotNull(gripperBounds);
    assertNotNull(targetBounds);
    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();
    await page.mouse.move(
      targetBounds.x + targetBounds.width / 2,
      targetBounds.y + targetBounds.height
    );
    await page.mouse.up();

    await expect(items.nth(0)).toHaveAttribute('label', 'Project Beta');
    await expect(items.nth(2)).toHaveAttribute('label', 'Project Alpha');
    await expect(items.nth(2).locator('.drag-gripper')).not.toBeFocused();
    expect(await eventPromise).toEqual({
      oldIndex: 0,
      newIndex: 2,
      label: 'Project Alpha',
    });
  }
);

regressionTest(
  'shows a separator and keeps the item in place until pointer drop',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable drag-behavior="separator">
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const list = page.locator('ix-list');
    const listContainer = list.locator('.list');
    const items = list.locator('ix-list-item');
    const draggedItem = items.first();
    const gripperBounds = await draggedItem
      .locator('.drag-gripper')
      .boundingBox();
    const draggedItemBounds = await draggedItem.boundingBox();
    const nextItemBounds = await items.nth(1).boundingBox();
    const targetBounds = await items.nth(2).boundingBox();

    assertNotNull(gripperBounds);
    assertNotNull(draggedItemBounds);
    assertNotNull(nextItemBounds);
    assertNotNull(targetBounds);
    const initialScrollHeight = await listContainer.evaluate(
      (element) => element.scrollHeight
    );
    await list.evaluate(
      (element, maxHeight) => (element.style.maxHeight = `${maxHeight}px`),
      initialScrollHeight
    );
    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();

    const separator = list.locator('.ix-list-drag-placeholder');
    const initialSeparatorBounds = await separator.boundingBox();
    assertNotNull(initialSeparatorBounds);
    expect(initialSeparatorBounds.y).toBeCloseTo(
      (draggedItemBounds.y + draggedItemBounds.height + nextItemBounds.y) / 2,
      0
    );

    await page.mouse.move(
      targetBounds.x + targetBounds.width / 2,
      targetBounds.y + targetBounds.height
    );

    await expect(items.nth(0)).toHaveAttribute('label', 'Project Alpha');
    await expect(draggedItem).not.toHaveClass(/\bpointer-dragging\b/);
    await expect(separator).toHaveClass(/\bseparator\b/);
    await expect(separator).toHaveCSS('border-top-style', 'solid');
    expect(
      await listContainer.evaluate((element) => element.scrollHeight)
    ).toBe(initialScrollHeight);
    const currentDraggedItemBounds = await draggedItem.boundingBox();
    assertNotNull(currentDraggedItemBounds);
    expect(currentDraggedItemBounds.y).toBeCloseTo(draggedItemBounds.y, 0);

    await page.mouse.up();

    await expect(items.nth(0)).toHaveAttribute('label', 'Project Beta');
    await expect(items.nth(2)).toHaveAttribute('label', 'Project Alpha');
    await expect(separator).toHaveCount(0);
  }
);

regressionTest(
  'keeps the pointer preview at the item position when drag starts',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const item = page.locator('ix-list-item').nth(2);
    const gripper = item.locator('.drag-gripper');
    await expect(page.locator('ix-list')).toHaveAttribute('hydrated');
    await expect(item).toHaveAttribute('hydrated');
    const itemBounds = await item.boundingBox();
    const gripperBounds = await gripper.boundingBox();

    assertNotNull(itemBounds);
    assertNotNull(gripperBounds);
    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();

    const previewBounds = await item.boundingBox();
    assertNotNull(previewBounds);
    expect(previewBounds.y).toBeCloseTo(itemBounds.y, 0);
    await page.mouse.up();
  }
);

regressionTest(
  'keeps the pointer preview aligned inside a transformed ancestor',
  async ({ mount, page }) => {
    await mount(
      `
        <div style="transform: translate(40px, 20px) scale(0.8); transform-origin: top left; width: 125%">
          <ix-list draggable>
            <ix-list-item label="Project Alpha"></ix-list-item>
            <ix-list-item label="Project Beta"></ix-list-item>
          </ix-list>
        </div>
      `,
      { icons: { iconDragGripper } }
    );

    const item = page.locator('ix-list-item').first();
    const gripper = item.locator('.drag-gripper');
    await expect(page.locator('ix-list')).toHaveAttribute('hydrated');
    await expect(item).toHaveAttribute('hydrated');
    const itemBounds = await item.boundingBox();
    const gripperBounds = await gripper.boundingBox();
    assertNotNull(itemBounds);
    assertNotNull(gripperBounds);

    const pointerX = gripperBounds.x + gripperBounds.width / 2;
    const pointerY = gripperBounds.y + gripperBounds.height / 2;
    await page.mouse.move(pointerX, pointerY);
    await page.mouse.down();

    const initialPreviewBounds = await item.boundingBox();
    assertNotNull(initialPreviewBounds);
    expect(initialPreviewBounds.x).toBeCloseTo(itemBounds.x, 0);
    expect(initialPreviewBounds.y).toBeCloseTo(itemBounds.y, 0);

    await page.mouse.move(pointerX, pointerY + 30);
    const movedPreviewBounds = await item.boundingBox();
    assertNotNull(movedPreviewBounds);
    expect(movedPreviewBounds.x).toBeCloseTo(itemBounds.x, 0);
    expect(movedPreviewBounds.y).toBeCloseTo(itemBounds.y + 30, 0);
    await page.mouse.up();
  }
);

regressionTest(
  'keeps the pointer preview aligned inside a modal',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-modal>
          <ix-modal-content>
            <ix-list draggable>
              <ix-list-item label="Project Alpha"></ix-list-item>
              <ix-list-item label="Project Beta"></ix-list-item>
            </ix-list>
          </ix-modal-content>
        </ix-modal>
      `,
      { icons: { iconDragGripper } }
    );

    const modal = page.locator('ix-modal');
    await modal.evaluate((element) => element.showModal());

    const item = modal.locator('ix-list-item').first();
    const gripper = item.locator('.drag-gripper');
    await expect(item).toHaveAttribute('hydrated');
    const itemBounds = await item.boundingBox();
    const gripperBounds = await gripper.boundingBox();
    assertNotNull(itemBounds);
    assertNotNull(gripperBounds);

    const pointerX = gripperBounds.x + gripperBounds.width / 2;
    const pointerY = gripperBounds.y + gripperBounds.height / 2;
    await page.mouse.move(pointerX, pointerY);
    await page.mouse.down();

    const initialPreviewBounds = await item.boundingBox();
    assertNotNull(initialPreviewBounds);
    expect(initialPreviewBounds.x).toBeCloseTo(itemBounds.x, 0);
    expect(initialPreviewBounds.y).toBeCloseTo(itemBounds.y, 0);

    await page.mouse.move(pointerX, pointerY + 30);
    const movedPreviewBounds = await item.boundingBox();
    assertNotNull(movedPreviewBounds);
    expect(movedPreviewBounds.x).toBeCloseTo(itemBounds.x, 0);
    expect(movedPreviewBounds.y).toBeCloseTo(itemBounds.y + 30, 0);
    await page.mouse.up();
  }
);

regressionTest(
  'hides the keyboard focus indicator during pointer drag',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const primaryAction = page.locator('.primary-action').first();
    await primaryAction.focus();
    await primaryAction.press('ArrowRight');

    const gripper = page.locator(
      'ix-list-item[label="Project Alpha"] .drag-gripper'
    );
    await expect(gripper).toBeFocused();
    await expect
      .poll(() =>
        gripper.evaluate((element) => getComputedStyle(element).outlineStyle)
      )
      .not.toBe('none');

    const gripperBounds = await gripper.boundingBox();
    assertNotNull(gripperBounds);
    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();

    await expect
      .poll(() =>
        gripper.evaluate((element) => getComputedStyle(element).outlineStyle)
      )
      .toBe('none');
    await page.mouse.up();
  }
);

regressionTest(
  'reorders items with the keyboard and retains gripper focus',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const list = page.locator('ix-list');
    const items = list.locator('ix-list-item');
    const firstPrimaryAction = items.first().locator('.primary-action');
    await firstPrimaryAction.focus();
    await firstPrimaryAction.press('ArrowRight');

    const firstGripper = list.locator(
      'ix-list-item[label="Project Alpha"] .drag-gripper'
    );
    await expect(firstGripper).toBeFocused();
    await firstGripper.press('Space');
    await firstGripper.press('ArrowDown');
    await firstGripper.press('Enter');

    await expect(items.nth(0)).toHaveAttribute('label', 'Project Beta');
    await expect(items.nth(1)).toHaveAttribute('label', 'Project Alpha');
    await expect(firstGripper).toBeFocused();
  }
);

regressionTest(
  'uses custom text for reorder announcements',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list
          draggable
          i18n-list-item="Eintrag"
          i18n-reorder-lifted="{item} aufgenommen."
          i18n-reorder-position="{total} gesamt, {item} auf Position {position}."
          i18n-reorder-dropped="{item} auf Position {position} von {total} abgelegt."
          i18n-reorder-cancelled="Sortieren von {item} abgebrochen."
        >
          <ix-list-item></ix-list-item>
          <ix-list-item label="Projekt Beta"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const item = page.locator('ix-list-item:not([label])');
    const gripper = item.locator('.drag-gripper');
    const announcement = item.locator('.drag-announcement');

    await gripper.focus();
    await gripper.press('Space');
    await expect(announcement).toHaveText('Eintrag aufgenommen.');

    await gripper.press('ArrowDown');
    await expect(announcement).toHaveText('2 gesamt, Eintrag auf Position 2.');

    await gripper.press('Enter');
    await expect(announcement).toHaveText(
      'Eintrag auf Position 2 von 2 abgelegt.'
    );

    await gripper.press('Space');
    await gripper.press('Escape');
    await expect(announcement).toHaveText('Sortieren von Eintrag abgebrochen.');
  }
);

regressionTest(
  'restores keyboard order on Escape without emitting',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const list = page.locator('ix-list');
    const items = list.locator('ix-list-item');
    const eventCounter = await list.evaluateHandle((element) => {
      const counter = { count: 0 };
      element.addEventListener('itemOrderChange', () => counter.count++);
      return counter;
    });
    const gripper = list.locator(
      'ix-list-item[label="Project Beta"] .drag-gripper'
    );
    await gripper.focus();
    await gripper.press('Space');
    await gripper.press('ArrowUp');
    await gripper.press('Escape');

    await expect(items.nth(0)).toHaveAttribute('label', 'Project Alpha');
    await expect(items.nth(1)).toHaveAttribute('label', 'Project Beta');
    expect(await eventCounter.evaluate((counter) => counter.count)).toBe(0);
  }
);

regressionTest(
  'cancels keyboard reorder when Tab moves focus outside the list',
  async ({ mount, page }) => {
    await mount(
      `
        <div>
          <ix-list draggable>
            <ix-list-item label="Project Alpha"></ix-list-item>
            <ix-list-item label="Project Beta"></ix-list-item>
            <ix-list-item label="Project Gamma"></ix-list-item>
          </ix-list>
          <button id="after-list">After list</button>
        </div>
      `,
      { icons: { iconDragGripper } }
    );

    const list = page.locator('ix-list');
    const items = list.locator('ix-list-item');
    const gripper = items.nth(1).locator('.drag-gripper');
    await gripper.focus();
    await gripper.press('Space');
    await gripper.press('ArrowUp');
    await page.keyboard.press('Tab');

    await expect(page.locator('#after-list')).toBeFocused();
    await expect(items.nth(0)).toHaveAttribute('label', 'Project Alpha');
    await expect(items.nth(1)).toHaveAttribute('label', 'Project Beta');
    await expect(items.nth(1)).not.toHaveClass(/\bdragging\b/);
    await expect(gripper).toHaveAttribute('aria-pressed', 'false');

    await gripper.focus();
    await gripper.press('Space');
    await expect(gripper).toHaveAttribute('aria-pressed', 'true');
    await gripper.press('Escape');
  }
);

regressionTest('applies item gap and dividers', async ({ mount, page }) => {
  await mount(`
    <ix-list item-gap="md" variant="ghost" divider>
      <ix-list-item label="Project Alpha"></ix-list-item>
      <ix-list-item label="Project Beta" divider="false"></ix-list-item>
      <ix-list-item label="Project Gamma" variant="filled"></ix-list-item>
    </ix-list>
  `);

  const list = page.locator('ix-list');
  const items = list.locator('ix-list-item');
  await expect(list.locator('.list')).toHaveCSS('gap', '8px');
  await expect(items.nth(0)).toHaveAttribute('divider', '');
  await expect
    .poll(() =>
      items
        .nth(0)
        .locator('.item-surface')
        .evaluate((element) => getComputedStyle(element).borderBottomColor)
    )
    .not.toBe('rgba(0, 0, 0, 0)');
  await expect(items.nth(1)).not.toHaveAttribute('divider', '');
  await expect(items.nth(1).locator('.item-surface')).toHaveCSS(
    'border-bottom-color',
    'rgba(0, 0, 0, 0)'
  );
  await expect(items.nth(2)).toHaveAttribute('divider', '');
  await expect(items.nth(2).locator('.item-surface')).toHaveCSS(
    'border-bottom-color',
    'rgba(0, 0, 0, 0)'
  );
});
-regressionTest(
  'renders standalone separators and applies list gap around them',
  async ({ mount, page }) => {
    await mount(`
      <ix-list item-gap="md" aria-label="Projects">
        <ix-list-item label="Project Alpha"></ix-list-item>
        <ix-list-item-separator></ix-list-item-separator>
        <ix-list-item label="Project Beta"></ix-list-item>
      </ix-list>
    `);

    const list = page.locator('ix-list');
    const separator = list.locator('ix-list-item-separator');

    await expect(list.locator('.list')).toHaveCSS('gap', '8px');
    await expect(separator).toBeVisible();
    await expect(separator).toHaveCSS('border-bottom-width', '1px');
    await expect(separator).toHaveCSS('border-bottom-style', 'solid');
  }
);

regressionTest(
  'applies item defaults and preserves item overrides',
  async ({ mount, page }) => {
    await mount(`
    <ix-list
      variant="ghost"
      active
      disabled
      checkbox
      action-on-hover
      action-slot-alignment="start"
    >
      <ix-list-item label="Inherited"></ix-list-item>
      <ix-list-item
        label="Overridden"
        variant="outline"
        action-slot-alignment="center"
      ></ix-list-item>
      <ix-list-item
        label="Boolean overrides"
        disabled="false"
        checkbox="false"
        active="false"
        action-on-hover="false"
      ></ix-list-item>
    </ix-list>
  `);

    const list = page.locator('ix-list');
    const items = list.locator('ix-list-item');
    const inheritedItem = items.nth(0);
    const overriddenItem = items.nth(1);
    const booleanOverrides = items.nth(2);

    await expect(inheritedItem).toHaveAttribute('variant', 'ghost');
    await expect(inheritedItem).toHaveAttribute('active', '');
    await expect(inheritedItem).toHaveAttribute('disabled', '');
    await expect(inheritedItem).toHaveAttribute('checkbox', '');
    await expect(inheritedItem).toHaveAttribute('action-on-hover', '');
    await expect(inheritedItem).toHaveAttribute(
      'action-slot-alignment',
      'start'
    );
    await expect(overriddenItem).toHaveAttribute('variant', 'outline');
    await expect(overriddenItem).toHaveAttribute(
      'action-slot-alignment',
      'center'
    );
    await expect(booleanOverrides).not.toHaveAttribute('disabled', '');
    await expect(booleanOverrides).not.toHaveAttribute('checkbox', '');
    await expect(booleanOverrides).not.toHaveAttribute('active', '');
    await expect(booleanOverrides).not.toHaveAttribute('action-on-hover', '');

    await overriddenItem.evaluate((item) => {
      item.active = false;
      item.disabled = false;
      item.checkbox = false;
      item.actionOnHover = false;
    });
    await list.evaluate((element) => {
      element.active = false;
      element.disabled = false;
      element.checkbox = false;
      element.actionOnHover = false;
      element.actionSlotAlignment = 'center';
    });
    await list.evaluate((element) => {
      element.active = true;
      element.disabled = true;
      element.checkbox = true;
      element.actionOnHover = true;
      element.actionSlotAlignment = 'start';
    });

    await expect(inheritedItem).toHaveAttribute('active', '');
    await expect(overriddenItem).not.toHaveAttribute('active', '');
    await expect(overriddenItem).not.toHaveAttribute('disabled', '');
    await expect(overriddenItem).not.toHaveAttribute('checkbox', '');
    await expect(overriddenItem).not.toHaveAttribute('action-on-hover', '');
    await expect(inheritedItem).toHaveAttribute(
      'action-slot-alignment',
      'start'
    );
    await expect(overriddenItem).toHaveAttribute(
      'action-slot-alignment',
      'center'
    );
  }
);

regressionTest(
  'applies item defaults to dynamic children and updates inherited values',
  async ({ mount, page }) => {
    await mount(`
    <ix-list variant="ghost">
      <ix-list-item label="Existing"></ix-list-item>
    </ix-list>
  `);

    const list = page.locator('ix-list');
    await list.evaluate((element) => {
      element.variant = 'outline';
      const item = document.createElement('ix-list-item');
      item.label = 'Dynamic';
      element.appendChild(item);
    });

    await expect(list.locator('ix-list-item').nth(0)).toHaveAttribute(
      'variant',
      'outline'
    );
    await expect(list.locator('ix-list-item').nth(1)).toHaveAttribute(
      'variant',
      'outline'
    );
  }
);

regressionTest(
  'moves focus and skips disabled items',
  async ({ mount, page }) => {
    await mount(`
    <ix-list>
      <ix-list-item label="Project Alpha"></ix-list-item>
      <ix-list-item label="Project Beta" disabled></ix-list-item>
      <ix-list-item label="Project Gamma"></ix-list-item>
    </ix-list>
  `);

    const items = page.locator('ix-list-item');
    await expect(page.locator('ix-list')).toHaveAttribute('hydrated');
    await expect(items.nth(0)).toHaveAttribute('hydrated');
    await expect(items.nth(2)).toHaveAttribute('hydrated');
    await items.nth(0).locator('.primary-action').focus();
    await items.nth(0).locator('.primary-action').press('ArrowDown');
    await expect(items.nth(2).locator('.primary-action')).toBeFocused();

    await items.nth(2).locator('.primary-action').press('Home');
    await expect(items.nth(0).locator('.primary-action')).toBeFocused();

    await items.nth(0).locator('.primary-action').press('End');
    await expect(items.nth(2).locator('.primary-action')).toBeFocused();
  }
);

regressionTest(
  'cycles action slot controls and falls back to them from the item surface',
  async ({ mount, page }) => {
    await mount(`
    <div>
      <ix-list>
        <ix-list-item label="Project Alpha" action-on-hover>
          <div slot="action">
            <button>First action</button>
            <button>Second action</button>
          </div>
        </ix-list-item>
        <ix-list-item label="Project Beta">
          <button slot="action">Inactive action</button>
        </ix-list-item>
      </ix-list>
      <button id="after-list">After list</button>
    </div>
  `);

    const firstItem = page.locator('ix-list-item').first();
    const primaryAction = firstItem.locator('.primary-action');
    const firstAction = firstItem.locator('[slot="action"] button').nth(0);
    const secondAction = firstItem.locator('[slot="action"] button').nth(1);

    await expect(page.locator('ix-list')).toHaveAttribute('hydrated');
    await expect(firstItem).toHaveAttribute('hydrated');
    await primaryAction.focus();
    await primaryAction.press('ArrowRight');
    await expect(firstAction).toBeFocused();

    await firstAction.press('ArrowRight');
    await expect(secondAction).toBeFocused();

    await secondAction.press('ArrowLeft');
    await expect(firstAction).toBeFocused();

    await firstAction.press('ArrowLeft');
    await expect(secondAction).toBeFocused();

    await secondAction.press('Tab');
    await expect(page.locator('#after-list')).toBeFocused();
  }
);

regressionTest(
  'falls back to the selection checkbox from the item surface',
  async ({ mount, page }) => {
    await mount(`
    <ix-list>
      <ix-list-item label="Project Alpha" checkbox></ix-list-item>
    </ix-list>
  `);

    const item = page.locator('ix-list-item');
    const primaryAction = item.locator('.primary-action');
    const checkboxButton = item.locator('ix-checkbox input');

    await expect(item).toHaveAttribute('hydrated');
    await primaryAction.focus();
    await primaryAction.press('ArrowRight');

    await expect(checkboxButton).toBeFocused();
  }
);

regressionTest(
  'resets a removed action group tab stop',
  async ({ mount, page }) => {
    await mount(`
      <ix-list>
        <ix-list-item label="Project Alpha">
          <button slot="action">First action</button>
          <button slot="action">Second action</button>
        </ix-list-item>
      </ix-list>
    `);

    const item = page.locator('ix-list-item');
    const primaryAction = item.locator('.primary-action');
    const firstAction = item.locator('[slot="action"]').first();
    const secondAction = item.locator('[slot="action"]').last();

    await primaryAction.press('ArrowRight');
    await firstAction.press('ArrowRight');
    await expect(secondAction).toBeFocused();

    await secondAction.evaluate((element) => element.remove());

    await expect(firstAction).toHaveAttribute('tabindex', '0');
  }
);

regressionTest(
  'updates focus order when items change dynamically',
  async ({ mount, page }) => {
    await mount(`
    <ix-list>
      <ix-list-item label="Project Alpha"></ix-list-item>
      <ix-list-item label="Project Beta"></ix-list-item>
    </ix-list>
  `);

    const items = page.locator('ix-list-item');
    await items.nth(0).focus();
    await items.nth(0).evaluate((item) => (item.disabled = true));

    await expect(items.nth(0)).toHaveAttribute('tabindex', '-1');
    await expect(items.nth(1)).toHaveAttribute('tabindex', '0');
  }
);

regressionTest(
  'ignores pointercancel from unrelated pointer or during keyboard reorder',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-list draggable>
          <ix-list-item label="Project Alpha"></ix-list-item>
          <ix-list-item label="Project Beta"></ix-list-item>
          <ix-list-item label="Project Gamma"></ix-list-item>
        </ix-list>
      `,
      { icons: { iconDragGripper } }
    );

    const list = page.locator('ix-list');
    const items = list.locator('ix-list-item');
    const firstPrimaryAction = items.first().locator('.primary-action');
    await firstPrimaryAction.focus();
    await firstPrimaryAction.press('ArrowRight');

    const firstGripper = list.locator(
      'ix-list-item[label="Project Alpha"] .drag-gripper'
    );
    await expect(firstGripper).toBeFocused();
    await firstGripper.press('Space');
    await firstGripper.press('ArrowDown');

    await list.dispatchEvent('pointercancel', { pointerId: 999 });

    await expect(
      list.locator('ix-list-item[label="Project Alpha"]')
    ).toHaveClass(/\bdragging\b/);

    await firstGripper.press('Enter');

    await expect(items.nth(0)).toHaveAttribute('label', 'Project Beta');
    await expect(items.nth(1)).toHaveAttribute('label', 'Project Alpha');
  }
);

const transferListsMarkup = (
  sourceGroup = 'projects',
  targetGroup = 'projects'
) => `
  <div style="display: flex; gap: 2rem;">
    <ix-list id="source" draggable drag-group="${sourceGroup}" aria-label="Source" style="flex: 1;">
      <ix-list-item label="Project Alpha"></ix-list-item>
      <ix-list-item label="Project Beta"></ix-list-item>
    </ix-list>
    <ix-list id="target" draggable drag-group="${targetGroup}" variant="outline" aria-label="Target" style="flex: 1;">
      <ix-list-item label="Project Gamma"></ix-list-item>
      <ix-list-item label="Project Delta"></ix-list-item>
    </ix-list>
  </div>
`;

type TransferDetail = {
  label?: string;
  fromList: string;
  toList: string;
  oldIndex: number;
  newIndex: number;
};

regressionTest(
  'transfers items between lists of the same drag group with the pointer',
  async ({ mount, page }) => {
    await mount(transferListsMarkup(), { icons: { iconDragGripper } });

    const source = page.locator('#source');
    const target = page.locator('#target');
    const eventPromise = source.evaluate(
      (element) =>
        new Promise<TransferDetail>((resolve) => {
          element.addEventListener('itemTransfer', (event: Event) => {
            const detail = (event as CustomEvent).detail;
            resolve({
              label: detail.item.label,
              fromList: detail.fromList.id,
              toList: detail.toList.id,
              oldIndex: detail.oldIndex,
              newIndex: detail.newIndex,
            });
          });
        })
    );

    const gripperBounds = await source
      .locator('ix-list-item')
      .first()
      .locator('.drag-gripper')
      .boundingBox();
    const targetBounds = await target
      .locator('ix-list-item')
      .nth(1)
      .boundingBox();
    assertNotNull(gripperBounds);
    assertNotNull(targetBounds);

    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();
    await page.mouse.move(
      targetBounds.x + targetBounds.width / 2,
      targetBounds.y + targetBounds.height / 4,
      { steps: 5 }
    );
    await expect(target.locator('.ix-list-drag-placeholder')).toHaveCount(1);
    await page.mouse.up();

    await expect(source.locator('ix-list-item')).toHaveCount(1);
    await expect(target.locator('ix-list-item')).toHaveCount(3);
    await expect(target.locator('ix-list-item').nth(1)).toHaveAttribute(
      'label',
      'Project Alpha'
    );
    await expect(target.locator('ix-list-item').nth(1)).toHaveAttribute(
      'variant',
      'outline'
    );
    expect(await eventPromise).toEqual({
      label: 'Project Alpha',
      fromList: 'source',
      toList: 'target',
      oldIndex: 0,
      newIndex: 1,
    });
  }
);

regressionTest(
  'restores the item when itemTransfer is prevented',
  async ({ mount, page }) => {
    await mount(transferListsMarkup(), { icons: { iconDragGripper } });

    const source = page.locator('#source');
    const target = page.locator('#target');
    await source.evaluate((element) => {
      element.addEventListener('itemTransfer', (event) =>
        event.preventDefault()
      );
    });

    const gripperBounds = await source
      .locator('ix-list-item')
      .first()
      .locator('.drag-gripper')
      .boundingBox();
    const targetBounds = await target
      .locator('ix-list-item')
      .first()
      .boundingBox();
    assertNotNull(gripperBounds);
    assertNotNull(targetBounds);

    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();
    await page.mouse.move(
      targetBounds.x + targetBounds.width / 2,
      targetBounds.y + targetBounds.height / 4,
      { steps: 5 }
    );
    await page.mouse.up();

    await expect(source.locator('ix-list-item')).toHaveCount(2);
    await expect(source.locator('ix-list-item').first()).toHaveAttribute(
      'label',
      'Project Alpha'
    );
    await expect(target.locator('ix-list-item')).toHaveCount(2);
    await expect(page.locator('.ix-list-drag-placeholder')).toHaveCount(0);
  }
);

regressionTest(
  'does not transfer items to lists of another drag group',
  async ({ mount, page }) => {
    await mount(transferListsMarkup('projects', 'archive'), {
      icons: { iconDragGripper },
    });

    const source = page.locator('#source');
    const target = page.locator('#target');
    const gripperBounds = await source
      .locator('ix-list-item')
      .first()
      .locator('.drag-gripper')
      .boundingBox();
    const targetBounds = await target
      .locator('ix-list-item')
      .first()
      .boundingBox();
    assertNotNull(gripperBounds);
    assertNotNull(targetBounds);

    await page.mouse.move(
      gripperBounds.x + gripperBounds.width / 2,
      gripperBounds.y + gripperBounds.height / 2
    );
    await page.mouse.down();
    await page.mouse.move(
      targetBounds.x + targetBounds.width / 2,
      targetBounds.y + targetBounds.height / 4,
      { steps: 5 }
    );
    await expect(target.locator('.ix-list-drag-placeholder')).toHaveCount(0);
    await page.mouse.up();

    await expect(source.locator('ix-list-item')).toHaveCount(2);
    await expect(target.locator('ix-list-item')).toHaveCount(2);
  }
);

regressionTest(
  'transfers items between lists with the keyboard',
  async ({ mount, page }) => {
    await mount(transferListsMarkup(), { icons: { iconDragGripper } });

    const source = page.locator('#source');
    const target = page.locator('#target');
    const eventPromise = source.evaluate(
      (element) =>
        new Promise<TransferDetail>((resolve) => {
          element.addEventListener('itemTransfer', (event: Event) => {
            const detail = (event as CustomEvent).detail;
            resolve({
              label: detail.item.label,
              fromList: detail.fromList.id,
              toList: detail.toList.id,
              oldIndex: detail.oldIndex,
              newIndex: detail.newIndex,
            });
          });
        })
    );
    const alpha = page.locator('ix-list-item[label="Project Alpha"]');
    const gripper = alpha.locator('.drag-gripper');

    await gripper.focus();
    await page.keyboard.press('Enter');
    await expect(alpha).toHaveClass(/\bdragging\b/);

    await page.keyboard.press('ArrowRight');
    await expect(target.locator('ix-list-item').first()).toHaveAttribute(
      'label',
      'Project Alpha'
    );
    await expect(gripper).toBeFocused();
    await expect(alpha).toHaveClass(/\bdragging\b/);

    await page.keyboard.press('ArrowDown');
    await expect(target.locator('ix-list-item').nth(1)).toHaveAttribute(
      'label',
      'Project Alpha'
    );

    await page.keyboard.press('Enter');
    await expect(alpha).not.toHaveClass(/\bdragging\b/);
    await expect(gripper).toBeFocused();
    await expect(source.locator('ix-list-item')).toHaveCount(1);
    expect(await eventPromise).toEqual({
      label: 'Project Alpha',
      fromList: 'source',
      toList: 'target',
      oldIndex: 0,
      newIndex: 1,
    });
  }
);

regressionTest(
  'restores the item to its original list when a keyboard transfer is cancelled',
  async ({ mount, page }) => {
    await mount(transferListsMarkup(), { icons: { iconDragGripper } });

    const source = page.locator('#source');
    const target = page.locator('#target');
    const alpha = page.locator('ix-list-item[label="Project Alpha"]');

    await alpha.locator('.drag-gripper').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await expect(target.locator('ix-list-item')).toHaveCount(3);

    await page.keyboard.press('Escape');

    await expect(alpha).not.toHaveClass(/\bdragging\b/);
    await expect(source.locator('ix-list-item').first()).toHaveAttribute(
      'label',
      'Project Alpha'
    );
    await expect(target.locator('ix-list-item')).toHaveCount(2);
    await expect(alpha).not.toHaveAttribute('variant', 'outline');
  }
);
