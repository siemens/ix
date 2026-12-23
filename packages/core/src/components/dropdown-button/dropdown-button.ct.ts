/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { iconCheckboxes, iconRocket } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

regressionTest(
  'keeps name and description references on the interactive host',
  async ({ mount, page }) => {
    await mount(`
    <span id="actions-label">File actions</span>
    <ix-dropdown-button label="Actions" aria-labelledby="actions-label" aria-describedby="actions-help" aria-controls="actions-panel">
      <ix-dropdown-item label="Edit"></ix-dropdown-item>
    </ix-dropdown-button>
    <span id="actions-help">Choose an action</span>
    <div id="actions-panel"></div>
  `);
    const host = page.locator('ix-dropdown-button');
    await expect(host).toHaveAttribute('hydrated');
    await expect(host).toHaveAccessibleName('File actions');
    await expect(host).toHaveAccessibleDescription('Choose an action');
    await host.click();
    await expect(host).toHaveAttribute('aria-expanded', 'true');
    await expect(host).toHaveAttribute('aria-controls', 'actions-panel');
    await expect(host).toHaveAccessibleDescription('Choose an action');
  }
);

regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
  await mount(`
      <ix-dropdown-button label="Actions">
        <ix-dropdown-item label="Edit"></ix-dropdown-item>
        <ix-dropdown-item label="Delete"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

  await expect(page.locator('ix-dropdown-button')).toHaveAttribute('hydrated');

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest(
  'renders labeled and icon-only variants',
  async ({ mount, page }) => {
    await mount(
      `
      <ix-dropdown-button id="labeled-button" label="Actions">
        <ix-dropdown-item label="Edit"></ix-dropdown-item>
      </ix-dropdown-button>
      <ix-dropdown-button
        id="icon-button"
        icon="rocket"
        aria-label-dropdown-button="Launch actions"
      >
        <ix-dropdown-item label="Launch"></ix-dropdown-item>
      </ix-dropdown-button>
    `,
      { icons: { iconRocket } }
    );

    const labeledButton = page.locator('#labeled-button');
    const iconButton = page.locator('#icon-button');

    await expect(labeledButton).toHaveAttribute('hydrated');
    await expect(labeledButton).toBeVisible();
    await expect(labeledButton).toHaveAccessibleName('Actions');
    await expect(labeledButton.locator('ix-button')).toHaveAttribute(
      'hydrated'
    );

    await expect(iconButton).toHaveAttribute('hydrated');
    await expect(iconButton).toBeVisible();
    await expect(iconButton).toHaveAccessibleName('Launch actions');
    await expect(iconButton.locator('ix-icon-button')).toHaveAttribute(
      'hydrated'
    );
  }
);

regressionTest(
  'uses the expected accessible-label precedence',
  async ({ mount, page }) => {
    await mount(`
    <ix-dropdown-button
      id="host-label"
      aria-label="Host label"
      aria-label-dropdown-button="Dropdown button label"
      label="Visible label"
    >
      <ix-dropdown-item label="Item"></ix-dropdown-item>
    </ix-dropdown-button>
    <ix-dropdown-button
      id="dropdown-button-label"
      aria-label-dropdown-button="Dropdown button label"
      label="Visible label"
    >
      <ix-dropdown-item label="Item"></ix-dropdown-item>
    </ix-dropdown-button>
    <ix-dropdown-button id="visible-label" label="Visible label">
      <ix-dropdown-item label="Item"></ix-dropdown-item>
    </ix-dropdown-button>
    <ix-dropdown-button
      id="empty-host-label"
      aria-label=""
      label="Visible label"
    >
      <ix-dropdown-item label="Item"></ix-dropdown-item>
    </ix-dropdown-button>
    <ix-dropdown-button
      id="empty-dropdown-button-label"
      aria-label-dropdown-button=""
      label="Visible label"
    >
      <ix-dropdown-item label="Item"></ix-dropdown-item>
    </ix-dropdown-button>
  `);

    await expect(page.locator('#host-label')).toHaveAccessibleName(
      'Host label'
    );
    await expect(page.locator('#dropdown-button-label')).toHaveAccessibleName(
      'Dropdown button label'
    );
    await expect(page.locator('#visible-label')).toHaveAccessibleName(
      'Visible label'
    );
    await expect(page.locator('#empty-host-label')).toHaveAccessibleName(
      'Visible label'
    );
    await expect(
      page.locator('#empty-dropdown-button-label')
    ).toHaveAccessibleName('Visible label');
  }
);

regressionTest('keeps focus on the host button', async ({ mount, page }) => {
  await mount(`
    <button>Before</button>
    <ix-dropdown-button label="Actions">
      <ix-dropdown-item label="Item"></ix-dropdown-item>
    </ix-dropdown-button>
    <button>After</button>
  `);

  const dropdownButton = page.locator('ix-dropdown-button');
  await expect(dropdownButton).toHaveAttribute('hydrated');

  await page.getByRole('button', { name: 'Before' }).focus();
  await page.keyboard.press('Tab');

  await expect(dropdownButton).toHaveAttribute('tabindex', '0');
  await expect(dropdownButton).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
});

regressionTest('makes nested controls inert', async ({ mount, page }) => {
  await mount(
    `
      <ix-dropdown-button id="labeled-button" label="Actions">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
      <ix-dropdown-button
        id="icon-button"
        icon="rocket"
        aria-label-dropdown-button="Launch actions"
      >
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `,
    { icons: { iconRocket } }
  );

  await expect(
    page.locator('#labeled-button').locator('ix-button')
  ).toHaveAttribute('inert', '');
  await expect(
    page.locator('#icon-button').locator('ix-icon-button')
  ).toHaveAttribute('inert', '');
});

regressionTest(
  'shows hover and active colors on the nested button',
  async ({ mount, page }) => {
    await mount(
      `
      <ix-dropdown-button id="labeled-button" label="Actions">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
      <ix-dropdown-button
        id="icon-button"
        variant="subtle-primary"
        icon="rocket"
        aria-label-dropdown-button="Launch actions"
      >
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `,
      { icons: { iconRocket } }
    );

    const cases = [
      { id: '#labeled-button', inner: 'ix-button', variant: 'primary' },
      {
        id: '#icon-button',
        inner: 'ix-icon-button',
        variant: 'subtle-primary',
      },
    ];

    for (const { id, inner, variant } of cases) {
      const host = page.locator(id);
      const button = host.locator(`${inner} button`);
      await expect(host).toHaveAttribute('hydrated');

      const stateBackground = (state: string) =>
        button.evaluate((element, name) => {
          const probe = document.createElement('div');
          probe.style.backgroundColor = getComputedStyle(element)
            .getPropertyValue(name)
            .trim();
          document.body.append(probe);
          const color = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return color;
        }, `--ix-button--background--${variant}--${state}`);

      const hoverBackground = await stateBackground('hover');
      const activeBackground = await stateBackground('active');

      await host.hover();
      await expect(button).toHaveCSS('background-color', hoverBackground);

      await page.mouse.down();
      await expect(button).toHaveCSS('background-color', activeBackground);
      await page.mouse.up();
      await page.keyboard.press('Escape');
      await page.mouse.move(0, 0);
    }
  }
);

regressionTest(
  'hides decorative icons from assistive technology',
  async ({ mount, page }) => {
    await mount(
      `
      <ix-dropdown-button id="button-with-icons" icon="rocket" label="Actions">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `,
      { icons: { iconRocket } }
    );

    const decorativeIcons = page
      .locator('#button-with-icons')
      .locator('.content > ix-icon');
    await expect(decorativeIcons).toHaveCount(2);
    await expect(decorativeIcons.nth(0)).toHaveAttribute('aria-hidden', 'true');
    await expect(decorativeIcons.nth(1)).toHaveAttribute('aria-hidden', 'true');
  }
);

regressionTest(
  'uses the computed trigger label as the menu accessible name',
  async ({ mount, page }) => {
    await mount(`
    <ix-dropdown-button
      aria-label-dropdown-button="Available actions"
      label="Actions"
    >
      <ix-dropdown-item label="Edit"></ix-dropdown-item>
    </ix-dropdown-button>
  `);

    await page.locator('ix-dropdown-button').click();
    await expect(
      page.getByRole('menu', { name: 'Available actions' })
    ).toBeVisible();
  }
);

regressionTest(
  'uses a stable menu name when the trigger uses a state-based fallback',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="">
        <ix-dropdown-item label="Edit"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await dropdownButton.click();
    await expect(page.getByRole('menu', { name: 'Menu' })).toBeVisible();
  }
);

regressionTest(
  'uses the open state as accessible name when label is empty',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="">
        <ix-dropdown-item label="Test"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const button = page.locator('ix-dropdown-button');
    await expect(button).toHaveAttribute('aria-label', 'Open dropdown');
    await expect(button).toHaveAccessibleName('Open dropdown');

    await button.click();
    await expect(button).toHaveAttribute('aria-label', 'Close dropdown');
    await expect(button).toHaveAccessibleName('Close dropdown');
  }
);

regressionTest('opens and closes the dropdown', async ({ mount, page }) => {
  await mount(`
    <ix-dropdown-button label="Open">
      <ix-dropdown-item label="Test"></ix-dropdown-item>
    </ix-dropdown-button>
  `);

  const dropdownButton = page.locator('ix-dropdown-button');
  await expect(dropdownButton).toHaveAttribute('hydrated');
  await expect(dropdownButton.locator('ix-button button')).toHaveAttribute(
    'aria-hidden',
    'true'
  );
  await expect(dropdownButton.locator('ix-button button')).toHaveAttribute(
    'inert',
    ''
  );

  await dropdownButton.click();
  const item = page.getByRole('menuitem', { name: 'Test' });
  await expect(item).toBeVisible();

  await item.click();
  await expect(item).not.toBeVisible();
});

for (const key of ['Enter', 'Space']) {
  regressionTest(
    `opens an icon-only dropdown with ${key}`,
    async ({ mount, page }) => {
      await mount(
        `
          <button>Before</button>
          <ix-dropdown-button
            label=""
            icon="checkboxes"
          >
            <ix-dropdown-item label="Item"></ix-dropdown-item>
          </ix-dropdown-button>
        `,
        { icons: { iconCheckboxes } }
      );

      const dropdownButton = page.locator('ix-dropdown-button');
      await expect(dropdownButton).toHaveAttribute('hydrated');

      await page.getByRole('button', { name: 'Before' }).focus();
      await page.keyboard.press('Tab');
      await expect(dropdownButton).toBeFocused();

      await page.keyboard.press(key);

      await expect(dropdownButton.locator('ix-dropdown')).toBeVisible();
      await expect(dropdownButton).toHaveAttribute('aria-expanded', 'true');
    }
  );
}

regressionTest(
  'exposes one named button for an icon-only dropdown',
  async ({ makeAxeBuilder, mount, page }) => {
    await mount(
      `
        <ix-dropdown-button
          label=""
          icon="checkboxes"
        >
          <ix-dropdown-item label="Item"></ix-dropdown-item>
        </ix-dropdown-button>
      `,
      { icons: { iconCheckboxes } }
    );

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('hydrated');
    await dropdownButton.evaluate(
      (element: HTMLIxDropdownButtonElement) =>
        (element.ariaLabelDropdownButton = 'Actions')
    );
    await expect(dropdownButton).toHaveAccessibleName('Actions');
    await expect(page.getByRole('button', { name: 'Actions' })).toHaveCount(1);
    await expect(
      dropdownButton.locator('ix-icon-button').locator('button')
    ).toHaveAttribute('aria-hidden', 'true');
    await expect(
      dropdownButton.locator('ix-icon-button').locator('button')
    ).toHaveAttribute('inert', '');

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  }
);

regressionTest(
  'updates the default accessible name for an icon-only dropdown',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('aria-label', 'Open dropdown');

    await dropdownButton.click();

    await expect(dropdownButton).toHaveAttribute(
      'aria-label',
      'Close dropdown'
    );
  }
);

regressionTest(
  'keeps an explicit aria-label that matches the default label',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('aria-label', 'Open dropdown');

    await dropdownButton.evaluate((element) => {
      element.setAttribute('aria-label', 'Open dropdown');
    });
    await dropdownButton.click();

    await expect(dropdownButton).toHaveAttribute('aria-label', 'Open dropdown');
  }
);

regressionTest(
  'keeps the generated accessible name dynamic after reconnection',
  async ({ mount, page }) => {
    await mount(`
      <div>
        <ix-dropdown-button label="">
          <ix-dropdown-item label="Item"></ix-dropdown-item>
        </ix-dropdown-button>
      </div>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('aria-label', 'Open dropdown');
    await dropdownButton.evaluate((element) => {
      const parent = element.parentElement;
      element.remove();
      parent?.append(element);
    });
    await dropdownButton.click();

    await expect(dropdownButton).toHaveAttribute(
      'aria-label',
      'Close dropdown'
    );
  }
);

