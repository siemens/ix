/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { ElementHandle, Locator, Page } from '@playwright/test';
import {
  iconCogwheel,
  iconHeart,
  iconPin,
  iconPrint,
  iconStar,
} from '@siemens/ix-icons/icons';
import { regressionTest, viewPorts, expect } from '@utils/test';

const html = String.raw;

regressionTest('renders', async ({ mount, page }) => {
  await mount(
    `
  <ix-split-button label="Test 1">
    <ix-dropdown-item>Test 1</ix-dropdown-item>
  </ix-split-button>

  <ix-split-button label="Test 2">
    <ix-dropdown-item>Test 1</ix-dropdown-item>
  </ix-split-button>

  <ix-group header="Title" sub-header="Subtitle">
    <ix-dropdown slot="dropdown">
      <ix-dropdown-item label="Item 1" icon="pin" />
      <ix-dropdown-item label="Item 2" icon="star" />
      <ix-dropdown-item label="Item 3" icon="heart" />
      <ix-dropdown-item label="Item 4" icon="cogwheel" />
    </ix-dropdown>
  </ix-group>

  <ix-group header="Title" sub-header="Subtitle">
    <ix-dropdown slot="dropdown">
      <ix-dropdown-item label="Item 1" icon="pin" />
      <ix-dropdown-item label="Item 2" icon="star" />
      <ix-dropdown-item label="Item 3" icon="heart" />
      <ix-dropdown-item label="Item 4" icon="cogwheel" />
    </ix-dropdown>
  </ix-group>
  `,
    {
      icons: { iconPin, iconStar, iconHeart, iconCogwheel },
    }
  );

  const sb1 = page.locator('ix-split-button').nth(0);
  const sb2 = page.locator('ix-split-button').nth(1);

  const g1 = page.locator('ix-group').nth(0);
  const g2 = page.locator('ix-group').nth(1);

  const sb1Dropdown = sb1.locator('ix-dropdown');
  const sb2Dropdown = sb2.locator('ix-dropdown');
  const g1Dropdown = g1.locator('ix-dropdown');
  const g2Dropdown = g2.locator('ix-dropdown');

  await sb1.locator('ix-dropdown-button').click();

  await expectToBeVisible(
    [sb1Dropdown, sb2Dropdown, g1Dropdown, g2Dropdown],
    0
  );

  await sb2.locator('ix-dropdown-button').click();

  await expectToBeVisible(
    [sb1Dropdown, sb2Dropdown, g1Dropdown, g2Dropdown],
    1
  );

  await g2.locator('ix-icon-button').click();

  await expectToBeVisible(
    [sb1Dropdown, sb2Dropdown, g1Dropdown, g2Dropdown],
    3
  );
});

function expectToBeVisible(elements: Locator[], index: number) {
  return Promise.all(
    elements.map(async (element, i) => {
      let ef = expect(element);
      if (i !== index) {
        ef = ef.not;
      }
      await ef.toBeVisible();
    })
  );
}

regressionTest('trigger toggles', async ({ mount, page }) => {
  await mount(`<ix-button id="trigger">Open</ix-button>
    <ix-dropdown trigger="trigger" trigger-toggles="true">
      <ix-dropdown-item label="Item 1"></ix-dropdown-item>
      <ix-dropdown-item label="Item 2"></ix-dropdown-item>
    </ix-dropdown>
  `);

  await page.locator('ix-button').click();
  const dropdown = page.locator('.dropdown-menu');
  await expect(dropdown).toHaveClass(/show/);
  await expect(dropdown).toBeVisible();

  await page.locator('ix-button').click();
  const after = page.locator('.dropdown-menu');
  await expect(after).not.toHaveClass(/show/);
  await expect(dropdown).not.toBeVisible();
});

regressionTest(
  'activation key does not close mouse-opened dropdown without active item',
  async ({ mount, page }) => {
    await mount(`<ix-button id="trigger">Open</ix-button>
      <ix-dropdown trigger="trigger" trigger-toggles="true">
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
      </ix-dropdown>
    `);

    const trigger = page.locator('#trigger');
    const dropdown = page.locator('.dropdown-menu');

    await trigger.click();
    await expect(dropdown).toBeVisible();

    await trigger.press(' ');

    await expect(dropdown).toBeVisible();
  }
);

regressionTest.describe('Close behavior', () => {
  function mountDropdown(
    mount: (selector: string) => Promise<ElementHandle<HTMLElement>>,
    config: {
      closeBehavior: string | boolean;
    }
  ) {
    const closeBehavior = config.closeBehavior
      ? `close-behavior="${config.closeBehavior}"`
      : '';

    return mount(`
      <ix-button id="level-1">Trigger</ix-button>
      <ix-dropdown id="dropdown-level-1" trigger="level-1" ${closeBehavior}>
        <ix-dropdown-item>Item 1</ix-dropdown-item>
        <ix-dropdown-item>Item 2</ix-dropdown-item>
        <ix-dropdown-item>Item 3</ix-dropdown-item>
      </ix-dropdown>
  `);
  }

  let triggerButton: Locator;
  let dropdownLevel1: Locator;

  let dropdownLevel1_Item1: Locator;

  function setupTest(page: Page) {
    triggerButton = page.locator('#level-1');
    dropdownLevel1 = page.locator('#dropdown-level-1');

    dropdownLevel1_Item1 = dropdownLevel1
      .locator('ix-dropdown-item')
      .getByText('Item 1');
  }

  regressionTest(' = both', async ({ mount, page }) => {
    await mountDropdown(mount, {
      closeBehavior: 'both',
    });

    setupTest(page);

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await page.mouse.click(400, 200);
    await expect(dropdownLevel1).not.toBeVisible();

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await dropdownLevel1_Item1.click();
    await expect(dropdownLevel1).not.toBeVisible();
  });

  regressionTest(' = inside', async ({ mount, page }) => {
    await mountDropdown(mount, {
      closeBehavior: 'inside',
    });

    setupTest(page);

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await page.mouse.click(400, 200);
    await expect(dropdownLevel1).toBeVisible();

    await dropdownLevel1_Item1.click();
    await expect(dropdownLevel1).not.toBeVisible();
  });

  regressionTest(' = outside', async ({ mount, page }) => {
    await mountDropdown(mount, {
      closeBehavior: 'outside',
    });

    setupTest(page);

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await page.mouse.click(400, 200);
    await expect(dropdownLevel1).not.toBeVisible();

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await dropdownLevel1_Item1.click();
    await expect(dropdownLevel1).toBeVisible();
  });

  regressionTest(' = true', async ({ mount, page }) => {
    await mountDropdown(mount, {
      closeBehavior: true,
    });

    await page
      .locator('ix-dropdown')
      .evaluate(
        (dropdown: HTMLIxDropdownElement) => (dropdown.closeBehavior = true)
      );

    setupTest(page);

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await page.mouse.click(400, 200);
    await expect(dropdownLevel1).not.toBeVisible();

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await dropdownLevel1_Item1.click();
    await expect(dropdownLevel1).toBeVisible();
  });

  regressionTest(' = false', async ({ mount, page }) => {
    await mountDropdown(mount, {
      // Disable close behavior
      closeBehavior: false,
    });

    // Have to be provided via javascript, otherwise the component parse the value as a string.
    await page
      .locator('ix-dropdown')
      .evaluate((dropdown: any) => (dropdown.closeBehavior = false));

    setupTest(page);

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await page.mouse.click(400, 200);
    await expect(dropdownLevel1).toBeVisible();

    await triggerButton.click();
    await expect(dropdownLevel1).not.toBeVisible();

    await triggerButton.click();
    await expect(dropdownLevel1).toBeVisible();

    await dropdownLevel1_Item1.click({
      force: true,
    });
    await expect(dropdownLevel1).toBeVisible();
  });
});

regressionTest('Prevent closing', async ({ page, mount }) => {
  await mount(`
    <ix-button id="trigger">Open</ix-button>
    <ix-dropdown trigger="trigger">
      <ix-dropdown-header id="header">Header</ix-dropdown-header>
      <ix-dropdown-item id="item-1">Item 1</ix-dropdown-item>
    </ix-dropdown>`);

  const header = await page.locator('ix-dropdown-header');
  header.evaluate((h) =>
    h.addEventListener('click', (event) => {
      event.preventDefault();
    })
  );
  await page.locator('#trigger').click();
  await expect(header).toBeVisible();
  await header.click();
  await expect(header).toBeVisible();
  await page.locator('#item-1').click();
  await expect(header).not.toBeVisible();
});

