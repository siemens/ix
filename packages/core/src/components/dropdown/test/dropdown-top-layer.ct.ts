/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { regressionTest } from '@utils/test';

regressionTest(
  'accessibility',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown
        id="dropdown"
        trigger="trigger"
        enable-top-layer="true"
        host-role="menu"
        aria-label="Menu"
      >
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
      </ix-dropdown>
    `);

    await page.getByRole('button', { name: 'Open' }).click();
    await expect(page.locator('#dropdown')).toHaveAttribute('hydrated');
    await expect(page.locator('#dropdown')).toHaveClass(/\bshow\b/);

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  }
);

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-button id="trigger">Open</ix-button>
    <ix-dropdown id="dropdown" trigger="trigger" enable-top-layer="true">
      <ix-dropdown-item label="Item 1"></ix-dropdown-item>
    </ix-dropdown>
  `);

  await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
  await expect(page.locator('#dropdown')).toHaveAttribute('hydrated');
  await expect(page.locator('#dropdown dialog')).toBeAttached();
});

regressionTest.describe('enableTopLayer feature', () => {
  regressionTest.describe('Popover API mode (enableTopLayer=true)', () => {
    regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
      await mount(`
          <ix-button id="trigger">Open</ix-button>
          <ix-dropdown trigger="trigger" enable-top-layer="true" header="Menu">
            <div role="menu" aria-label="Menu">
              <ix-dropdown-item label="Item 1"></ix-dropdown-item>
              <ix-dropdown-item label="Item 2"></ix-dropdown-item>
            </div>
          </ix-dropdown>
        `);

      await page.getByRole('button', { name: 'Open' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();

      const results = await makeAxeBuilder().analyze();
      expect(results.violations).toEqual([]);
    });

    regressionTest('renders', async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown trigger="trigger" enable-top-layer="true" header="Menu">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const trigger = page.locator('ix-button#trigger');
      const dropdown = page.locator('ix-dropdown');
      await expect(trigger).toHaveAttribute('hydrated', '');
      await expect(dropdown).toHaveAttribute('hydrated', '');
      await expect(page.getByRole('button', { name: 'Open' })).toBeVisible();

      await page.getByRole('button', { name: 'Open' }).click();
      await expect(dropdown.getByRole('dialog')).toBeVisible();
    });

    regressionTest(
      'renders with dialog popover structure',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown id="dropdown" trigger="trigger" enable-top-layer="true" aria-label="Menu">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
      `);
        const trigger = page.getByRole('button', { name: 'Open' });
        await trigger.click();

        const dropdown = page.locator('ix-dropdown#dropdown');
        const dialog = dropdown.getByRole('dialog');

        await expect(dialog).toBeAttached();
      }
    );

    regressionTest(
      'shows and hides using Popover API',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown id="dropdown" trigger="trigger" enable-top-layer="true">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
      `);

        const trigger = page.getByRole('button', { name: 'Open' });

        const dropdown = page.locator('ix-dropdown#dropdown');
        const dialog = dropdown.getByRole('dialog');

        await expect(dialog).not.toBeVisible();

        await trigger.click();
        await expect(dialog).toBeVisible();

        await page.mouse.click(400, 200);
        await expect(dialog).not.toBeVisible();
      }
    );

    regressionTest('Escape key closes dropdown', async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown id="dropdown" trigger="trigger" enable-top-layer="true" header="Menu">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const trigger = page.getByRole('button', { name: 'Open' });

      const dropdown = page.locator('ix-dropdown#dropdown');
      const dialog = dropdown.getByRole('dialog');

      await trigger.click();
      await expect(dialog).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
    });

    regressionTest(
      'respects suppressOverflowBehavior=true',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown
          id="dropdown"
          trigger="trigger"
          enable-top-layer="true"
          suppress-overflow-behavior="true"
          header="Menu"
        >
          ${Array.from(
            { length: 20 },
            (_, i) => `<ix-dropdown-item label="Item ${i}"></ix-dropdown-item>`
          ).join('')}
        </ix-dropdown>
      `);

        const trigger = page.getByRole('button', { name: 'Open' });
        await trigger.click();

        const dialog = page.getByRole('dialog');
        await expect(dialog).not.toHaveClass(/overflow/);
      }
    );

    regressionTest(
      'respects suppressOverflowBehavior=false',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown
          id="dropdown"
          trigger="trigger"
          enable-top-layer="true"
          suppress-overflow-behavior="false"
          header="Menu"
        >
          ${Array.from(
            { length: 20 },
            (_, i) => `<ix-dropdown-item label="Item ${i}"></ix-dropdown-item>`
          ).join('')}
        </ix-dropdown>
      `);

        const trigger = page.getByRole('button', { name: 'Open' });
        await trigger.click();

        const dialog = page.getByRole('dialog');
        await expect(dialog).toHaveClass(/overflow/);
      }
    );

    regressionTest(
      'closes on item click with closeBehavior=both',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown
          id="dropdown"
          trigger="trigger"
          enable-top-layer="true"
          close-behavior="both"
          header="Menu"
        >
          <ix-dropdown-item id="item-1" label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
      `);

        const trigger = page.getByRole('button', { name: 'Open' });
        await trigger.click();

        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        const item = page.locator('ix-dropdown-item').first();
        await item.click();

        await expect(dialog).not.toBeVisible();
      }
    );

    regressionTest(
      'positions correctly with anchor element',
      async ({ mount, page }) => {
        await mount(`
        <div style="margin-top: 100px; margin-left: 100px;">
          <ix-button id="trigger">Open</ix-button>
        </div>
        <ix-dropdown
          id="dropdown"
          trigger="trigger"
          enable-top-layer="true"
          header="Menu"
        >
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
      `);

        const trigger = page.getByRole('button', { name: 'Open' });
        await trigger.click();

        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        await page.waitForTimeout(100);

        await expect(async () => {
          const triggerBox = await trigger.boundingBox();
          const dialogBox = await dialog.boundingBox();

          if (!triggerBox || !dialogBox) {
            throw new Error('Expected trigger and dialog bounding boxes');
          }

          expect(dialogBox.y).toBeGreaterThanOrEqual(triggerBox.y);
        }).toPass({ timeout: 2000 });
      }
    );

    regressionTest(
      'does not change trigger layout position in a flex row',
      async ({ mount, page }) => {
        await mount(`
        <div style="display: flex; justify-content: space-between; width: 600px;">
          <span>Label</span>
          <ix-button id="trigger">Ask</ix-button>
          <ix-dropdown
            id="dropdown"
            trigger="trigger"
            enable-top-layer="true"
            aria-label="Menu"
            style="min-width: 15rem"
          >
            <ix-dropdown-item label="Item 1"></ix-dropdown-item>
            <ix-dropdown-item label="Item 2"></ix-dropdown-item>
          </ix-dropdown>
        </div>
      `);

        const trigger = page.locator('#trigger');
        const dropdown = page.locator('#dropdown');
        const label = page.getByText('Label');
        await expect(trigger).toHaveAttribute('hydrated');
        await expect(dropdown).toHaveAttribute('hydrated');

        const triggerBefore = await trigger.boundingBox();
        const labelBefore = await label.boundingBox();

        await trigger.click();

        const dialog = dropdown.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await expect(dropdown).toHaveAttribute('aria-modal', 'true');
        await expect(dropdown).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await expect(dropdown).toHaveCSS('border-radius', '0px');
        await expect(dropdown).toHaveCSS('box-shadow', 'none');
        await expect(dropdown).toHaveCSS('padding-top', '0px');
        expect((await dropdown.boundingBox())?.height).toBe(0);

        const triggerAfterOpen = await trigger.boundingBox();
        const labelAfterOpen = await label.boundingBox();
        expect(triggerBefore).not.toBeNull();
        expect(labelBefore).not.toBeNull();
        expect(triggerAfterOpen?.x).toBe(triggerBefore?.x);
        expect(triggerAfterOpen?.y).toBe(triggerBefore?.y);
        expect(labelAfterOpen?.x).toBe(labelBefore?.x);
        expect(labelAfterOpen?.y).toBe(labelBefore?.y);

        await page.mouse.click(400, 200);
        await expect(dialog).not.toBeVisible();
        const triggerAfterClose = await trigger.boundingBox();
        const labelAfterClose = await label.boundingBox();
        expect(triggerAfterClose?.x).toBe(triggerBefore?.x);
        expect(triggerAfterClose?.y).toBe(triggerBefore?.y);
        expect(labelAfterClose?.x).toBe(labelBefore?.x);
        expect(labelAfterClose?.y).toBe(labelBefore?.y);
      }
    );

    regressionTest(
      'supports changing enableTopLayer while the dropdown is open',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown id="dropdown" trigger="trigger">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-dropdown>
      `);

        const trigger = page.getByRole('button', { name: 'Open' });
        const dropdown = page.locator('#dropdown');

        await trigger.click();
        await expect(dropdown).toHaveClass(/\bshow\b/);

        await dropdown.evaluate((element) => {
          (element as HTMLIxDropdownElement).enableTopLayer = true;
        });

        const dialog = dropdown.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await expect(dropdown).toHaveClass(/\btop-layer\b/);

        await dropdown.evaluate((element) => {
          (element as HTMLIxDropdownElement).enableTopLayer = false;
        });

        await expect(dialog).toHaveCount(0);
        await expect(dropdown).not.toHaveClass(/\btop-layer\b/);
        await expect(dropdown.locator('ix-dropdown-item')).toBeVisible();
      }
    );

    regressionTest(
      'escapes CSS stacking context - dropdown is fully visible and not hidden (enableTopLayer=true)',
      async ({ mount, page }) => {
        await mount(`
        <style>
          .container {
            position: relative;
            width: 300px;
            border: 2px solid blue;
          }
          .row {
            height: 40px;
            border: 1px solid #ccc;
            display: flex;
            align-items: center;
            padding: 0 10px;
            position: relative;
            overflow: hidden;
            background: white;
          }
          .row-with-dropdown {
            z-index: 100;
          }
          .row-overlay {
            z-index: 200;
            background: #f0f0f0;
            position: relative;
          }
        </style>

        <div class="container">
          <div class="row row-with-dropdown">
            <ix-button id="trigger" size="small">Actions</ix-button>
            <ix-dropdown
              id="dropdown"
              trigger="trigger"
              enable-top-layer="true"
              header="Actions"
            >
              <ix-dropdown-item label="Edit"></ix-dropdown-item>
              <ix-dropdown-item label="Delete"></ix-dropdown-item>
              <ix-dropdown-item label="Share"></ix-dropdown-item>
              <ix-dropdown-item label="Export"></ix-dropdown-item>
            </ix-dropdown>
          </div>
          <div id="overlay-row" class="row row-overlay">Row 2 (Higher z-index)</div>
          <div class="row">Row 3</div>
          <div class="row">Row 4</div>
        </div>
      `);

        const trigger = page.getByRole('button', { name: 'Actions' });
        await trigger.click();

        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        await page.waitForTimeout(100);

        await expect(async () => {
          const dialogBox = await dialog.boundingBox();
          const overlayBox = await page.locator('#overlay-row').boundingBox();

          if (!dialogBox || !overlayBox) {
            throw new Error('Expected dialog and overlay bounding boxes');
          }

          const dialogBottom = dialogBox.y + dialogBox.height;
          const overlayTop = overlayBox.y;

          expect(dialogBottom).toBeGreaterThan(overlayTop);
        }).toPass({ timeout: 2000 });

        // Verify dropdown items are clickable even over higher z-index elements
        const firstItem = page.locator('ix-dropdown-item').first();
        await expect(firstItem).toBeVisible();
        await firstItem.click();
      }
    );
  });

  regressionTest.describe('Nested dropdowns with mixed enableTopLayer', () => {
    regressionTest(
      'parent with enableTopLayer=false, child with enableTopLayer=true',
      async ({ mount, page }) => {
        await mount(`
        <ix-button id="trigger-1">Trigger 1</ix-button>
        <ix-dropdown id="dropdown-1" trigger="trigger-1" enable-top-layer="false">
          <ix-dropdown-item id="trigger-2">Item 1</ix-dropdown-item>
        </ix-dropdown>

        <ix-dropdown id="dropdown-2" trigger="trigger-2" enable-top-layer="true" header="Submenu">
          <ix-dropdown-item>Item 1.1</ix-dropdown-item>
          <ix-dropdown-item>Item 1.2</ix-dropdown-item>
        </ix-dropdown>
      `);

        const trigger1 = page.getByRole('button', { name: 'Trigger 1' });
        await trigger1.click();

        const dropdown1 = page.locator('.dropdown-menu.show').first();
        await expect(dropdown1).toBeVisible();

        const trigger2 = page.locator('#trigger-2');
        await trigger2.click();

        const dropdown2Dialog = page.getByRole('dialog');
        await expect(dropdown2Dialog).toBeVisible();
      }
    );
  });
});