regressionTest(
  'uses the fallback label for blank host aria-label values',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="" aria-label="   ">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('hydrated');
    await expect(dropdownButton).toHaveAttribute('aria-label', 'Open dropdown');

    for (const ariaLabel of ['', '   ']) {
      await dropdownButton.evaluate((element, value) => {
        element.setAttribute('aria-label', value);
      }, ariaLabel);
      await expect(dropdownButton).toHaveAttribute(
        'aria-label',
        'Open dropdown'
      );
    }

    await dropdownButton.click();
    await expect(dropdownButton).toHaveAttribute(
      'aria-label',
      'Close dropdown'
    );
  }
);

regressionTest(
  'uses custom button-label slot text as the accessible name',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="Temporary">
        <span slot="button-label">Select month</span>
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('hydrated');
    await dropdownButton.evaluate(
      (element: HTMLIxDropdownButtonElement) => (element.label = null)
    );

    await expect(dropdownButton).toHaveAccessibleName('Select month');
    await dropdownButton
      .locator('[slot="button-label"]')
      .evaluate((element) => {
        element.textContent = 'Select year';
      });
    await expect(dropdownButton).toHaveAccessibleName('Select year');
  }
);

regressionTest(
  'ignores nested button-label slot assignments',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="Temporary">
        <div><span slot="button-label">Nested label</span></div>
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveAttribute('hydrated');
    await dropdownButton.evaluate(
      (element: HTMLIxDropdownButtonElement) => (element.label = null)
    );

    await expect(dropdownButton).toHaveAccessibleName('Open dropdown');
  }
);