regressionTest.describe('Nested dropdowns 1/3', () => {
  function mountDropdown(
    mount: (selector: string) => Promise<ElementHandle<HTMLElement>>,
    config?: {
      closeBehavior: string | boolean;
    }
  ) {
    return mount(html`
      <ix-button id="trigger-dropdown-1">Trigger 1</ix-button>
      <ix-dropdown
        close-behavior="${config?.closeBehavior ?? 'both'}"
        id="dropdown-1"
        trigger="trigger-dropdown-1"
      >
        <ix-dropdown-item id="trigger-dropdown-2">Item 1</ix-dropdown-item>
        <ix-dropdown-item>Item 2</ix-dropdown-item>
        <ix-dropdown-item id="trigger-dropdown-3">Item 3</ix-dropdown-item>
      </ix-dropdown>

      <ix-dropdown trigger="trigger-dropdown-2" id="dropdown-2">
        <ix-dropdown-item>Item 1.1</ix-dropdown-item>
        <ix-dropdown-item>Item 1.2</ix-dropdown-item>
        <ix-dropdown-item>Item 1.3</ix-dropdown-item>
      </ix-dropdown>

      <ix-dropdown trigger="trigger-dropdown-3" id="dropdown-3">
        <ix-dropdown-item>Item 3.1</ix-dropdown-item>
        <ix-dropdown-item>Item 3.2</ix-dropdown-item>
        <ix-dropdown-item id="trigger-dropdown-4">Item 3.3</ix-dropdown-item>
      </ix-dropdown>

      <ix-dropdown trigger="trigger-dropdown-4" id="dropdown-4">
        <ix-dropdown-item>Item 3.3.1</ix-dropdown-item>
        <ix-dropdown-item>Item 3.3.2</ix-dropdown-item>
        <ix-dropdown-item>Item 3.3.3</ix-dropdown-item>
      </ix-dropdown>

      <ix-button id="trigger-dropdown-5">Trigger 5</ix-button>
      <ix-dropdown id="dropdown-5" trigger="trigger-dropdown-5">
        <ix-dropdown-item>Item 1</ix-dropdown-item>
        <ix-dropdown-item>Item 2</ix-dropdown-item>
        <ix-dropdown-item id="trigger-dropdown-6">Item 3</ix-dropdown-item>
      </ix-dropdown>

      <ix-dropdown id="dropdown-6" trigger="trigger-dropdown-6">
        <ix-dropdown-item>Item 1</ix-dropdown-item>
        <ix-dropdown-item>Item 2</ix-dropdown-item>
        <ix-dropdown-item>Item 3</ix-dropdown-item>
      </ix-dropdown>
    `);
  }

  let triggerDropdown1: Locator;
  let triggerDropdown2: Locator;
  let triggerDropdown3: Locator;
  let triggerDropdown4: Locator;
  let triggerDropdown5: Locator;

  let dropdown1: Locator;
  let dropdown2: Locator;
  let dropdown3: Locator;
  let dropdown4: Locator;
  let dropdown5: Locator;

  function setupTest(page: Page) {
    triggerDropdown1 = page.locator('#trigger-dropdown-1');
    triggerDropdown2 = page.locator('#trigger-dropdown-2');
    triggerDropdown3 = page.locator('#trigger-dropdown-3');
    triggerDropdown4 = page.locator('#trigger-dropdown-4');
    triggerDropdown5 = page.locator('#trigger-dropdown-5');

    dropdown1 = page.locator('#dropdown-1');
    dropdown2 = page.locator('#dropdown-2');
    dropdown3 = page.locator('#dropdown-3');
    dropdown4 = page.locator('#dropdown-4');
    dropdown5 = page.locator('#dropdown-5');
  }

  regressionTest('close neighbor sub menu', async ({ mount, page }) => {
    await mountDropdown(mount);
    setupTest(page);

    await triggerDropdown1.click();
    await expect(dropdown1).toBeVisible();

    await triggerDropdown3.click();
    await expect(dropdown3).toBeVisible();

    await triggerDropdown5.click();
    await expect(dropdown5).toBeVisible();
    await expect(dropdown1).not.toBeVisible();
    await expect(dropdown3).not.toBeVisible();
  });

  regressionTest('close assigned submenu', async ({ mount, page }) => {
    await mountDropdown(mount);

    setupTest(page);

    await triggerDropdown1.click();
    await expect(dropdown1).toBeVisible();

    await triggerDropdown2.click();
    await expect(dropdown2).toBeVisible();

    await triggerDropdown3.click();
    await expect(dropdown2).not.toBeVisible();
    await expect(dropdown3).toBeVisible();

    await triggerDropdown4.click();
    await expect(dropdown4).toBeVisible();

    await triggerDropdown3.click();
    await expect(dropdown3).not.toBeVisible();
    await expect(dropdown4).not.toBeVisible();
  });

  regressionTest.describe('close by Escape with close behavior', () => {
    regressionTest(' = both', async ({ mount, page }) => {
      await mountDropdown(mount);

      setupTest(page);

      await triggerDropdown1.click();
      await expect(dropdown1).toBeVisible();

      await triggerDropdown2.click();
      await expect(dropdown2).toBeVisible();

      await triggerDropdown3.click();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).toBeVisible();

      await triggerDropdown4.click();
      await expect(dropdown4).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(dropdown1).not.toBeVisible();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).not.toBeVisible();
      await expect(dropdown4).not.toBeVisible();
    });

    regressionTest(' = inside', async ({ mount, page }) => {
      await mountDropdown(mount, {
        closeBehavior: 'inside',
      });

      setupTest(page);

      await triggerDropdown1.click();
      await expect(dropdown1).toBeVisible();

      await triggerDropdown2.click();
      await expect(dropdown2).toBeVisible();

      await triggerDropdown3.click();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).toBeVisible();

      await triggerDropdown4.click();
      await expect(dropdown4).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(dropdown1).not.toBeVisible();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).not.toBeVisible();
      await expect(dropdown4).not.toBeVisible();
    });

    regressionTest(' = outside', async ({ mount, page }) => {
      await mountDropdown(mount, { closeBehavior: 'outside' });

      setupTest(page);

      await triggerDropdown1.click();
      await expect(dropdown1).toBeVisible();

      await triggerDropdown2.click();
      await expect(dropdown2).toBeVisible();

      await triggerDropdown3.click();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).toBeVisible();

      await triggerDropdown4.click();
      await expect(dropdown4).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(dropdown1).not.toBeVisible();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).not.toBeVisible();
      await expect(dropdown4).not.toBeVisible();
    });

    regressionTest(' = false', async ({ mount, page }) => {
      await mountDropdown(mount, { closeBehavior: false });

      setupTest(page);

      await triggerDropdown1.click();
      await expect(dropdown1).toBeVisible();

      await triggerDropdown2.click();
      await expect(dropdown2).toBeVisible();

      await triggerDropdown3.click();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).toBeVisible();

      await triggerDropdown4.click();
      await expect(dropdown4).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(dropdown1).not.toBeVisible();
      await expect(dropdown2).not.toBeVisible();
      await expect(dropdown3).not.toBeVisible();
      await expect(dropdown4).not.toBeVisible();
    });
  });
});

regressionTest.describe('nested dropdown 2/3', () => {
  const button1Text = 'Triggerbutton1';
  const button2Text = 'Triggerbutton2';

  regressionTest.beforeEach(async ({ mount }) => {
    await mount(`
      <button id="trigger1">${button1Text}</button>
      <ix-dropdown trigger="trigger1">
        <button id="trigger2">${button2Text}</button>
        <ix-dropdown trigger="trigger2">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-dropdown>
      </ix-dropdown>
    `);
  });

  regressionTest('can open nested dropdown', async ({ page }) => {
    const trigger1 = page.locator('#trigger1');
    const trigger2 = page.locator('#trigger2');
    const parentDropdown = page.locator('ix-dropdown').first();
    const nestedDropdown = page.locator('ix-dropdown').nth(1);
    const nestedDropdownItem = nestedDropdown.locator('ix-dropdown-item');

    await expect(trigger1).toHaveAttribute(
      'data-ix-dropdown-trigger',
      /dropdown-/
    );
    await trigger1.click();
    await expect(parentDropdown).toHaveAttribute('show');
    await expect(trigger2).toHaveAttribute(
      'data-ix-dropdown-trigger',
      /dropdown-/
    );
    await trigger2.click();
    await expect(nestedDropdown).toHaveAttribute('show');

    await expect(nestedDropdownItem).toHaveAttribute('hydrated');
  });
});

regressionTest.describe('nested dropdown 3/3', () => {
  regressionTest.beforeEach(async ({ mount }) => {
    await mount(`
      <ix-button id="trigger-dropdown-1">Trigger 1</ix-button>
      <ix-dropdown id="dropdown-1" close-behavior="outside" trigger="trigger-dropdown-1">
        <ix-dropdown-item id="trigger-dropdown-2">Item 1</ix-dropdown-item>
        <ix-dropdown-item>Item 2</ix-dropdown-item>
      </ix-dropdown>

      <ix-dropdown trigger="trigger-dropdown-2" id="dropdown-2" close-behavior="inside">
        <ix-dropdown-item>Item 1.1</ix-dropdown-item>
        <ix-dropdown-item>Item 1.2</ix-dropdown-item>
        <ix-dropdown-item>Item 1.3</ix-dropdown-item>
      </ix-dropdown>
    `);
  });

  regressionTest('close child on parent dismiss', async ({ page }) => {
    const triggerDropdown1 = page.locator('#trigger-dropdown-1');
    const triggerDropdown2 = page.locator('#trigger-dropdown-2');

    const dropdown1 = page.locator('#dropdown-1');
    const dropdown2 = page.locator('#dropdown-2');

    await triggerDropdown1.click();
    await triggerDropdown2.click();
    await triggerDropdown1.click();

    await expect(dropdown1).not.toBeVisible();
    await expect(dropdown2).not.toBeVisible();
  });
});