regressionTest(
  'uses the fallback for a whitespace-only configured aria label',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await dropdownButton.evaluate(
      (element: HTMLIxDropdownButtonElement) =>
        (element.ariaLabelDropdownButton = '   ')
    );

    await expect(dropdownButton).toHaveAccessibleName('Open dropdown');
  }
);

regressionTest(
  'treats a whitespace-only label as icon-only',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-button label="   ">
        <ix-dropdown-item label="Item"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dropdownButton = page.locator('ix-dropdown-button');
    await expect(dropdownButton).toHaveClass(/\bicon-only\b/);
    await expect(dropdownButton.locator('ix-icon-button')).toHaveCount(1);
    await expect(dropdownButton).toHaveAccessibleName('Open dropdown');
  }
);

regressionTest(
  'labeled leading icon and chevron are 20px',
  async ({ mount, page }) => {
    await mount(
      `
      <ix-dropdown-button label="Open" icon="checkboxes">
        <ix-dropdown-item label="Test"></ix-dropdown-item>
      </ix-dropdown-button>
      `,
      { icons: { iconCheckboxes } }
    );

    const button = page.locator('ix-dropdown-button');
    await expect(button).toHaveAttribute('hydrated');
    await expect(button.locator('ix-icon.dropdown-icon')).toHaveClass(
      /size-20/
    );
    await expect(
      button.locator(
        '.content > ix-icon[aria-hidden="true"]:not(.dropdown-icon)'
      )
    ).toHaveClass(/size-20/);
  }
);

regressionTest(
  'icon-only uses a 32px host and 20px glyph',
  async ({ mount, page }) => {
    await mount(
      `
      <ix-dropdown-button icon="checkboxes">
        <ix-dropdown-item label="Test"></ix-dropdown-item>
      </ix-dropdown-button>
      `,
      { icons: { iconCheckboxes } }
    );

    const iconButton = page.locator('ix-dropdown-button ix-icon-button');
    await expect(iconButton).toHaveAttribute('hydrated');
    await expect(iconButton).toHaveClass(/btn-icon-32/);
    await expect(iconButton.locator('ix-icon')).toHaveClass(/size-20/);
  }
);

regressionTest(
  'icon-only renders the dropdown indicator in the button color',
  async ({ mount, page }) => {
    await mount(
      `
      <ix-dropdown-button icon="checkboxes" variant="danger-primary">
        <ix-dropdown-item label="Test"></ix-dropdown-item>
      </ix-dropdown-button>
      `,
      { icons: { iconCheckboxes } }
    );

    const iconButton = page.locator('ix-dropdown-button ix-icon-button');
    const button = iconButton.locator('button');
    const indicator = button.locator('.dropdown-indicator');
    await expect(indicator).toBeAttached();

    const buttonColor = await button.evaluate(
      (el) => getComputedStyle(el).color
    );
    await expect(indicator).toHaveCSS('border-bottom-color', buttonColor);

    const buttonBox = await iconButton.boundingBox();
    const indicatorBox = await indicator.boundingBox();
    if (!buttonBox || !indicatorBox) {
      throw new Error('Expected icon button and indicator to be rendered');
    }
    expect(indicatorBox.x + indicatorBox.width).toBeLessThanOrEqual(
      buttonBox.x + buttonBox.width
    );
    expect(indicatorBox.y + indicatorBox.height).toBeLessThanOrEqual(
      buttonBox.y + buttonBox.height
    );
    expect(indicatorBox.x).toBeGreaterThan(buttonBox.x + buttonBox.width / 2);
    expect(indicatorBox.y).toBeGreaterThan(buttonBox.y + buttonBox.height / 2);
  }
);