regressionTest(
  'Nested dropdowns within application-header',
  async ({ mount, page }) => {
    await mount(html`
      <ix-application-header aria-label-more-menu-icon-button="More Items">
        <ix-dropdown-button label="Trigger" aria-label="Trigger">
          <ix-dropdown-item label="MainItem 1"></ix-dropdown-item>
          <ix-dropdown-item label="MainItem 2"></ix-dropdown-item>
          <ix-dropdown-item
            label="MainItem 3"
            id="submenu-01"
          ></ix-dropdown-item>
        </ix-dropdown-button>
      </ix-application-header>
      <ix-dropdown id="submenu" trigger="submenu-01">
        <ix-dropdown-item>SubMenuItem 1</ix-dropdown-item>
        <ix-dropdown-item>SubMenuItem 2</ix-dropdown-item>
        <ix-dropdown-item>SubMenuItem 3</ix-dropdown-item>
        <ix-dropdown-item>SubMenuItem 4</ix-dropdown-item>
      </ix-dropdown>
    `);
    await page.setViewportSize(viewPorts.sm);
    await page.waitForTimeout(500);

    const header = page.locator('ix-application-header');
    await expect(header).toBeVisible();

    const overflowTrigger = header.getByLabel('More Items');
    await overflowTrigger.click();

    const overflowDropdown = header.locator('[data-overflow-dropdown]');
    await expect(overflowDropdown).toBeVisible();
    await expect(overflowDropdown).toHaveClass(/show/);

    const trigger = page.getByRole('button', { name: 'Trigger' }).nth(0);
    await trigger.click();

    await expect(trigger).toBeVisible();

    const triggerDropdown = page.locator('ix-dropdown-button ix-dropdown');
    await expect(triggerDropdown).toBeVisible();
    await expect(triggerDropdown).toHaveClass(/show/);

    const submenuTrigger = page.getByRole('menuitem', {
      name: 'MainItem 3',
    });
    await submenuTrigger.click();

    const submenu = page.locator('#submenu');
    await expect(submenu).toBeVisible();
    await expect(submenu).toHaveClass(/show/);
  }
);

regressionTest.describe('resolve during element connect', () => {
  regressionTest.beforeEach(async ({ mount }) => {
    await mount(
      `
    <ix-button id="trigger">Open</ix-button>
    <ix-dropdown trigger="trigger">
      <ix-dropdown-item label="Item 1" icon="print"></ix-dropdown-item>
      <ix-dropdown-item label="Item 2"></ix-dropdown-item>
      <ix-dropdown-item>Custom</ix-dropdown-item>
    </ix-dropdown>
    `,
      {
        icons: { iconPrint },
      }
    );
  });

  regressionTest('attach and detach from dom', async ({ page }) => {
    await page.evaluate(() => {
      const dropdown = document.querySelector('ix-dropdown')!;
      const mount = document.querySelector('#mount')!;
      mount.removeChild(dropdown);
      mount.append(dropdown);
    });

    const dropdown = page.locator('ix-dropdown');
    await expect(dropdown).toHaveAttribute('hydrated');
    await page.locator('ix-button').first().click();

    await expect
      .poll(async () =>
        dropdown.evaluate((dd: HTMLIxDropdownElement) => dd.show)
      )
      .toBe(true);
  });

  regressionTest('add element within runtime', async ({ page }) => {
    await page.evaluate(async () => {
      const divElement = document.createElement('div');
      const mount = document.querySelector('#mount')!;
      mount.appendChild(divElement);
    });

    const dropdown = page.locator('ix-dropdown');
    await page.locator('ix-button').first().click();

    await expect(dropdown).toBeVisible();
  });
});

regressionTest('Child dropdown disconnects', async ({ mount, page }) => {
  await mount(`<ix-button id="trigger">Open</ix-button>
        <ix-dropdown closeBehavior="outside" trigger="trigger">
          <ix-dropdown-item id="item-1">Item level 1</ix-dropdown-item>
          <ix-dropdown-button label="Nested">
            <ix-dropdown-item id="item-1">Item level 2</ix-dropdown-item>
          </ix-dropdown-button>
        </ix-dropdown>`);
  const trigger = page.locator('ix-button').first();
  await trigger.click();
  const dropdown = page.locator('ix-dropdown').first();

  await expect(dropdown).toBeVisible();

  await dropdown.evaluate((dd) => {
    dd.removeChild(dd.querySelector('ix-dropdown-button')!);
  });

  await trigger.click();
  await trigger.click();
  await expect(dropdown).toBeVisible();
});

regressionTest.describe('navigation boundary handler', () => {
  type BoundaryWindow = Window & {
    releaseBoundary: () => void;
    itemClicks: string[];
  };

  regressionTest.beforeEach(async ({ mount, page }) => {
    await mount(html`
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown trigger="trigger">
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        <ix-dropdown-item label="Item 3"></ix-dropdown-item>
      </ix-dropdown>
    `);
    await expect(page.locator('ix-dropdown')).toHaveAttribute('hydrated');

    // The handler appends "Item 4" but only resolves once the test releases it,
    // so the pending phase can be asserted deterministically.
    await page.locator('ix-dropdown').evaluate((dropdown) => {
      const win = window as unknown as BoundaryWindow;
      win.itemClicks = [];
      dropdown.addEventListener('click', (event) => {
        const item = (event.target as HTMLElement).closest('ix-dropdown-item');
        if (item) {
          win.itemClicks.push(item.label ?? '');
        }
      });
      (dropdown as HTMLIxDropdownElement).navigationBoundaryHandler = () =>
        new Promise((resolve) => {
          win.releaseBoundary = () => {
            const item = document.createElement('ix-dropdown-item');
            item.label = 'Item 4';
            dropdown.appendChild(item);
            requestAnimationFrame(() => resolve(item));
          };
        });
    });

    await page.locator('#trigger').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: 'Item 3' })).toHaveClass(
      /ix-focused/
    );
  });

  const itemClicks = (page: Page) =>
    page.evaluate(() => (window as unknown as BoundaryWindow).itemClicks);

  regressionTest(
    'discards keys and clicks while the handler is pending',
    async ({ page }) => {
      const dropdown = page.locator('ix-dropdown');

      await page.keyboard.press('ArrowDown');
      await expect(dropdown).toHaveAttribute('aria-busy', 'true');

      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Item 3' })).toHaveClass(
        /ix-focused/
      );

      await page.getByRole('menuitem', { name: 'Item 1' }).click();
      await expect(dropdown).toBeVisible();
      expect(await itemClicks(page)).toEqual([]);

      await page.evaluate(() =>
        (window as unknown as BoundaryWindow).releaseBoundary()
      );

      await expect(dropdown).not.toHaveAttribute('aria-busy');
      expect(await itemClicks(page)).toEqual([]);
    }
  );

  regressionTest(
    'discards keys until the resolved item is active',
    async ({ page }) => {
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('ix-dropdown')).toHaveAttribute(
        'aria-busy',
        'true'
      );

      // Enter right after the handler resolves, before the next animation frame
      // applies the new active item.
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            const win = window as unknown as BoundaryWindow;
            win.releaseBoundary();
            requestAnimationFrame(() =>
              setTimeout(() => {
                document.querySelector('#trigger')!.dispatchEvent(
                  new KeyboardEvent('keydown', {
                    key: 'Enter',
                    bubbles: true,
                    composed: true,
                    cancelable: true,
                  })
                );
                done();
              })
            );
          })
      );

      await expect(page.getByRole('menuitem', { name: 'Item 4' })).toHaveClass(
        /ix-focused/
      );
      expect(await itemClicks(page)).toEqual([]);
    }
  );
});