regressionTest('close behavior - outside', async ({ mount, page }) => {
  await mount(`
  <ix-dropdown-button close-behavior="outside" label="Open">
    <ix-dropdown-item label="Test"></ix-dropdown-item>
  </ix-dropdown-button>
  `);

  await page.locator('ix-dropdown-button').click();
  const item = page.locator('ix-dropdown-item');
  await expect(item).toBeVisible();

  await item.click();
  await expect(item).toBeVisible();
});

regressionTest('submenu', async ({ mount, page }) => {
  await mount(`
    <ix-dropdown-button close-behavior="outside" label="Open">
      <ix-dropdown-item label="Test" id="submenu"></ix-dropdown-item>
    </ix-dropdown-button>
    <ix-dropdown close-behavior="outside" trigger="submenu">
      <ix-dropdown-item label="Subitem"></ix-dropdown-item>
    </ix-dropdown>
  `);

  await page.locator('ix-dropdown-button').click();
  const item = page.locator('ix-dropdown-item').first();
  await item.click();
  const subItem = page.locator('ix-dropdown-item').last();
  await subItem.click();

  await expect(subItem).toBeVisible();
});

regressionTest(
  'should reflect aria-disabled on disabled dropdown button',
  async ({ page, mount }) => {
    await mount(`
    <ix-dropdown-button id="disabled-button" label="Disabled" disabled>
      <ix-dropdown-item label="Item 1"></ix-dropdown-item>
    </ix-dropdown-button>
    <ix-dropdown-button id="enabled-button" label="Enabled">
      <ix-dropdown-item label="Item 1"></ix-dropdown-item>
    </ix-dropdown-button>
  `);

    const disabledButton = page.locator('#disabled-button');
    const enabledButton = page.locator('#enabled-button');

    await expect(disabledButton).toHaveAttribute('aria-disabled', 'true');
    await expect(enabledButton).toHaveAttribute('aria-disabled', 'false');
  }
);

regressionTest(
  'should reflect disabled attribute in DOM when changed dynamically',
  async ({ page, mount }) => {
    await mount(`
      <ix-dropdown-button id="dynamic-disabled" label="Dynamic Disabled">
        <ix-dropdown-item label="Item 1"></ix-dropdown-item>
      </ix-dropdown-button>
    `);

    const dynamicButton = page.locator('#dynamic-disabled');

    await expect(dynamicButton).not.toHaveAttribute('disabled');

    await dynamicButton.evaluate((element: any) => {
      element.disabled = true;
    });
    await expect(dynamicButton).toHaveAttribute('disabled');

    await dynamicButton.evaluate((element: any) => {
      element.disabled = false;
    });
    await expect(dynamicButton).not.toHaveAttribute('disabled');
  }
);

regressionTest(
  'should not render focus outline on trigger while dropdown is expanded',
  async ({ page, mount }) => {
    await mount(`
    <ix-dropdown-button label="Open">
      <ix-dropdown-item id="item-1" label="Test1"></ix-dropdown-item>
      <ix-dropdown-item id="item-2" label="Test2"></ix-dropdown-item>
    </ix-dropdown-button>
  `);

    const button = page.locator('ix-dropdown-button');
    await expect(button).toHaveAttribute('hydrated');

    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();

    await expect(button).not.toHaveCSS('outline-style', 'none');

    await page.keyboard.press('Enter');

    const dropdown = button.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button.locator('ix-button')).toHaveClass(/\bactive\b/);

    await expect(button).toHaveCSS('outline-style', 'none');
  }
);

regressionTest(
  'handle visible focus in combination with aria-activedescendant',
  async ({ page, mount }) => {
    await mount(`
    <ix-dropdown-button label="Open">
      <ix-dropdown-item id="acc-1" label="Test1"></ix-dropdown-item>
      <ix-dropdown-item id="acc-2" label="Test2"></ix-dropdown-item>
      <ix-dropdown-item id="acc-3" label="Test3"></ix-dropdown-item>
    </ix-dropdown-button>
  `);
    const button = page.locator('ix-dropdown-button');
    const item2 = page.locator('#acc-2');

    const $onClickItem2 = item2.evaluateHandle(
      (el) =>
        new Promise<void>((resolve) => {
          el.addEventListener('click', () => resolve());
        })
    );

    await expect(button).toHaveAttribute('hydrated');

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');

    const dropdown = button.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    await expect(button).toHaveAttribute('aria-activedescendant', 'acc-1');

    await page.keyboard.press('ArrowDown');
    await expect(button).toHaveAttribute('aria-activedescendant', 'acc-2');

    await page.keyboard.press('Enter');

    await $onClickItem2;
    await expect(dropdown).not.toBeVisible();
  }
);

regressionTest(
  'roving-tabindex navigation moves DOM focus without aria-activedescendant',
  async ({ page, mount, makeAxeBuilder }) => {
    await mount(`
    <ix-dropdown-button label="Open" navigation-mode="roving-tabindex">
      <ix-dropdown-item id="rov-1" label="Test1"></ix-dropdown-item>
      <ix-dropdown-item id="rov-2" label="Test2"></ix-dropdown-item>
      <ix-dropdown-item id="rov-3" label="Test3"></ix-dropdown-item>
    </ix-dropdown-button>
  `);
    const button = page.locator('ix-dropdown-button');
    const item1 = page.locator('#rov-1');
    const item2 = page.locator('#rov-2');

    const $onClickItem2 = item2.evaluateHandle(
      (el) =>
        new Promise<void>((resolve) => {
          el.addEventListener('click', () => resolve());
        })
    );

    await expect(button).toHaveAttribute('hydrated');

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');

    const dropdown = button.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    await expect(item1).toBeFocused();
    await expect(item1).toHaveAttribute('tabindex', '0');
    await expect(button).not.toHaveAttribute('aria-activedescendant');

    const accessibilityScanResults = await makeAxeBuilder()
      .include('ix-dropdown-item')
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    await page.keyboard.press('ArrowDown');
    await expect(item2).toBeFocused();
    await expect(item2).toHaveAttribute('tabindex', '0');
    await expect(item1).toHaveAttribute('tabindex', '-1');

    await page.keyboard.press('Enter');

    await $onClickItem2;
    await expect(dropdown).not.toBeVisible();
  }
);

regressionTest(
  'roving-tabindex closes on Tab and moves focus past the dropdown button',
  async ({ page, mount, makeAxeBuilder }) => {
    await mount(`
      <button id="before">Before</button>
      <ix-dropdown-button label="Open" navigation-mode="roving-tabindex">
        <ix-dropdown-item id="tab-1" label="Test1"></ix-dropdown-item>
        <ix-dropdown-item id="tab-2" label="Test2"></ix-dropdown-item>
      </ix-dropdown-button>
      <button id="after">After</button>
    `);
    const button = page.locator('ix-dropdown-button');
    const dropdown = button.locator('ix-dropdown');
    const item1 = page.locator('#tab-1');
    const after = page.locator('#after');

    await expect(button).toHaveAttribute('hydrated');
    await button.focus();
    await page.keyboard.press('ArrowDown');
    await expect(item1).toBeFocused();

    const accessibilityScanResults = await makeAxeBuilder()
      .include('ix-dropdown-item')
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    await page.keyboard.press('Tab');

    await expect(dropdown).not.toBeVisible();
    await expect(after).toBeFocused();
  }
);

regressionTest(
  'updates the open dropdown when navigation mode changes',
  async ({ page, mount }) => {
    await mount(`
      <ix-dropdown-button label="Open">
        <ix-dropdown-item id="dynamic-1" label="Test1"></ix-dropdown-item>
        <ix-dropdown-item id="dynamic-2" label="Test2"></ix-dropdown-item>
      </ix-dropdown-button>
    `);
    const button = page.locator('ix-dropdown-button');
    const item1 = page.locator('#dynamic-1');

    await expect(button).toHaveAttribute('hydrated');
    await button.focus();
    await page.keyboard.press('ArrowDown');
    await expect(button).toHaveAttribute('aria-activedescendant', 'dynamic-1');

    await button.evaluate(
      (element: HTMLIxDropdownButtonElement) =>
        (element.navigationMode = 'roving-tabindex')
    );

    await expect(item1).toBeFocused();
    await expect(button).not.toHaveAttribute('aria-activedescendant');

    await button.evaluate(
      (element: HTMLIxDropdownButtonElement) =>
        (element.navigationMode = 'active-descendant')
    );

    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-activedescendant', 'dynamic-1');
  }
);