regressionTest.describe('A11y', () => {
  regressionTest.describe('Keyboard navigation', () => {
    regressionTest.beforeEach(async ({ mount, page }) => {
      await mount(
        `
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown trigger="trigger">
        <ix-dropdown-item label="Item 1" icon="print"></ix-dropdown-item>
        <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        <ix-dropdown-item>Custom</ix-dropdown-item>
      </ix-dropdown>
      `,
        {
          icons: { iconPrint },
        }
      );
      await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-dropdown')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-dropdown-item').first()).toHaveAttribute(
        'hydrated'
      );
    });

    regressionTest.describe('ArrowDown', () => {
      regressionTest('trigger -> first item', async ({ page }) => {
        const trigger = page.locator('#trigger');
        const firstItem = page.locator('ix-dropdown-item').first();

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toHaveClass(/ix-focused/);
      });

      regressionTest('first item -> second item', async ({ page }) => {
        const trigger = page.locator('#trigger');
        const firstItem = page.locator('ix-dropdown-item').first();
        const secondItem = page.locator('ix-dropdown-item').nth(1);

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toHaveClass(/ix-focused/);
        await page.keyboard.press('ArrowDown');
        await expect(secondItem).toHaveClass(/ix-focused/);
      });
    });

    regressionTest.describe('ArrowUp', () => {
      regressionTest('second item -> fist item', async ({ page }) => {
        const trigger = page.locator('#trigger');
        const firstItem = page.locator('ix-dropdown-item').first();
        const secondItem = page.locator('ix-dropdown-item').nth(1);

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toHaveClass(/ix-focused/);
        await page.keyboard.press('ArrowDown');
        await expect(secondItem).toHaveClass(/ix-focused/);
        await page.keyboard.press('ArrowUp');
        await expect(firstItem).toHaveClass(/ix-focused/);
      });
    });
  });

  regressionTest.describe('Roving tabindex navigation', () => {
    regressionTest.beforeEach(async ({ mount, page }) => {
      await mount(
        `
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown
        role="menu"
        trigger="trigger"
        navigation-mode="roving-tabindex"
      >
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        <ix-dropdown-item label="Item 3"></ix-dropdown-item>
      </ix-dropdown>
      `,
        {
          icons: { iconPrint },
        }
      );
      await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-dropdown')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-dropdown-item').first()).toHaveAttribute(
        'hydrated'
      );
    });

    regressionTest(
      'opens and focuses the first item',
      async ({ page, makeAxeBuilder }) => {
        const trigger = page.locator('#trigger');
        const firstItem = page.locator('ix-dropdown-item').first();

        await trigger.focus();
        await page.keyboard.press('ArrowDown');

        await expect(firstItem).toBeFocused();
        await expect(firstItem).toHaveAttribute('tabindex', '0');

        const accessibilityScanResults = await makeAxeBuilder()
          .include('ix-dropdown-item')
          .analyze();
        expect(accessibilityScanResults.violations).toEqual([]);
      }
    );

    regressionTest(
      'opens and focuses the last item on ArrowUp',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const lastItem = page.locator('ix-dropdown-item').last();

        await trigger.focus();
        await page.keyboard.press('ArrowUp');

        await expect(lastItem).toBeFocused();
        await expect(lastItem).toHaveAttribute('tabindex', '0');
      }
    );

    regressionTest('moves DOM focus with roving tabindex', async ({ page }) => {
      const trigger = page.locator('#trigger');
      const firstItem = page.locator('ix-dropdown-item').nth(0);
      const secondItem = page.locator('ix-dropdown-item').nth(1);

      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(firstItem).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(secondItem).toBeFocused();
      await expect(secondItem).toHaveAttribute('tabindex', '0');
      await expect(firstItem).toHaveAttribute('tabindex', '-1');

      await page.keyboard.press('ArrowUp');
      await expect(firstItem).toBeFocused();
      await expect(firstItem).toHaveAttribute('tabindex', '0');
      await expect(secondItem).toHaveAttribute('tabindex', '-1');
    });

    regressionTest('does not set aria-activedescendant', async ({ page }) => {
      const trigger = page.locator('#trigger');

      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('ix-dropdown-item').first()).toBeFocused();

      await expect(trigger).not.toHaveAttribute('aria-activedescendant');
    });

    regressionTest(
      'activates the focused item once with Enter',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const secondItem = page.locator('ix-dropdown-item').nth(1);

        const clickCount = await secondItem.evaluate((item) => {
          (window as unknown as { __clicks: number }).__clicks = 0;
          item.addEventListener('click', () => {
            (window as unknown as { __clicks: number }).__clicks++;
          });
          return (window as unknown as { __clicks: number }).__clicks;
        });
        expect(clickCount).toBe(0);

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.locator('ix-dropdown-item').first()).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(secondItem).toBeFocused();

        await page.keyboard.press('Enter');

        await expect
          .poll(() =>
            page.evaluate(
              () => (window as unknown as { __clicks: number }).__clicks
            )
          )
          .toBe(1);
        await expect(page.locator('ix-dropdown')).not.toHaveClass(/show/);
      }
    );

    regressionTest('resets tabindex after closing', async ({ page }) => {
      const trigger = page.locator('#trigger');
      const firstItem = page.locator('ix-dropdown-item').first();

      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(firstItem).toHaveAttribute('tabindex', '0');

      await page.keyboard.press('Escape');
      await expect(page.locator('ix-dropdown')).not.toHaveClass(/show/);
      await expect(firstItem).not.toHaveAttribute('tabindex');
    });

    regressionTest(
      'reconfigures focus when navigation mode changes while open',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const firstItem = page.locator('ix-dropdown-item').first();

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toBeFocused();

        await dropdown.evaluate((element: HTMLIxDropdownElement) => {
          element.navigationMode = 'active-descendant';
        });

        await expect(firstItem).not.toHaveAttribute('tabindex');
        await expect(trigger).toBeFocused();

        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toHaveClass(/ix-focused/);

        await dropdown.evaluate((element: HTMLIxDropdownElement) => {
          element.navigationMode = 'roving-tabindex';
        });

        await expect(firstItem).toBeFocused();
        await expect(firstItem).toHaveAttribute('tabindex', '0');
      }
    );
  });

  regressionTest.describe('Roving tabindex Tab handling', () => {
    regressionTest.beforeEach(async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown trigger="trigger" navigation-mode="roving-tabindex">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
          <ix-dropdown-item label="Item 3"></ix-dropdown-item>
        </ix-dropdown>
        <button id="after">After</button>
      `);
      await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-dropdown')).toHaveAttribute('hydrated');
    });

    regressionTest(
      'closes on Tab and moves focus to the next element outside the dropdown',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const firstItem = page.locator('ix-dropdown-item').first();
        const after = page.locator('#after');

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toBeFocused();

        await page.keyboard.press('Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(after).toBeFocused();
      }
    );

    regressionTest(
      'closes on Shift+Tab and returns focus to the trigger',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const firstItem = page.locator('ix-dropdown-item').first();

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(firstItem).toBeFocused();

        await page.keyboard.press('Shift+Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(trigger).toBeFocused();
      }
    );

    regressionTest(
      'closes on Tab after pointer opening leaves focus on the trigger',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const after = page.locator('#after');

        await trigger.click();
        await expect(dropdown).toHaveClass(/show/);
        await expect(trigger).toBeFocused();

        await page.keyboard.press('Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(after).toBeFocused();
      }
    );

    regressionTest(
      'closes on Tab after programmatic opening leaves focus on the trigger',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const after = page.locator('#after');

        await trigger.focus();
        await dropdown.evaluate((element: HTMLIxDropdownElement) => {
          element.show = true;
        });
        await expect(dropdown).toHaveClass(/show/);

        await page.keyboard.press('Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(after).toBeFocused();
      }
    );
  });

  regressionTest(
    'Tab moves between text fields nested in a roving item and closes once it leaves the dropdown',
    async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown trigger="trigger" navigation-mode="roving-tabindex">
          <ix-dropdown-item label="Range">
            <input aria-label="From" />
            <input aria-label="To" />
          </ix-dropdown-item>
          <ix-dropdown-item label="Item 2"></ix-dropdown-item>
        </ix-dropdown>
        <button id="after">After</button>
      `);
      const dropdown = page.locator('ix-dropdown');
      await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
      await expect(dropdown).toHaveAttribute('hydrated');

      await page.locator('#trigger').focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('ix-dropdown-item').first()).toBeFocused();

      await page.getByRole('textbox', { name: 'From' }).focus();
      await page.keyboard.press('Tab');

      await expect(page.getByRole('textbox', { name: 'To' })).toBeFocused();
      await expect(dropdown).toHaveClass(/show/);

      await page.keyboard.press('Tab');

      await expect(dropdown).not.toHaveClass(/show/);
      await expect(page.locator('#after')).toBeFocused();
    }
  );

  for (const consumer of ['light DOM', 'shadow DOM'] as const) {
    regressionTest(
      `Shift+Tab from a text field nested in a roving item returns focus to the trigger (${consumer})`,
      async ({ mount, page }) => {
        await mount(`<test-shadow-host></test-shadow-host>`);
        await page.evaluate((useShadowRoot) => {
          const host = document.querySelector('test-shadow-host')!;
          const root = useShadowRoot
            ? host.attachShadow({ mode: 'open' })
            : host;
          root.innerHTML = `
            <button>Before</button>
            <button id="trigger">Open</button>
            <!-- Native Shift+Tab lands here, the dropdown moves focus on -->
            <button>Between</button>
            <ix-dropdown navigation-mode="roving-tabindex">
              <ix-dropdown-item label="Range">
                <input aria-label="From" />
              </ix-dropdown-item>
              <ix-dropdown-item label="Item 2"></ix-dropdown-item>
            </ix-dropdown>
          `;
          root.querySelector<HTMLIxDropdownElement>('ix-dropdown')!.trigger =
            root.querySelector<HTMLElement>('#trigger')!;
        }, consumer === 'shadow DOM');

        const dropdown = page.locator('ix-dropdown');
        const trigger = page.getByRole('button', { name: 'Open' });
        await expect(dropdown).toHaveAttribute('hydrated');

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(
          page.getByRole('menuitem', { name: 'Range' })
        ).toBeFocused();
        await page.keyboard.press('ArrowDown');
        // The item holding the field is no tab stop, so Shift+Tab leaves the
        // dropdown
        await expect(
          page.getByRole('menuitem', { name: 'Item 2' })
        ).toBeFocused();

        await page.getByRole('textbox', { name: 'From' }).focus();
        await page.keyboard.press('Shift+Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(trigger).toBeFocused();
      }
    );
  }

  regressionTest(
    'Tab continues within the shadow root of the trigger',
    async ({ mount, page }) => {
      await mount(html`
        <test-shadow-host></test-shadow-host>
        <button>Outside</button>
      `);
      await page.evaluate(() => {
        const host = document.querySelector('test-shadow-host')!;
        const shadowRoot = host.attachShadow({ mode: 'open' });
        shadowRoot.innerHTML = `
          <button id="trigger">Open</button>
          <ix-dropdown navigation-mode="roving-tabindex">
            <ix-dropdown-item label="Item 1"></ix-dropdown-item>
          </ix-dropdown>
          <button>Inside next</button>
        `;
        shadowRoot.querySelector<HTMLIxDropdownElement>(
          'ix-dropdown'
        )!.trigger = shadowRoot.querySelector<HTMLElement>('#trigger')!;
      });

      const dropdown = page.locator('ix-dropdown');
      await expect(dropdown).toHaveAttribute('hydrated');

      await page.getByRole('button', { name: 'Open' }).focus();
      await page.keyboard.press('ArrowDown');
      await expect(
        page.getByRole('menuitem', { name: 'Item 1' })
      ).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(dropdown).not.toHaveClass(/show/);
      await expect(
        page.getByRole('button', { name: 'Inside next' })
      ).toBeFocused();
    }
  );

  regressionTest(
    'moves focus to the first enabled item in a roving submenu',
    async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown
          id="parent-dropdown"
          trigger="trigger"
          navigation-mode="roving-tabindex"
        >
          <ix-dropdown-item id="submenu-trigger" label="Submenu"></ix-dropdown-item>
          <ix-dropdown-item label="Parent item"></ix-dropdown-item>
        </ix-dropdown>
        <ix-dropdown
          id="submenu"
          trigger="submenu-trigger"
          navigation-mode="roving-tabindex"
        >
          <ix-dropdown-item id="disabled-subitem" label="Disabled" disabled></ix-dropdown-item>
          <ix-dropdown-item id="enabled-subitem" label="Enabled" tabindex="4"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const trigger = page.locator('#trigger');
      const parentDropdown = page.locator('#parent-dropdown');
      const submenuTrigger = page.locator('#submenu-trigger');
      const submenu = page.locator('#submenu');
      const enabledSubitem = page.locator('#enabled-subitem');

      await expect(submenu).toHaveAttribute('hydrated');
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(submenuTrigger).toBeFocused();

      await page.keyboard.press('ArrowRight');

      await expect(submenu).toHaveClass(/show/);
      await expect(enabledSubitem).toBeFocused();
      await expect(enabledSubitem).toHaveAttribute('tabindex', '0');

      await parentDropdown.evaluate((element: HTMLIxDropdownElement) => {
        element.navigationMode = 'active-descendant';
      });

      await expect(submenu).not.toHaveClass(/show/);
      await expect(enabledSubitem).toHaveAttribute('tabindex', '4');
      await expect(trigger).toBeFocused();
    }
  );

  regressionTest(
    'does not initialize a roving submenu after it was dismissed',
    async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown
          id="parent-dropdown"
          trigger="trigger"
          navigation-mode="roving-tabindex"
        >
          <ix-dropdown-item id="submenu-trigger" label="Submenu"></ix-dropdown-item>
        </ix-dropdown>
        <ix-dropdown
          id="submenu"
          trigger="submenu-trigger"
          navigation-mode="roving-tabindex"
        >
          <ix-dropdown-item id="subitem" label="Subitem" tabindex="4"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const trigger = page.locator('#trigger');
      const parentDropdown = page.locator('#parent-dropdown');
      const submenuTrigger = page.locator('#submenu-trigger');
      const submenu = page.locator('#submenu');
      const subitem = page.locator('#subitem');

      await expect(submenuTrigger).toHaveAttribute('data-ix-dropdown-trigger');
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(submenuTrigger).toBeFocused();

      await submenuTrigger.evaluate((element) => {
        element.dispatchEvent(
          new KeyboardEvent('keydown', {
            bubbles: true,
            composed: true,
            key: 'ArrowRight',
          })
        );
        (
          document.querySelector('#parent-dropdown') as HTMLIxDropdownElement
        ).navigationMode = 'active-descendant';
      });

      await expect(submenu).not.toHaveClass(/show/);
      await expect(subitem).toHaveAttribute('tabindex', '4');
      await expect
        .poll(() =>
          parentDropdown.evaluate(
            (element: HTMLIxDropdownElement) => element.navigationMode
          )
        )
        .toBe('active-descendant');
    }
  );

  regressionTest(
    'Tab from a roving submenu closes the complete dropdown hierarchy',
    async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown
          id="parent-dropdown"
          trigger="trigger"
          navigation-mode="roving-tabindex"
        >
          <ix-dropdown-item id="submenu-trigger" label="Submenu"></ix-dropdown-item>
        </ix-dropdown>
        <ix-dropdown
          id="submenu"
          trigger="submenu-trigger"
          navigation-mode="roving-tabindex"
        >
          <ix-dropdown-item id="subitem" label="Subitem"></ix-dropdown-item>
        </ix-dropdown>
        <button id="after">After</button>
      `);

      const trigger = page.locator('#trigger');
      const parentDropdown = page.locator('#parent-dropdown');
      const submenuTrigger = page.locator('#submenu-trigger');
      const submenu = page.locator('#submenu');
      const subitem = page.locator('#subitem');
      const after = page.locator('#after');

      await expect(submenuTrigger).toHaveAttribute('data-ix-dropdown-trigger');
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(submenuTrigger).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(subitem).toBeFocused();

      await page.keyboard.press('Tab');

      await expect(parentDropdown).not.toHaveClass(/show/);
      await expect(submenu).not.toHaveClass(/show/);
      await expect(after).toBeFocused();
    }
  );

  regressionTest(
    'opens a replacement submenu after the original submenu is removed',
    async ({ mount, page }) => {
      const errors: Error[] = [];
      page.on('pageerror', (error) => errors.push(error));
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown id="parent-dropdown" trigger="trigger" navigation-mode="roving-tabindex">
          <ix-dropdown-item id="submenu-trigger" label="Submenu"></ix-dropdown-item>
        </ix-dropdown>
        <ix-dropdown id="original-submenu" trigger="submenu-trigger" navigation-mode="roving-tabindex">
          <ix-dropdown-item label="Original"></ix-dropdown-item>
        </ix-dropdown>
        <button id="after">After</button>
      `);

      await expect(page.locator('#parent-dropdown')).toHaveAttribute(
        'hydrated'
      );
      await expect(page.locator('#original-submenu')).toHaveAttribute(
        'hydrated'
      );
      await expect(page.locator('#submenu-trigger')).toHaveAttribute(
        'data-ix-dropdown-trigger'
      );
      await page.locator('#original-submenu').evaluate((element) => {
        element.remove();
        const replacement = document.createElement('ix-dropdown');
        replacement.id = 'replacement-submenu';
        replacement.trigger = 'submenu-trigger';
        replacement.navigationMode = 'roving-tabindex';
        const item = document.createElement('ix-dropdown-item');
        item.label = 'Replacement';
        replacement.appendChild(item);
        document.body.appendChild(replacement);
      });
      const replacement = page.locator('#replacement-submenu');
      await expect(replacement).toHaveAttribute('hydrated');

      await page.locator('#trigger').focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('#submenu-trigger')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(replacement.locator('ix-dropdown-item')).toBeFocused();
      await page.keyboard.press('Tab');

      await expect(page.locator('#parent-dropdown')).not.toHaveClass(
        /\bshow\b/
      );
      await expect(replacement).not.toHaveClass(/\bshow\b/);
      await expect(page.locator('#after')).toBeFocused();
      expect(errors).toEqual([]);
    }
  );

  regressionTest.describe('Roving tabindex with native elements', () => {
    regressionTest.beforeEach(async ({ mount, page }) => {
      await mount(`
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown trigger="trigger" navigation-mode="roving-tabindex">
          <button data-ix-roving-item id="btn-1">Button 1</button>
          <button data-ix-roving-item id="btn-2">Button 2</button>
          <button data-ix-roving-item id="btn-3">Button 3</button>
        </ix-dropdown>
        <button id="positive-tabindex" tabindex="1">Positive tabindex</button>
        <button id="after">After</button>
      `);
      await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-dropdown')).toHaveAttribute('hydrated');
    });

    regressionTest(
      'moves DOM focus between marked native buttons with roving tabindex',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const first = page.locator('#btn-1');
        const second = page.locator('#btn-2');

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(first).toBeFocused();
        await expect(first).toHaveAttribute('tabindex', '0');

        await page.keyboard.press('ArrowDown');
        await expect(second).toBeFocused();
        await expect(second).toHaveAttribute('tabindex', '0');
        await expect(first).toHaveAttribute('tabindex', '-1');
      }
    );

    regressionTest(
      'closes on Tab from the trigger without focusing a native dropdown item',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const after = page.locator('#after');

        await trigger.click();
        await expect(dropdown).toHaveClass(/show/);
        await expect(trigger).toBeFocused();

        await page.keyboard.press('Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(after).toBeFocused();
      }
    );

    regressionTest(
      'closes on Tab from a native roving item and moves focus outside',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const dropdown = page.locator('ix-dropdown');
        const first = page.locator('#btn-1');
        const after = page.locator('#after');

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(first).toBeFocused();

        await page.keyboard.press('Tab');

        await expect(dropdown).not.toHaveClass(/show/);
        await expect(after).toBeFocused();
      }
    );

    regressionTest(
      'activates a marked native button exactly once with Enter',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const second = page.locator('#btn-2');

        await second.evaluate((item) => {
          (window as unknown as { __clicks: number }).__clicks = 0;
          item.addEventListener('click', () => {
            (window as unknown as { __clicks: number }).__clicks++;
          });
        });

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.locator('#btn-1')).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(second).toBeFocused();

        await page.keyboard.press('Enter');

        await expect
          .poll(() =>
            page.evaluate(
              () => (window as unknown as { __clicks: number }).__clicks
            )
          )
          .toBe(1);
      }
    );

    regressionTest(
      'activates a marked native button exactly once with Space',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const second = page.locator('#btn-2');

        await second.evaluate((item) => {
          (window as unknown as { __clicks: number }).__clicks = 0;
          item.addEventListener('click', () => {
            (window as unknown as { __clicks: number }).__clicks++;
          });
        });

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.locator('#btn-1')).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(second).toBeFocused();

        await page.keyboard.press(' ');

        await expect
          .poll(() =>
            page.evaluate(
              () => (window as unknown as { __clicks: number }).__clicks
            )
          )
          .toBe(1);
      }
    );

    regressionTest(
      'resets tabindex on marked native buttons after closing',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const first = page.locator('#btn-1');

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(first).toHaveAttribute('tabindex', '0');

        await page.keyboard.press('Escape');
        await expect(page.locator('ix-dropdown')).not.toHaveClass(/show/);
        await expect(first).not.toHaveAttribute('tabindex');
      }
    );

    regressionTest(
      'restores consumer-provided tabindex values after closing',
      async ({ page }) => {
        const trigger = page.locator('#trigger');
        const first = page.locator('#btn-1');
        const second = page.locator('#btn-2');
        const third = page.locator('#btn-3');

        await first.evaluate((item) => item.setAttribute('tabindex', '5'));
        await second.evaluate((item) => item.setAttribute('tabindex', '-1'));

        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await expect(first).toBeFocused();
        await page.keyboard.press('Escape');

        await expect(first).toHaveAttribute('tabindex', '5');
        await expect(second).toHaveAttribute('tabindex', '-1');
        await expect(third).not.toHaveAttribute('tabindex');
      }
    );
  });
});

regressionTest('Dropdown works in floating-ui', async ({ mount, page }) => {
  await mount(`
    <style>
      .dialog {
        animation: fade-in 0.2s forwards;
        overflow: visible;
      }

      @keyframes fade-in {
        0% {
          opacity: 0;
          transform: translate(0, -50px);
        }
        100% {
          opacity: 1;
          transform: translate(0, 0);
        }
      }
    </style>

    <dialog id="dialog" class="dialog">
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown id="dropdown" trigger="trigger">
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        <ix-dropdown-item label="Item 2"></ix-dropdown-item>
      </ix-dropdown>
    </dialog>
  `);

  await page.evaluate(() => {
    const dialog = document.getElementById('dialog') as HTMLDialogElement;
    dialog.showModal();
  });

  // Animation timeout
  await page.waitForTimeout(250);

  const trigger = page.locator('#trigger');
  await trigger.click();

  const dropdown = page.locator('#dropdown');
  await expect(trigger).toHaveAttribute('hydrated');
  await expect(dropdown).toHaveAttribute('hydrated');
  await expect(trigger).toBeVisible();
  await expect(dropdown).toBeVisible();

  await expect(dropdown).toBeVisible();

  // Animation timeout
  await page.waitForTimeout(250);

  await expect(async () => {
    const dropdownRect = await dropdown.boundingBox();
    const triggerRect = await trigger.boundingBox();

    if (!dropdownRect || !triggerRect) {
      throw new Error('Expected dropdown and trigger bounding boxes');
    }

    expect(Math.round(dropdownRect.x)).toBe(Math.round(triggerRect.x));
    expect(Math.round(dropdownRect.y)).toBe(
      Math.round(triggerRect.y + triggerRect.height)
    );
  }).toPass({ timeout: 2000 });
});

regressionTest(
  'last dropdown item can be accessed via scrolling',
  async ({ mount, page }) => {
    await mount(`
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown trigger="trigger">
        ${Array.from(
          { length: 20 },
          (_, i) => `<ix-dropdown-item label="Item ${i}"></ix-dropdown-item>`
        ).join('')}
      </ix-dropdown>
    `);

    await page.locator('#trigger').click();

    const lastItem = page.locator('ix-dropdown-item').last();
    await lastItem.evaluate((item) => {
      item.scrollIntoView();
    });
    await expect(lastItem).toBeVisible();
  }
);

regressionTest(
  'last dropdown item can be accessed, dropdown placed at center of page',
  async ({ mount, page }) => {
    await mount(`
      <body style="width: 100vw; height: 100vh;">
        <div style="height:calc(50vh-1px)"></div>
        <ix-button id="trigger">Open</ix-button>
        <ix-dropdown trigger="trigger">
          ${Array.from(
            { length: 20 },
            (_, i) => `<ix-dropdown-item label="Item ${i}"></ix-dropdown-item>`
          ).join('')}
        </ix-dropdown>
      </body>
    `);

    await page.locator('#trigger').click();

    const lastItem = page.locator('ix-dropdown-item').last();
    await lastItem.evaluate((item) => {
      item.scrollIntoView();
    });
    await expect(lastItem).toBeVisible();
  }
);
regressionTest(
  'should reflect aria-disabled on disabled dropdown item',
  async ({ page, mount }) => {
    await mount(`
    <ix-button id="trigger">Open</ix-button>
    <ix-dropdown trigger="trigger">
      <ix-dropdown-item id="disabled-item" label="Disabled Item" disabled></ix-dropdown-item>
      <ix-dropdown-item id="enabled-item" label="Enabled Item"></ix-dropdown-item>
    </ix-dropdown>
  `);

    const trigger = page.locator('#trigger');
    await trigger.click();

    const disabledItem = page.getByRole('menuitem', { name: 'Disabled Item' });
    const enabledItem = page.getByRole('menuitem', { name: 'Enabled Item' });

    await expect(disabledItem).toHaveAttribute('aria-disabled', 'true');
    await expect(enabledItem).toHaveAttribute('aria-disabled', 'false');
  }
);
regressionTest(
  'should reflect disabled attribute in DOM when changed dynamically',
  async ({ page, mount }) => {
    await mount(`
      <ix-button id="trigger">Open</ix-button>
      <ix-dropdown trigger="trigger">
        <ix-dropdown-item id="dynamic-disabled" label="Dynamic Disabled"></ix-dropdown-item>
      </ix-dropdown>
    `);

    const dynamicItem = page.locator('#dynamic-disabled');

    await expect(dynamicItem).not.toHaveAttribute('disabled');

    await dynamicItem.evaluate((element: any) => {
      element.disabled = true;
    });

    await expect(dynamicItem).toHaveAttribute('disabled');

    await dynamicItem.evaluate((element: any) => {
      element.disabled = false;
    });

    await expect(dynamicItem).not.toHaveAttribute('disabled');
  }
);

regressionTest.describe('dropdown transition visibility', () => {
  type VisibilityTestPlacement =
    | 'bottom-start'
    | 'bottom-end'
    | 'top-start'
    | 'top-end'
    | 'left-start'
    | 'left-end'
    | 'right-start'
    | 'right-end';

  function getPlacementSide(placement: VisibilityTestPlacement) {
    return placement.split('-')[0] as 'top' | 'right' | 'bottom' | 'left';
  }

  async function moveTriggerToPlacementEdge(
    page: Page,
    placement: VisibilityTestPlacement
  ) {
    const container = page.locator('#transform-container');

    await container.evaluate((element, targetPlacement) => {
      const trigger = element.querySelector('#transform-trigger')!;
      const clipOffset = 15;

      const containerRect = element.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();

      const scrollBy = {
        top: 0,
        left: 0,
      };

      const side = targetPlacement.split('-')[0];

      switch (side) {
        case 'top':
          scrollBy.top =
            triggerRect.bottom - (containerRect.bottom + clipOffset);
          break;
        case 'bottom':
          scrollBy.top = triggerRect.top - (containerRect.top - clipOffset);
          break;
        case 'left':
          scrollBy.left =
            triggerRect.right - (containerRect.right + clipOffset);
          break;
        case 'right':
          scrollBy.left = triggerRect.left - (containerRect.left - clipOffset);
          break;
      }

      element.scrollBy(scrollBy);
    }, placement);
  }

  async function getTriggerVisibility(page: Page): Promise<{
    containerBottom: number;
    containerLeft: number;
    containerRight: number;
    containerTop: number;
    triggerBottom: number;
    triggerLeft: number;
    triggerRight: number;
    triggerTop: number;
    visibleHeight: number;
    visibleWidth: number;
  }> {
    return page.evaluate(() => {
      const container = document.getElementById('transform-container');
      const trigger = document.getElementById('transform-trigger');

      if (!container || !trigger) {
        throw new Error('Expected transform container and trigger');
      }

      const containerRect = container.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();

      return {
        containerBottom: containerRect.bottom,
        containerLeft: containerRect.left,
        containerRight: containerRect.right,
        containerTop: containerRect.top,
        triggerBottom: triggerRect.bottom,
        triggerLeft: triggerRect.left,
        triggerRight: triggerRect.right,
        triggerTop: triggerRect.top,
        visibleHeight: Math.max(
          0,
          Math.min(triggerRect.bottom, containerRect.bottom) -
            Math.max(triggerRect.top, containerRect.top)
        ),
        visibleWidth: Math.max(
          0,
          Math.min(triggerRect.right, containerRect.right) -
            Math.max(triggerRect.left, containerRect.left)
        ),
      };
    });
  }

  async function expectPlacementAfterScroll(
    page: Page,
    placement: VisibilityTestPlacement
  ) {
    const dropdown = page.locator('#transform-dropdown');
    const side = getPlacementSide(placement);

    await moveTriggerToPlacementEdge(page, placement);

    await expect(async () => {
      const visibility = await getTriggerVisibility(page);

      expect(visibility.visibleWidth).toBeGreaterThan(8);
      expect(visibility.visibleHeight).toBeGreaterThan(8);

      switch (side) {
        case 'top':
          expect(visibility.triggerBottom).toBeGreaterThan(
            visibility.containerBottom
          );
          break;
        case 'bottom':
          expect(visibility.triggerTop).toBeLessThan(visibility.containerTop);
          break;
        case 'left':
          expect(visibility.triggerRight).toBeGreaterThan(
            visibility.containerRight
          );
          break;
        case 'right':
          expect(visibility.triggerLeft).toBeLessThan(visibility.containerLeft);
          break;
      }

      await expect(dropdown).toHaveClass(/show/);
      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        placement
      );
    }).toPass({ timeout: 2000 });
  }

  regressionTest.beforeEach(async ({ mount, page }) => {
    await mount(`
    <style>
      .container {
        position: relative;
        height: 220px;
        width: min(100%, 512px);
        max-width: 100%;
        padding: 16px;
        border: 1px solid #cbd5dc;
      }

      .transform-scroll {
        overflow: auto;
      }

      .content {
        height: 500px;
        min-width: 1920px;
        padding: 640px;
      }

      .manual-dropdown {
        position: fixed;
        top: 0;
        left: 0;
        margin: 0;
      }
    </style>
    <div class="container transform-scroll" id="transform-container">
      <div class="content">
        <ix-button id="transform-trigger" aria-label="Trigger">Hello</ix-button>
      </div>

      <ix-dropdown
        id="transform-dropdown"
        class="manual-dropdown"
        trigger="transform-trigger"
        positioning-strategy="fixed"
        enable-top-layer
      >
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        <ix-dropdown-item label="Item 2"></ix-dropdown-item>
      </ix-dropdown>
    </div>
  `);

    await page.evaluate(() => {
      const transformFrame = document.getElementById('transform-container');
      const transformTrigger = document.getElementById('transform-trigger');
      const manualDropdown = document.getElementById(
        'transform-dropdown'
      ) as HTMLIxDropdownElement | null;

      if (!transformFrame || !transformTrigger || !manualDropdown) {
        throw new Error('Expected transform dropdown test elements');
      }

      const frame = transformFrame;
      const trigger = transformTrigger;
      const dropdown = manualDropdown;

      function scrollTriggerIntoView() {
        trigger.scrollIntoView({
          block: 'center',
          inline: 'center',
        });
      }

      function syncManualDropdown() {
        if (!dropdown.show) {
          return;
        }

        const triggerRect = trigger.getBoundingClientRect();
        const x = Math.round(triggerRect.left);
        const y = Math.round(triggerRect.bottom + 8);

        dropdown.style.top = '0';
        dropdown.style.left = '0';
        dropdown.style.transform = `translate(${x}px, ${y}px)`;
      }

      frame.addEventListener('scroll', syncManualDropdown, {
        passive: true,
      });

      window.addEventListener('resize', syncManualDropdown, {
        passive: true,
      });

      manualDropdown.addEventListener('showChanged', (event: Event) => {
        const customEvent = event as CustomEvent<unknown>;
        if (customEvent.detail) {
          requestAnimationFrame(syncManualDropdown);
        }
      });

      requestAnimationFrame(scrollTriggerIntoView);
    });

    const triggerButton = page.getByLabel('Trigger');
    await expect(triggerButton).toBeVisible();

    const dropdown = page.locator('#transform-dropdown');
    await expect(dropdown).not.toHaveClass(/show/);

    await triggerButton.click();
    await expect(dropdown).toHaveClass(/show/);
  });

  regressionTest(
    'hide dropdown if trigger is not visible anymore',
    async ({ page }) => {
      const container = page.locator('#transform-container');
      const triggerButton = page.getByLabel('Trigger');
      const dropdown = page.locator('#transform-dropdown');

      await container.evaluate((element) => element.scrollTo(0, 0));

      await expect(triggerButton).not.toBeInViewport();
      await expect(dropdown).not.toBeInViewport();
      await expect(dropdown).not.toHaveClass(/show/);
    }
  );

  regressionTest(
    'suppress hide dropdown if trigger is not visible anymore',
    async ({ page }) => {
      const container = page.locator('#transform-container');
      const triggerButton = page.getByLabel('Trigger');
      const dropdown = page.locator('#transform-dropdown');

      await dropdown.evaluate(
        (dropdown: HTMLIxDropdownElement) =>
          (dropdown.suppressTriggerVisibilityCheck = true)
      );

      await container.evaluate((element) => element.scrollTo(0, 0));

      await expect(triggerButton).not.toBeInViewport();
      await expect(dropdown).not.toBeInViewport();
      await expect(dropdown).not.toHaveClass(/show/);
    }
  );

  regressionTest(
    'change placement for partial visibility of trigger element',
    async ({ page }) => {
      await expectPlacementAfterScroll(page, 'top-start');
    }
  );

  regressionTest(
    'change placement to bottom-start for partial trigger visibility',
    async ({ page }) => {
      await expectPlacementAfterScroll(page, 'bottom-start');
    }
  );

  regressionTest(
    'change placement to right-start for partial trigger visibility',
    async ({ page }) => {
      await expectPlacementAfterScroll(page, 'right-start');
    }
  );

  regressionTest(
    'change placement to left-start for partial trigger visibility',
    async ({ page }) => {
      await expectPlacementAfterScroll(page, 'left-start');
    }
  );

  regressionTest(
    'preserve end alignment when changing placement for partial trigger visibility',
    async ({ page }) => {
      const dropdown = page.locator('#transform-dropdown');

      await dropdown.evaluate(
        (element: HTMLIxDropdownElement) => (element.placement = 'bottom-end')
      );

      await expectPlacementAfterScroll(page, 'top-end');
    }
  );
});

regressionTest.describe('trigger visibility check', () => {
  interface PlacementRecorderWindow extends Window {
    readVisiblePlacements?: () => string[];
  }

  /**
   * Records the placement of every frame in which the dropdown is shown,
   * until the placements are read
   */
  async function recordVisiblePlacements(page: Page) {
    await page.evaluate(() => {
      const dropdown = document.querySelector<HTMLElement>('#dropdown');
      if (!dropdown) {
        throw new Error('Expected dropdown');
      }

      const visiblePlacements: string[] = [];
      let isRecording = true;
      (window as PlacementRecorderWindow).readVisiblePlacements = () => {
        isRecording = false;
        return visiblePlacements;
      };

      const record = () => {
        if (dropdown.classList.contains('show')) {
          visiblePlacements.push(
            dropdown.dataset.ixDropdownPlacement ?? 'none'
          );
        }
      };

      // Resize observer callbacks run right before the paint
      new ResizeObserver(record).observe(dropdown);
      const recordFrame = () => {
        record();
        if (isRecording) {
          requestAnimationFrame(recordFrame);
        }
      };
      requestAnimationFrame(recordFrame);
    });
  }

  /**
   * The intersection observer delivers its first entry after the next paint,
   * so a dropdown that is about to move to a fallback placement has done so
   * after a few frames
   */
  async function waitForFrames(page: Page, count = 3) {
    await page.evaluate(async (count) => {
      for (let i = 0; i < count; i++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }, count);
  }

  async function readVisiblePlacements(page: Page) {
    await waitForFrames(page);
    return page.evaluate(() => {
      const read = (window as PlacementRecorderWindow).readVisiblePlacements;
      if (!read) {
        throw new Error('Expected placement recorder');
      }

      return read();
    });
  }

  regressionTest(
    'ignores sub-pixel clipping of the trigger',
    async ({ mount, page }) => {
      await mount(html`
        <style>
          #container {
            width: 99.5px;
            overflow: hidden;
          }

          #trigger {
            width: 100px;
          }
        </style>
        <div id="container">
          <ix-button id="trigger">Trigger</ix-button>
        </div>
        <ix-dropdown id="dropdown" trigger="trigger" placement="bottom-start">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const dropdown = page.locator('#dropdown');
      await expect(dropdown).toHaveAttribute('hydrated');

      await recordVisiblePlacements(page);
      await page.getByRole('button', { name: 'Trigger' }).click();

      await expect(dropdown).toHaveClass(/show/);

      const visiblePlacements = await readVisiblePlacements(page);
      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'bottom-start'
      );
      expect(new Set(visiblePlacements)).toEqual(new Set(['bottom-start']));
    }
  );

  regressionTest(
    'falls back when sub-pixel clipping of the trigger grows past the tolerance',
    async ({ mount, page }) => {
      await mount(html`
        <style>
          #container {
            width: 99.5px;
            overflow: hidden;
          }

          #content {
            width: 200px;
          }

          #trigger {
            width: 100px;
          }
        </style>
        <div id="container">
          <div id="content">
            <ix-button id="trigger">Trigger</ix-button>
          </div>
        </div>
        <ix-dropdown id="dropdown" trigger="trigger" placement="bottom-start">
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const dropdown = page.locator('#dropdown');
      await expect(dropdown).toHaveAttribute('hydrated');

      await page.getByRole('button', { name: 'Trigger' }).click();
      await expect(dropdown).toHaveClass(/show/);
      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'bottom-start'
      );

      // Clip 30px on the left, which crosses no ratio between 0.5 and 1
      await page.locator('#container').evaluate((container) => {
        container.scrollLeft = 30;
      });

      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'right-start'
      );
    }
  );

  regressionTest(
    'falls back when clipping on two axes grows past the tolerance',
    async ({ mount, page }) => {
      await mount(html`
        <style>
          #container {
            width: 99.25px;
            height: 99.25px;
            overflow: hidden;
          }

          #content {
            width: 200px;
            height: 200px;
          }

          #trigger {
            display: block;
            box-sizing: border-box;
            width: 100px;
            height: 100px;
            border: 0;
            padding: 0;
          }
        </style>
        <div id="container">
          <div id="content">
            <button id="trigger">Trigger</button>
          </div>
        </div>
        <ix-dropdown
          id="dropdown"
          trigger="trigger"
          placement="bottom-start"
          suppress-automatic-placement
        >
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const dropdown = page.locator('#dropdown');
      await expect(dropdown).toHaveAttribute('hydrated');

      await page.getByRole('button', { name: 'Trigger' }).click();
      await expect(dropdown).toHaveClass(/show/);
      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'bottom-start'
      );

      // The area ratio already starts below the per-axis tolerance ratios, and
      // clipping 30px more on the left crosses no further ratio
      await page.locator('#container').evaluate((container) => {
        container.scrollLeft = 30;
      });

      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'right-start'
      );
    }
  );

  regressionTest(
    'falls back when a resized trigger is clipped past the tolerance',
    async ({ mount, page }) => {
      await mount(html`
        <style>
          #container {
            width: 99.5px;
            height: 40px;
            overflow: hidden;
          }

          #content {
            width: 300px;
            height: 40px;
          }

          #trigger {
            display: block;
            box-sizing: border-box;
            width: 100px;
            height: 40px;
            border: 0;
            padding: 0;
          }
        </style>
        <div id="container">
          <div id="content">
            <button id="trigger">Trigger</button>
          </div>
        </div>
        <ix-dropdown
          id="dropdown"
          trigger="trigger"
          placement="bottom-start"
          suppress-automatic-placement
        >
          <ix-dropdown-item label="Item 1"></ix-dropdown-item>
        </ix-dropdown>
      `);

      const dropdown = page.locator('#dropdown');
      await expect(dropdown).toHaveAttribute('hydrated');

      await page.getByRole('button', { name: 'Trigger' }).click();
      await expect(dropdown).toHaveClass(/show/);

      await page.locator('#container').evaluate((container) => {
        container.style.width = '199.5px';
      });
      await page
        .getByRole('button', { name: 'Trigger' })
        .evaluate((trigger) => {
          trigger.style.width = '200px';
        });

      // Let the position update react to the resized trigger
      await waitForFrames(page);
      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'bottom-start'
      );

      // 1.5px of a 200px trigger stays above the ratio for a 100px trigger,
      // and a transform triggers neither a scroll nor a resize
      await page.locator('#content').evaluate((content) => {
        content.style.transform = 'translateX(-1.5px)';
      });

      await expect(dropdown).toHaveAttribute(
        'data-ix-dropdown-placement',
        'right-start'
      );
    }
  );
});

const containingBlocks = [
  { name: 'container-type: inline-size', style: 'container-type: inline-size' },
  { name: 'container-type: size', style: 'container-type: size; height: 80px' },
  { name: 'transform', style: 'transform: translateX(0)' },
  { name: 'contain: layout', style: 'contain: layout' },
];

async function expectBelow(dropdown: Locator, trigger: Locator) {
  await expect(async () => {
    const dropdownBox = await dropdown.boundingBox();
    const triggerBox = await trigger.boundingBox();
    if (!dropdownBox || !triggerBox) {
      throw new Error('Expected bounding boxes');
    }
    expect(Math.round(dropdownBox.x)).toBe(Math.round(triggerBox.x));
    expect(Math.round(dropdownBox.y)).toBe(
      Math.round(triggerBox.y + triggerBox.height)
    );
  }).toPass({ timeout: 2000 });
}

regressionTest.describe(
  'inside a containing block for fixed descendants',
  () => {
    for (const { name, style } of containingBlocks) {
      for (const topLayer of [false, true]) {
        // The top layer renders a positioned `<dialog>` inside the host, so
        // that element is measured instead of the host.
        const topLayerAttribute = topLayer ? 'enable-top-layer' : '';
        const panel = (dropdown: Locator) =>
          topLayer ? dropdown.locator('dialog') : dropdown;

        regressionTest.describe(topLayer ? `${name} (top layer)` : name, () => {
          regressionTest(
            'ix-dropdown opens at its trigger',
            async ({ mount, page }) => {
              await mount(html`
                <div style="height: 300px"></div>
                <div
                  id="container"
                  style="margin-left: 400px; width: 320px; ${style}"
                >
                  <ix-button id="trigger">Open</ix-button>
                  <ix-dropdown
                    id="dropdown"
                    trigger="trigger"
                    ${topLayerAttribute}
                  >
                    <ix-dropdown-item label="Item 1"></ix-dropdown-item>
                  </ix-dropdown>
                </div>
              `);

              await expect(page.locator('#dropdown')).toHaveAttribute(
                'hydrated'
              );
              const trigger = page.getByRole('button', { name: 'Open' });
              await trigger.click();

              const dropdown = panel(page.locator('#dropdown'));
              await expect(dropdown).toBeVisible();
              await expectBelow(dropdown, trigger);
            }
          );

          regressionTest(
            'ix-dropdown-button opens at its trigger',
            async ({ mount, page }) => {
              await mount(html`
                <div style="height: 300px"></div>
                <div
                  id="container"
                  style="margin-left: 400px; width: 320px; ${style}"
                >
                  <ix-dropdown-button
                    id="button"
                    label="Open"
                    ${topLayerAttribute}
                  >
                    <ix-dropdown-item label="Item 1"></ix-dropdown-item>
                    <ix-dropdown-item label="Item 2"></ix-dropdown-item>
                  </ix-dropdown-button>
                </div>
              `);

              await expect(page.locator('#button')).toHaveAttribute('hydrated');
              const trigger = page.getByRole('button', { name: 'Open' });
              await trigger.click();

              const dropdown = panel(page.locator('#button ix-dropdown'));
              await expect(dropdown).toBeVisible();
              await expectBelow(dropdown, trigger);
            }
          );

          regressionTest(
            'ix-select opens at its field',
            async ({ mount, page }) => {
              await mount(html`
                <div style="height: 300px"></div>
                <div
                  id="container"
                  style="margin-left: 400px; width: 320px; ${style}"
                >
                  <ix-select
                    id="select"
                    label="Device"
                    value="a"
                    ${topLayerAttribute}
                  >
                    <ix-select-item value="a" label="Pump A"></ix-select-item>
                    <ix-select-item value="b" label="Pump B"></ix-select-item>
                  </ix-select>
                </div>
              `);

              await expect(page.locator('#select')).toHaveAttribute('hydrated');
              const field = page.locator('#select').getByRole('combobox');
              await field.click();

              const dropdown = panel(page.locator('#select ix-dropdown'));
              await expect(dropdown).toBeVisible();
              await expectBelow(dropdown, page.locator('#select .select'));
            }
          );
        });
      }
    }
  }
);
