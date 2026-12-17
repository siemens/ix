/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import {
  expectAccessibleNode,
  expectFormValue,
  preventFormSubmission,
  regressionTest,
  test,
} from '@utils/test';
import { selectController } from './select-controller';

test('server renders a labelled select without browser observers', async () => {
  const { renderToString } = await import('@siemens/ix/hydrate');
  const result = await renderToString(
    `<ix-select label="Country" aria-describedby="help">
      <ix-select-item value="de" label="Germany"></ix-select-item>
    </ix-select><span id="help">Choose a country</span>`,
    { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom' }
  );
  expect(result.diagnostics).toEqual([]);
  expect(result.html).toMatch(/<ix-select [^>]*aria-describedby="help"/);
});

regressionTest(
  'combines external references with the current field message',
  async ({ mount, page }) => {
    await mount(`
    <span id="country-label">Billing country</span>
    <ix-select id="country" label="Country" aria-labelledby="country-label" aria-describedby="country-tip"
      helper-text="Choose a country" invalid-text="Country is required">
      <ix-select-item value="de" label="Germany"></ix-select-item>
    </ix-select>
    <ix-tooltip id="country-tip" for="#country">Used for tax</ix-tooltip>
  `);
    const host = page.locator('ix-select');
    await expect(host).toHaveAttribute('hydrated');
    await expect(host).not.toHaveAttribute('aria-labelledby');
    await expect(host).not.toHaveAttribute('aria-describedby');
    const control = (name: string, description: string) =>
      expectAccessibleNode(page, { role: 'combobox', name, description });
    await control('Billing country', 'Used for tax Choose a country');
    await host.evaluate((el) => el.classList.add('ix-invalid'));
    await control('Billing country', 'Used for tax Country is required');
    await host.evaluate((el) => {
      el.classList.remove('ix-invalid');
      el.removeAttribute('aria-describedby');
      el.removeAttribute('aria-labelledby');
    });
    await control('Country', 'Choose a country');
  }
);

regressionTest(
  'updates the accessible option without losing the combobox state',
  async ({ mount, page }) => {
    await mount(`
    <span id="region">Federal Republic of Germany</span>
    <span id="note">EU member</span>
    <ix-select label="Country" aria-label="Shipping country" aria-controls="region" aria-activedescendant="note" aria-owns="region">
      <ix-select-item value="de" label="Germany" aria-label="Deutschland"
        aria-labelledby="region" aria-describedby="note"></ix-select-item>
    </ix-select>
  `);
    const input = page.getByRole('combobox');
    await expect(input).toHaveAccessibleName('Shipping country');
    await expect(input).toHaveAttribute('aria-controls', /-proxy-listbox$/);
    await expect(input).not.toHaveAttribute('aria-activedescendant', 'note');
    for (const name of [
      'aria-controls',
      'aria-activedescendant',
      'aria-owns',
    ]) {
      await expect(page.locator('ix-select')).not.toHaveAttribute(name);
    }
    await expect(input).not.toHaveAttribute('aria-owns', 'region');
    await page
      .locator('ix-select')
      .evaluate((host) => host.removeAttribute('aria-label'));
    await expect(input).toHaveAccessibleName('Country');
    await input.click();
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    const option = page.getByRole('option');
    await expectAccessibleNode(page, {
      role: 'option',
      name: 'Federal Republic of Germany',
      description: 'EU member',
    });
    const item = page.locator('ix-select-item[value="de"]');
    const original = await option.elementHandle();
    await page
      .locator('ix-select')
      .evaluate((el) => el.setAttribute('aria-label', 'Destination'));
    await expect(input).toHaveAccessibleName('Destination');
    expect(
      await option.evaluate((el, previous) => el === previous, original)
    ).toBe(true);
    await item.evaluate((el) => el.removeAttribute('aria-labelledby'));
    await expectAccessibleNode(page, {
      role: 'option',
      name: 'Deutschland',
      description: 'EU member',
    });
    await item.evaluate((el) => el.setAttribute('aria-label', 'Germany (DE)'));
    await expect(option).toHaveAccessibleName('Germany (DE)');
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
    await input.press('Enter');
    await expect(input).toHaveValue('Germany');
  }
);

test('a test', async ({ mount, page }) => {
  await mount(`
        <ix-select>
          <ix-select-item value="11" label="Item 1">Test</ix-select-item>
          <ix-select-item value="22" label="Item 2">Test</ix-select-item>
        </ix-select>
    `);

  const item1 = page.getByRole('option', { name: 'Item 1' });
  const item2 = page.getByRole('option', { name: 'Item 2' });

  const select = page.locator('ix-select');

  const ctrl = selectController(select);

  await ctrl.getInputLocator().click();
  await page.keyboard.press('ArrowDown');

  await ctrl.getInputLocator().fill('Item 1');

  await expect(item1).toBeVisible();
  await expect(item2).not.toBeVisible();

  const dropdown = ctrl.getDropdownLocator();
  await expect(dropdown).toBeVisible();

  await item1.click();
  await expect(ctrl.getInputLocator()).toHaveValue('Item 1');
});

test('renders', async ({ mount, page }) => {
  await mount(`
        <ix-select>
          <ix-select-item value="11" label="Item 1">Test</ix-select-item>
          <ix-select-item value="22" label="Item 2">Test</ix-select-item>
        </ix-select>
    `);
  const element = page.locator('ix-select');
  await expect(element).toHaveAttribute('hydrated');

  await page.locator('[data-select-dropdown]').click();

  const dropdown = element.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await expect(page.getByRole('option', { name: 'Item 1' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).toBeVisible();
});

test('does not show a scrollbar caused by the focus proxy', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await mount(`
    <div style="padding-top: 280px; width: 220px;">
      <ix-select hide-list-header>
        <ix-select-item value="1" label="Item 1"></ix-select-item>
        <ix-select-item value="2" label="Item 2"></ix-select-item>
      </ix-select>
    </div>
  `);

  const select = page.locator('ix-select');
  const selectCtrl = selectController(select);

  await selectCtrl.clickDropdownChevron();

  const dropdownGeometry = await selectCtrl
    .getDropdownLocator()
    .evaluate((dropdown) => {
      const proxyList = dropdown.querySelector<HTMLElement>('.proxy-list');

      if (!proxyList) {
        throw new Error('Focus proxy list element not found');
      }

      const dropdownRect = dropdown.getBoundingClientRect();
      const proxyRect = proxyList.getBoundingClientRect();

      return {
        clientHeight: dropdown.clientHeight,
        proxyTop: proxyRect.top - dropdownRect.top,
        scrollHeight: dropdown.scrollHeight,
      };
    });

  expect(dropdownGeometry.proxyTop).toBeGreaterThanOrEqual(0);
  expect(dropdownGeometry.proxyTop).toBeLessThan(32);
  expect(dropdownGeometry.scrollHeight).toBeLessThanOrEqual(
    dropdownGeometry.clientHeight + 1
  );
});

test('does not open the dropdown when disabled', async ({ mount, page }) => {
  await mount(`
    <ix-select disabled>
      <ix-select-item value="11" label="Item 1">Test</ix-select-item>
      <ix-select-item value="22" label="Item 2">Test</ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  const dropdown = select.locator('ix-dropdown');

  await expect(select).toHaveAttribute('hydrated');
  await expect(dropdown).not.toHaveClass(/show/);

  await select.locator('.select').click();

  await expect(dropdown).not.toHaveClass(/show/);
});

test('toggles disabled without dropdown trigger errors', async ({
  mount,
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  await mount(`
    <ix-select>
      <ix-select-item value="11" label="Item 1">Test</ix-select-item>
      <ix-select-item value="22" label="Item 2">Test</ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  const dropdownTrigger = page.locator('[data-select-dropdown]');

  await expect(select).toHaveAttribute('hydrated');
  await expect(dropdownTrigger).toHaveCount(1);

  await select.evaluate((element: HTMLIxSelectElement) => {
    element.disabled = true;
  });
  await expect(dropdownTrigger).toHaveCount(0);

  await select.evaluate((element: HTMLIxSelectElement) => {
    element.disabled = false;
  });
  await expect(dropdownTrigger).toHaveCount(1);

  expect(consoleErrors).toEqual([]);
});

test('does not select an item when ix-select-item is disabled', async ({
  mount,
  page,
  makeAxeBuilder,
}) => {
  await mount(`
    <ix-select>
      <ix-select-item value="11" label="Item 1"></ix-select-item>
      <ix-select-item value="22" label="Item 2" disabled></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await expect(select).toHaveAttribute('hydrated');

  await page.locator('[data-select-dropdown]').click();

  const disabledItem = page.locator('ix-select-item[disabled]');
  await expect(disabledItem).toBeVisible();

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);

  await disabledItem.click({ force: true });

  const ctrl = selectController(select);
  await expect(ctrl.getInputLocator()).toHaveValue('');
  await expect(disabledItem).not.toHaveAttribute('selected', /.*/);
});

test('disabled ix-select-item is excluded from keyboard navigation', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select>
      <ix-select-item value="11" label="Item 1"></ix-select-item>
      <ix-select-item value="22" label="Item 2" disabled></ix-select-item>
      <ix-select-item value="33" label="Item 3"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  const ctrl = selectController(select);

  await ctrl.focusInput();
  await ctrl.arrowDown(true);
  await ctrl.arrowDown();
  await ctrl.pressEnter();

  await expect(ctrl.getInputLocator()).toHaveValue('Item 3');
});

test('does not open the dropdown when readonly', async ({ mount, page }) => {
  await mount(`
    <ix-select readonly>
      <ix-select-item value="11" label="Item 1">Test</ix-select-item>
      <ix-select-item value="22" label="Item 2">Test</ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  const dropdown = select.locator('ix-dropdown');

  await expect(select).toHaveAttribute('hydrated');
  await expect(dropdown).not.toHaveClass(/show/);

  await select.locator('.select').click();

  await expect(dropdown).not.toHaveClass(/show/);
});

test('editable mode', async ({ mount, page }) => {
  await mount(`
        <ix-select editable>
          <ix-select-item value="11" label="Item 1">Test</ix-select-item>
          <ix-select-item value="22" label="Item 2">Test</ix-select-item>
        </ix-select>
    `);
  const element = page.locator('ix-select');
  await expect(element).toHaveAttribute('hydrated');

  await page.locator('[data-select-dropdown]').click();
  await page.getByTestId('input').fill('Not existing');

  const dropdown = element.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await expect(page.getByRole('option', { name: 'Item 1' })).not.toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).not.toBeVisible();

  const add = page.getByRole('option', { name: /Not existing/ });
  await expect(add).toBeVisible();

  await add.click();
  await expect(page.getByTestId('input')).toHaveValue(/Not existing/);
  await page.locator('[data-select-dropdown]').click();

  await expect(page.getByRole('option', { name: 'Item 1' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).toBeVisible();

  const addedItem = page.getByRole('option', { name: /Not existing/ });

  await expect(addedItem).toBeVisible();
});

test('single selection', async ({ mount, page }) => {
  await mount(`
        <ix-select>
          <ix-select-item value="11" label="Item 1">Test</ix-select-item>
          <ix-select-item value="22" label="Item 2">Test</ix-select-item>
        </ix-select>
    `);
  const element = page.locator('ix-select');
  await element.evaluate(
    (select: HTMLIxSelectElement) => (select.value = '22')
  );

  await page.locator('[data-select-dropdown]').click();

  const dropdown = element.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await expect(
    page.locator('ix-select-item').nth(0).locator('ix-icon.checkmark')
  ).not.toBeVisible();
  await expect(
    page.locator('ix-select-item').nth(1).locator('ix-icon.checkmark')
  ).toBeVisible();
});

test('multiple selection', async ({ mount, page }) => {
  await mount(`
        <ix-select mode="multiple">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
          <ix-select-item value="4" label="Item 4">Test</ix-select-item>
        </ix-select>
    `);
  const element = page.locator('ix-select');
  await element.evaluate((select: HTMLIxSelectElement) => (select.value = []));
  await page.locator('[data-select-dropdown]').click();

  const dropdown = element.locator('ix-dropdown');
  const chips = element.locator('.chips');

  await expect(dropdown).toBeVisible();

  const item1 = element.locator('ix-select-item').nth(0);
  const item3 = element.locator('ix-select-item').nth(2);

  await item1.click();
  await item3.click();

  await expect(item1.locator('ix-icon')).toBeVisible();
  await expect(item3.locator('ix-icon')).toBeVisible();

  const chip1 = chips.getByTitle('Item 1');
  const chip3 = chips.getByTitle('Item 3');

  await expect(chip1).toBeVisible();
  await expect(chip3).toBeVisible();
});

test('multiple mode filter reset', async ({ mount, page }) => {
  await mount(`
    <ix-select mode="multiple">
      <ix-select-item value="1" label="Item 1">Test</ix-select-item>
      <ix-select-item value="2" label="Item 2">Test</ix-select-item>
      <ix-select-item value="3" label="Item 3">Test</ix-select-item>
      <ix-select-item value="4" label="Item 4">Test</ix-select-item>
    </ix-select>
  `);
  const element = page.locator('ix-select');

  await page.locator('[data-select-dropdown]').click();
  const dropdown = element.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await element.locator('input').fill('Item 1');

  const item1 = page.getByRole('option', { name: 'Item 1' });
  const item2 = page.getByRole('option', { name: 'Item 2' });
  const item3 = page.getByRole('option', { name: 'Item 3' });
  const item4 = page.getByRole('option', { name: 'Item 4' });

  await expect(item1).toBeVisible();
  await expect(item2).not.toBeVisible();
  await expect(item3).not.toBeVisible();
  await expect(item4).not.toBeVisible();

  await item1.click();

  await expect(element.locator('input')).toHaveValue('');
  await expect(dropdown).toBeVisible();
  await expect(item1).toBeVisible();
  await expect(item2).toBeVisible();
  await expect(item3).toBeVisible();
  await expect(item4).toBeVisible();
  await expect(element.locator('.chips').getByTitle('Item 1')).toBeVisible();
});

test('filter', async ({ mount, page }) => {
  await mount(`
        <ix-select mode="multiple">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="abc" label="abc">Test</ix-select-item>
          <ix-select-item value="4" label="Item 4">Test</ix-select-item>
        </ix-select>
    `);
  const element = page.locator('ix-select');
  await element.evaluate((select: HTMLIxSelectElement) => (select.value = []));

  await page.locator('[data-select-dropdown]').click();
  const dropdown = element.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await element.locator('input').fill('abc');

  const item1 = page.getByRole('option', { name: 'Item 1' });
  const item2 = page.getByRole('option', { name: 'Item 2' });
  const item4 = page.getByRole('option', { name: 'Item 4' });
  const item_abc = page.getByRole('option', { name: 'abc' });

  await expect(item1).not.toBeVisible();
  await expect(item2).not.toBeVisible();
  await expect(item4).not.toBeVisible();
  await expect(item_abc).toBeVisible();
});

test('open filtered dropdown on input arrow down', async ({ mount, page }) => {
  await mount(`
    <ix-select>
      <ix-select-item value="1" label="Item 1">Test</ix-select-item>
      <ix-select-item value="2" label="Item 2">Test</ix-select-item>
    </ix-select>
  `);
  const selectCtrl = selectController(page.locator('ix-select'));

  await selectCtrl.focusInput();
  await page.keyboard.press('ArrowDown');

  await expect(selectCtrl.getDropdownLocator()).toBeVisible();

  // The dropdown reports its open state to the combobox on the next frame.
  await expect(selectCtrl.getInputLocator()).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await page.keyboard.press('Escape');
  await expect(selectCtrl.getDropdownLocator()).not.toBeVisible();

  await selectCtrl.focusInput();
  await selectCtrl.fillInput('1');
  await page.keyboard.press('ArrowDown');
  await expect(selectCtrl.getDropdownLocator()).toBeVisible();

  const item1 = page
    .locator('ix-select')
    .getByRole('option', { name: 'Item 1' });
  const item2 = page
    .locator('ix-select')
    .getByRole('option', { name: 'Item 2' });

  await expect(item1).toBeVisible();
  await expect(item2).not.toBeVisible();
});

test('filter works when typing exact text of manually selected item', async ({
  mount,
  page,
}) => {
  await mount(`
        <ix-select>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
        </ix-select>
    `);

  await page.locator('[data-select-dropdown]').click();
  await page.getByRole('option', { name: 'Item 3' }).click();

  await expect(page.locator('input')).toHaveValue('Item 3');

  await page.locator('[data-select-dropdown]').click();

  const dropdown = page.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  await page.locator('input').clear();
  await page.locator('input').pressSequentially('Item 3');

  await expect(page.getByRole('option', { name: 'Item 1' })).not.toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).not.toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 3' })).toBeVisible();
});

test('keeps first typed character when focused via keyboard with a selected value', async ({
  mount,
  page,
}) => {
  await mount(`
    <button>Start</button>
    <ix-select value="DE" hide-list-header>
      <ix-select-item value="DE" label="Germany"></ix-select-item>
      <ix-select-item value="FR" label="France"></ix-select-item>
      <ix-select-item value="AT" label="Austria"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  const input = select.getByRole('combobox');
  await expect(select).toHaveAttribute('hydrated');

  await page.getByRole('button', { name: 'Start' }).focus();
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();

  await page.keyboard.type('f');
  await expect(select.getByRole('option', { name: 'France' })).toBeVisible();
  await page.keyboard.type('ra');

  await expect(input).toHaveValue('fra');
  await expect(select.getByRole('option', { name: 'France' })).toBeVisible();
  await expect(
    select.getByRole('option', { name: 'Germany' })
  ).not.toBeVisible();
  await expect(
    select.getByRole('option', { name: 'Austria' })
  ).not.toBeVisible();
});

test('keeps keys typed while the top-layer list opens', async ({
  mount,
  page,
}) => {
  await mount(`
    <button>Start</button>
    <ix-select enable-top-layer hide-list-header>
      <ix-select-item value="DE" label="Germany"></ix-select-item>
      <ix-select-item value="FR" label="France"></ix-select-item>
      <ix-select-item value="AT" label="Austria"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  const input = select.getByRole('combobox');
  await expect(select).toHaveAttribute('hydrated');

  await page.getByRole('button', { name: 'Start' }).focus();
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();

  // Keys typed while the input has no focus are lost
  const ixBlur = await select.evaluateHandle((element) => {
    const events: string[] = [];
    element.addEventListener('ixBlur', () => events.push('ixBlur'));
    return events;
  });

  await page.keyboard.type('France', { delay: 15 });

  await expect(input).toHaveValue('France');
  await expect(input).toBeFocused();
  expect(await ixBlur.jsonValue()).toEqual([]);
  await expect(select.getByRole('option', { name: 'France' })).toBeVisible();
  await expect(
    select.getByRole('option', { name: 'Germany' })
  ).not.toBeVisible();
});

test('remove text from input and reselect the element', async ({
  mount,
  page,
}) => {
  await mount(`
        <ix-select value="2">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
        </ix-select>
    `);

  await page.locator('[data-select-dropdown]').click();
  const element = page.locator('ix-select');
  await element.evaluate((select: HTMLIxSelectElement) => (select.value = []));
  const dropdown = element.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  const item2 = element.locator('ix-select-item', { hasText: 'Item 2' });
  await item2.click();

  const inputValue = await element.locator('input').inputValue();
  expect(inputValue).toEqual('Item 2');
});

test('type in a novel item name in editable mode and then remove it', async ({
  mount,
  page,
}) => {
  await mount(`
        <ix-select value="2" editable>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
        </ix-select>
    `);

  const element = page.locator('ix-select');
  await expect(element).toHaveAttribute('hydrated');

  await page.locator('[data-select-dropdown]').click();
  await page.getByTestId('input').fill('test');

  await expect(page.getByRole('option', { name: 'Item 1' })).not.toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).not.toBeVisible();

  const add = page.getByRole('option', { name: 'test' });
  await expect(add).toBeVisible();

  await page.getByTestId('input').fill('');

  await expect(page.getByRole('option', { name: 'Item 1' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).toBeVisible();
  await expect(add).not.toBeVisible();
});

test('type in a novel item name in editable mode, click outside and reopen the select', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select value="2" editable>
      <ix-select-item value="1" label="Item 1"></ix-select-item>
      <ix-select-item value="2" label="Item 2"></ix-select-item>
      <ix-select-item value="3" label="Item 3"></ix-select-item>
    </ix-select>
    <ix-button>outside</ix-button>
  `);

  const selectCtrl = selectController(page.locator('ix-select'));
  const externalButton = page.getByText('outside');

  await selectCtrl.clickDropdownChevron();
  await selectCtrl.fillInput('test');

  const addNewItem = await selectCtrl.getAddItemDropdownItemLocator();
  await expect(addNewItem).toBeVisible();

  await externalButton.click();

  await expect(selectCtrl.getDropdownLocator()).not.toBeVisible();
  await expect(selectCtrl.getInputLocator()).toHaveValue('Item 2');

  await selectCtrl.clickDropdownChevron();

  const items = await selectCtrl.getDropdownItemsLocator();
  await expect(items[0]).toHaveText(/Item 1/);
  await expect(items[1]).toHaveText(/Item 2/);
  await expect(items[2]).toHaveText(/Item 3/);
});

test('check if clear button visible in disabled', async ({ mount, page }) => {
  await mount(`
        <ix-select value="2" allow-clear>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
        </ix-select>
    `);

  const selectElement = page.locator('ix-select');
  await expect(selectElement).toHaveAttribute('hydrated');

  const clearButton = page.locator('ix-icon-button.clear.btn-icon-16');
  await expect(clearButton).toBeVisible();

  await selectElement.evaluate(
    (select: HTMLIxSelectElement) => (select.disabled = true)
  );

  await expect(clearButton).not.toBeAttached();
});

test('type in a novel item name in multiple mode, click outside', async ({
  mount,
  page,
}) => {
  await mount(`
      <ix-select value="2" mode="multiple">
        <ix-select-item value="1" label="Item 1"></ix-select-item>
        <ix-select-item value="2" label="Item 2"></ix-select-item>
        <ix-select-item value="3" label="Item 3"></ix-select-item>
      </ix-select>
      <ix-button>outside</ix-button>
    `);

  const selectCtrl = selectController(page.locator('ix-select'));
  const externalButton = page.getByText('outside');

  await selectCtrl.fillInput('test');

  await externalButton.click();
  await expect(selectCtrl.getDropdownLocator()).not.toBeVisible();
  await expect(selectCtrl.getInputLocator()).toHaveValue('');
});

test('pass object as value and check if it is selectable', async ({
  mount,
  page,
}) => {
  await mount(`
        <ix-select>
          <ix-select-item label="Item 1">Test</ix-select-item>
          <ix-select-item label="Item 2">Test</ix-select-item>
          <ix-select-item label="Item 3">Test</ix-select-item>
        </ix-select>
    `);
  const selectElement = page.locator('ix-select');
  await expect(selectElement).toHaveAttribute('hydrated');

  async function setSelectItemValue(index: number): Promise<void> {
    await page
      .locator('ix-select-item')
      .nth(index)
      .evaluate((e: HTMLIxSelectItemElement, index) => {
        e.value = `${index}`;
      });
  }

  for (let index = 0; index < 3; index++) {
    await setSelectItemValue(index);
  }

  await page.locator('[data-select-dropdown]').click();
  await page.locator('ix-select-item').last().click();
  await page.locator('[data-select-dropdown]').click();

  await expect(page.getByRole('option', { name: 'Item 1' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 2' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Item 3' })).toBeVisible();
  await expect(
    page
      .locator('ix-select-item', { hasText: 'Item 3' })
      .locator('ix-icon.checkmark')
  ).toBeVisible();
});

test('form-ready', async ({ mount, page }) => {
  await mount(`
    <form>
      <ix-select name="my-custom-entry">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
      </ix-select>
    </form>
  `);

  const select = page.locator('ix-select');
  const formElement = page.locator('form');
  await preventFormSubmission(formElement);
  await page.locator('[data-select-dropdown]').click();
  await page.locator('ix-select-item').nth(1).click();

  const inputValue = await select.locator('input').inputValue();
  expect(inputValue).toEqual('Item 2');

  await expectFormValue(formElement, 'my-custom-entry', '2');
});

test('form-ready - with initial value', async ({ mount, page }) => {
  await mount(`
    <form>
      <ix-select name="my-custom-entry" value="some other">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="some other" label="Item 3">Test</ix-select-item>
      </ix-select>
    </form>
  `);

  const formElement = page.locator('form');
  await preventFormSubmission(formElement);
  await expectFormValue(formElement, 'my-custom-entry', 'some other');
});

test('form-ready - programmatic value update', async ({ mount, page }) => {
  await mount(`
    <form>
      <ix-select name="my-custom-entry" value="1">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
      </ix-select>
    </form>
  `);

  const select = page.locator('ix-select');
  const formElement = page.locator('form');
  await preventFormSubmission(formElement);
  await expect(select).toHaveAttribute('hydrated');

  await select.evaluate((element: HTMLIxSelectElement) => {
    element.value = '2';
  });

  await expect(select.locator('input')).toHaveValue('Item 2');
  await expectFormValue(formElement, 'my-custom-entry', '2');
});

test('form-ready - cancelled value change keeps form value', async ({
  mount,
  page,
}) => {
  await mount(`
    <form>
      <ix-select name="my-custom-entry" value="1">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
      </ix-select>
    </form>
  `);

  const select = page.locator('ix-select');
  const formElement = page.locator('form');
  await preventFormSubmission(formElement);
  await select.evaluate((element) =>
    element.addEventListener('valueChange', (event) => event.preventDefault())
  );

  await page.locator('[data-select-dropdown]').click();
  await page.locator('ix-select-item').nth(1).click();

  await expectFormValue(formElement, 'my-custom-entry', '1');
});

test.describe('Events', () => {
  test('value change', async ({ mount, page }) => {
    await mount(`<ix-select>
      <ix-select-item value="1" label="Item 1"></ix-select-item>
      </ix-select>`);

    const select = page.locator('ix-select');
    const valueChanged = select.evaluate((elm) => {
      return new Promise<number>((resolve) => {
        elm.addEventListener('valueChange', (e: Event) =>
          resolve((e as CustomEvent).detail)
        );
      });
    });

    await page.locator('ix-icon-button').click();
    await page.locator('ix-select-item').click();

    await expect(select).toHaveAttribute('hydrated');
    expect(await valueChanged).toBe('1');
  });

  test('add item', async ({ mount, page }) => {
    const itemText = 'test';
    await mount(`<ix-select editable></ix-select>`);
    const select = page.locator('ix-select');
    await expect(select).toHaveAttribute('hydrated');

    const itemAdded = select.evaluate((elm) => {
      return new Promise<string>((resolve) => {
        elm.addEventListener('addItem', (e: Event) =>
          resolve((e as CustomEvent).detail)
        );
      });
    });

    const selectCtrl = selectController(select);
    await selectCtrl.fillInput(itemText);
    await selectCtrl.arrowDown();
    await selectCtrl.pressEnter();

    expect(await itemAdded).toBe(itemText);
  });

  test.describe('prevent default', () => {
    test('value change', async ({ mount, page }) => {
      await mount(`<ix-select>
      <ix-select-item value="1" label="Item 1"></ix-select-item>
      </ix-select>`);
      const select = page.locator('ix-select');
      await select.evaluate((i) =>
        i.addEventListener('vauleChange', (e) => e.preventDefault())
      );
      await page.locator('ix-icon-button').click();
      const item = page.locator('ix-select-item');
      await item.click();
      await expect(item).not.toHaveClass('selected');
    });

    test('add item', async ({ mount, page }) => {
      await mount(`<ix-select editable></ix-select>`);
      const select = page.locator('ix-select');
      await select.evaluate((i) =>
        i.addEventListener('addItem', (e) => e.preventDefault())
      );
      const input = page.locator('input');
      await input.focus();
      await input.fill('test');
      await page.keyboard.press('Enter');
      const count = await page.locator('ix-select-item').count();
      await expect(count).toBe(0);
    });
  });
});

test('async set content and check input value', async ({ mount, page }) => {
  await mount(`<ix-select value="1"></ix-select>`);

  await page.evaluate(async () => {
    const select = document.querySelector('ix-select');
    if (select) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      select.innerHTML = `
        <ix-select-item value="1" label="Item 1"></ix-select-item>
        <ix-select-item value="2" label="Item 2"></ix-select-item>
      `;
    }
  });

  const input = page.locator('input');
  await expect(input).toHaveValue('Item 1');
});

test.describe('Enter selection with non-existing and existing items', () => {
  test('editable', async ({ mount, page }) => {
    await mount(`
      <ix-select editable>
        <ix-select-item value="1" label="Item 1"></ix-select-item>
        <ix-select-item value="2" label="Item 2"></ix-select-item>
      </ix-select>
    `);

    const selectCtrl = selectController(page.locator('ix-select'));

    // Test existing item selection
    await selectCtrl.focusInput();
    await selectCtrl.fillInput('Item 1');
    await expect(selectCtrl.getDropdownLocator()).toBeVisible();

    const existingItem = page.getByRole('option', { name: 'Item 1' });
    await expect(existingItem).toBeVisible();

    await selectCtrl.arrowDown();
    await expect(await selectCtrl.getFocusDropdownItemLocator()).toHaveText(
      'Item 1'
    );
    await selectCtrl.pressEnter();

    await expect(selectCtrl.getDropdownLocator()).not.toBeVisible();
    await expect(selectCtrl.getInputLocator()).toHaveValue('Item 1');

    // Test non-existing item selection (creates new item in editable mode)
    await selectCtrl.focusInput();
    await selectCtrl.fillInput('Item 3');
    await expect(selectCtrl.getDropdownLocator()).toBeVisible();

    const addItemButton = await selectCtrl.getAddItemDropdownItemLocator();
    await expect(addItemButton).toBeVisible();

    await selectCtrl.arrowDown();
    await selectCtrl.pressEnter();

    await expect(selectCtrl.getDropdownLocator()).not.toBeVisible();
    await expect(selectCtrl.getInputLocator()).toHaveValue('Item 3');
  });

  test('non-editable', async ({ mount, page }) => {
    await mount(`
      <ix-select>
        <ix-select-item value="1" label="Item 1"></ix-select-item>
        <ix-select-item value="2" label="Item 2"></ix-select-item>
      </ix-select>
    `);

    const selectCtrl = selectController(page.locator('ix-select'));

    // Test existing item selection
    await selectCtrl.clickDropdownChevron();
    await selectCtrl.fillInput('Item 1');

    const existingItem = page.getByRole('option', { name: 'Item 1' });
    await expect(existingItem).toBeVisible();

    await selectCtrl.arrowDown();
    await expect(await selectCtrl.getFocusDropdownItemLocator()).toHaveText(
      'Item 1'
    );
    await selectCtrl.pressEnter();

    await expect(selectCtrl.getDropdownLocator()).not.toBeVisible();
    await expect(selectCtrl.getInputLocator()).toHaveValue('Item 1');

    // Test non-existing item - should not create new item in non-editable mode
    await selectCtrl.clickDropdownChevron();
    await selectCtrl.fillInput('Item 3');

    // Verify no items match the filter
    const items = await selectCtrl.getDropdownItemsLocator(true);
    expect(items).toHaveLength(0);

    await selectCtrl.arrowDown(true);
    await selectCtrl.pressEnter();

    await expect(selectCtrl.getDropdownLocator()).toBeVisible();
    await expect(selectCtrl.getInputLocator()).toHaveValue('Item 3');
  });
});

test.describe('Dropdown width', () => {
  test('should be 400px when dropdown-width is set to 560px and dropdown-max-width to 400px', async ({
    mount,
    page,
  }) => {
    await mount(`<ix-select value="1" dropdown-width="560px" dropdown-max-width="400px">
      <ix-select-item label="this is an example for a very long selection option. this is an example for a very long selection option." value="1"></ix-select-item>
    </ix-select>`);

    const select = page.locator('ix-select');

    await page.locator('[data-select-dropdown]').click();

    const dropdown = select.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    const box = await dropdown.boundingBox();
    expect(box?.width).toBe(16 * 25);
  });

  test('should be 400px when dropdown-width is set to 25 and dropdown-max-width to 560px', async ({
    mount,
    page,
  }) => {
    await mount(`<ix-select value="1" dropdown-width="400px" dropdown-max-width="560px">
      <ix-select-item label="this is an example for a very long selection option. this is an example for a very long selection option." value="1"></ix-select-item>
    </ix-select>`);

    const select = page.locator('ix-select');

    await page.locator('[data-select-dropdown]').click();

    const dropdown = select.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    const box = await dropdown.boundingBox();
    expect(box?.width).toBe(16 * 25);
  });

  test('should be 400px when dropdown-width is set to 25 and dropdown-max-width is not set', async ({
    mount,
    page,
  }) => {
    await mount(`<ix-select value="1" dropdown-width="400px">
      <ix-select-item label="this is an example for a very long selection option. this is an example for a very long selection option." value="1"></ix-select-item>
    </ix-select>`);

    const select = page.locator('ix-select');

    await page.locator('[data-select-dropdown]').click();

    const dropdown = select.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    const box = await dropdown.boundingBox();
    expect(box?.width).toBe(16 * 25);
  });

  test('should be 560px when dropdown-width is not set and dropdown-max-width is set to 560px', async ({
    mount,
    page,
  }) => {
    await mount(`<ix-select value="1" dropdown-max-width="560px">
      <ix-select-item label="this is an example for a very long selection option. this is an example for a very long selection option." value="1"></ix-select-item>
    </ix-select>`);

    const select = page.locator('ix-select');

    await page.locator('[data-select-dropdown]').click();

    const dropdown = select.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    const box = await dropdown.boundingBox();
    expect(box?.width).toBe(16 * 35);
  });

  test('should be 100% when dropdown-width and dropdown-max-width are not set', async ({
    mount,
    page,
  }) => {
    await mount(`<ix-select value="1">
      <ix-select-item label="this is an example for a very long selection option. this is an example for a very long selection option. this is an example for a very long selection option. this is an example for a very long selection option. this is an example for a very long selection option." value="1"></ix-select-item>
    </ix-select>`);

    const select = page.locator('ix-select');

    await page.locator('[data-select-dropdown]').click();

    const dropdown = select.locator('ix-dropdown');
    await expect(dropdown).toBeVisible();

    const box = await dropdown.boundingBox();
    const pageWidth = page.viewportSize()?.width;

    expect(box?.width).toBe(pageWidth);
  });
});

test('should be 100% when dropdown-max-width is greater than the viewport width', async ({
  mount,
  page,
}) => {
  await mount(`<ix-select value="1" dropdown-max-width="160000px">
    <ix-select-item label="this is an example for a very long selection option. this is an example for a very long selection option. this is an example for a very long selection option. this is an example for a very long selection option. this is an example for a very long selection option." value="1"></ix-select-item>
  </ix-select>`);

  const select = page.locator('ix-select');

  await page.locator('[data-select-dropdown]').click();

  const dropdown = select.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  const box = await dropdown.boundingBox();
  const pageWidth = page.viewportSize()?.width;

  expect(box?.width).toBe(pageWidth);
});

test('dropdown can be opened after clearing select in editable mode', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select editable allow-clear>
      <ix-select-item value="1" label="Item 1">Test</ix-select-item>
      <ix-select-item value="2" label="Item 2">Test</ix-select-item>
      <ix-select-item value="3" label="Item 3">Test</ix-select-item>
    </ix-select>
`);

  const selectElement = page.locator('ix-select');
  await expect(selectElement).toHaveAttribute('hydrated');
  await page.locator('[data-select-dropdown]').click();

  await page.locator('ix-select-item').nth(1).click();
  await expect(selectElement.locator('input')).toHaveValue('Item 2');

  const clearButton = page.locator('ix-icon-button.clear.btn-icon-16');
  await expect(clearButton).toBeVisible();
  await clearButton.click();

  await page.locator('[data-select-dropdown]').click();
  const dropdown = selectElement.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();
});

test('should not show add icon when spaces are entered at the start of input', async ({
  mount,
  page,
}) => {
  await mount(`
  <ix-select editable>
    <ix-select-item label="Item 1" value="1"></ix-select-item>
    <ix-select-item label="Item 2" value="2"></ix-select-item>
  </ix-select>
  `);

  const selectCtrl = selectController(page.locator('ix-select'));
  await selectCtrl.fillInput('  Item 1');
  await expect(await selectCtrl.getAddItemDropdownItemLocator()).toBeHidden();
});

test('should not show add icon when only spaces are entered in input', async ({
  mount,
  page,
}) => {
  await mount(`
  <ix-select editable>
    <ix-select-item label="Item 1" value="1"></ix-select-item>
    <ix-select-item label="Item 2" value="2"></ix-select-item>
  </ix-select>`);

  const selectCtrl = selectController(page.locator('ix-select'));
  await selectCtrl.fillInput('    ');
  await expect(await selectCtrl.getAddItemDropdownItemLocator()).toBeHidden();
});

test('should trim the value before saving', async ({ mount, page }) => {
  await mount(`
  <ix-select editable>
    <ix-select-item label="Item 1" value="1"></ix-select-item>
    <ix-select-item label="Item 7" value="7"></ix-select-item>
  </ix-select>`);

  const selectCtrl = selectController(page.locator('ix-select'));
  const inputLocator = selectCtrl.getInputLocator();

  await selectCtrl.focusInput();
  await selectCtrl.fillInput('   Item 7');
  await expect(selectCtrl.getDropdownLocator()).toHaveClass(/show/);

  const item7 = page.getByRole('option', { name: 'Item 7' });
  await expect(item7).toBeVisible();

  await selectCtrl.arrowDown();

  await expect(await selectCtrl.getFocusDropdownItemLocator()).toHaveText(
    'Item 7'
  );
  await selectCtrl.pressEnter();

  await expect(selectCtrl.getDropdownLocator()).not.toHaveClass(/show/);
  await expect(inputLocator).toHaveValue('Item 7');
});

test('should preserve spaces within input and show add icon', async ({
  mount,
  page,
}) => {
  await mount(`<ix-select editable>
    <ix-select-item label="Item 1" value="1"></ix-select-item>
    <ix-select-item label="Item 7" value="7"></ix-select-item>
  </ix-select>`);

  const select = page.locator('ix-select');
  const input = select.locator('input');

  const itemText = 'Item     1';
  await input.fill(itemText);

  const addItem = select.locator('.add-item');
  await expect(addItem).toHaveCount(1);
  await expect(input).toHaveValue(itemText);
});

test('last select item can be accessed via scrolling', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select>
      ${Array.from(
        {
          length: 20,
        },
        (_, i) =>
          `<ix-select-item value="${i + 1}" label="Item ${i + 1}">Item ${
            i + 1
          }</ix-select-item>`
      ).join('')}
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await page.locator('[data-select-dropdown]').click();

  const dropdown = select.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();

  const lastItem = page.locator('ix-select-item').last();
  await lastItem.evaluate((item) => {
    item.scrollIntoView();
  });
  await expect(lastItem).toBeVisible();
});

test('last select item can be accessed via scrolling when select placed at center of the page', async ({
  mount,
  page,
}) => {
  await mount(`
    <div style="height:calc(50vh-1px)"></div>
    <ix-select>
      ${Array.from(
        { length: 20 },
        (_, i) =>
          `<ix-select-item value="${i + 1}" label="Item ${i + 1}">Item ${
            i + 1
          }</ix-select-item>`
      ).join('')}
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await page.locator('[data-select-dropdown]').click();

  const dropdown = select.locator('ix-dropdown');
  await expect(dropdown).toBeVisible();
  const lastItem = page.locator('ix-select-item').last();
  await lastItem.evaluate((item) => {
    item.scrollIntoView();
  });
  await expect(lastItem).toBeVisible();
});

test('should display "All" chip when all items are selected in multiple mode', async ({
  mount,
  page,
}) => {
  await mount(`
        <ix-select mode="multiple" collapse-multiple-selection>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
        </ix-select>
    `);

  const selectElement = page.locator('ix-select');
  const chipsContainer = selectElement.locator('.chips');

  await page.locator('[data-select-dropdown]').click();

  const item1 = selectElement.locator('ix-select-item').nth(0);
  const item2 = selectElement.locator('ix-select-item').nth(1);
  const item3 = selectElement.locator('ix-select-item').nth(2);
  await item1.click();
  await item2.click();
  await item3.click();

  const allChip = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'All (3)' });

  await expect(allChip).toBeVisible();

  const chip1 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 1' });

  const chip2 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 2' });

  const chip3 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 3' });

  await expect(chip1).not.toBeVisible();
  await expect(chip2).not.toBeVisible();
  await expect(chip3).not.toBeVisible();
});

test('should clear items if "All" chip is clicked', async ({ mount, page }) => {
  await mount(`
        <ix-select mode="multiple" collapse-multiple-selection>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
        </ix-select>
    `);

  const selectElement = page.locator('ix-select');
  const chipsContainer = selectElement.locator('.chips');

  await page.locator('[data-select-dropdown]').click();

  const item1 = selectElement.locator('ix-select-item').nth(0);
  const item2 = selectElement.locator('ix-select-item').nth(1);
  const item3 = selectElement.locator('ix-select-item').nth(2);
  await item1.click();
  await item2.click();
  await item3.click();

  const allChip = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'All (3)' });

  await expect(allChip).toBeVisible();

  const chip1 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 1' });

  const chip2 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 2' });

  const chip3 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 3' });

  await expect(chip1).not.toBeVisible();
  await expect(chip2).not.toBeVisible();
  await expect(chip3).not.toBeVisible();

  await allChip.getByRole('button', { name: 'All' }).click();
  await expect(allChip).not.toBeVisible();
});

test('should not show "All" chip of de-selected a item', async ({
  mount,
  page,
}) => {
  await mount(`
        <ix-select mode="multiple" collapse-multiple-selection>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
          <ix-select-item value="3" label="Item 3">Test</ix-select-item>
        </ix-select>
    `);

  const selectElement = page.locator('ix-select');
  const chipsContainer = selectElement.locator('.chips');

  await page.locator('[data-select-dropdown]').click();

  const item1 = selectElement.locator('ix-select-item').nth(0);
  const item2 = selectElement.locator('ix-select-item').nth(1);
  const item3 = selectElement.locator('ix-select-item').nth(2);
  await item1.click();
  await item2.click();
  await item3.click();

  const allChip = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'All (3)' });

  await expect(allChip).toBeVisible();

  const chip1 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 1' });

  const chip2 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 2' });

  const chip3 = chipsContainer
    .locator('ix-filter-chip')
    .filter({ hasText: 'Item 3' });

  await expect(chip1).not.toBeVisible();
  await expect(chip2).not.toBeVisible();
  await expect(chip3).not.toBeVisible();

  await item3.click();
  await expect(chip1).toBeVisible();
  await expect(chip2).toBeVisible();
  await expect(chip3).not.toBeVisible();

  await expect(allChip).not.toBeVisible();
});

test('clear button returns empty string in single mode', async ({
  mount,
  page,
}) => {
  await mount(`
      <ix-select allow-clear mode="single" value="1">
        <ix-select-item value="1" label="Item 1">Test</ix-select-item>
        <ix-select-item value="2" label="Item 2">Test</ix-select-item>
        <ix-select-item value="3" label="Item 3">Test</ix-select-item>
      </ix-select>
    `);

  const select = page.locator('ix-select');

  const valueChanged = select.evaluate((elm: HTMLIxSelectElement) => {
    return new Promise<string | string[]>((resolve) => {
      elm.addEventListener('valueChange', (e: Event) => {
        resolve((e as CustomEvent).detail);
      });
    });
  });

  const clearButton = page.locator('ix-icon-button.clear.btn-icon-16');
  await expect(clearButton).toBeVisible();

  await clearButton.click();

  const emittedValue = await valueChanged;

  expect(emittedValue).toBe('');
});

test('input does not clear when items added during search', async ({
  mount,
  page,
}) => {
  await mount(`
      <ix-select i18n-placeholder="Search in database...">
        <ix-select-item value="1" label="Initial">Initial</ix-select-item>
      </ix-select>
    `);

  const input = page.getByTestId('input');

  await page.locator('[data-select-dropdown]').click();
  await input.fill('test');
  await expect(input).toHaveValue('test');

  await page.evaluate(() => {
    const select = document.querySelector('ix-select');
    const newItem = document.createElement('ix-select-item');
    newItem.setAttribute('value', 'test-result');
    newItem.setAttribute('label', 'Test Result from API');
    select?.appendChild(newItem);
  });

  await page.waitForTimeout(100);

  await expect(input).toHaveValue('test');
  await expect(
    page.getByRole('option', { name: 'Test Result from API' })
  ).toBeVisible();
});

test('listbox proxy: aria-selected reflects value, not keyboard focus alone', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select>
      <ix-select-item value="1" label="Item 1"></ix-select-item>
      <ix-select-item value="2" label="Item 2"></ix-select-item>
    </ix-select>
  `);

  const ctrl = selectController(page.locator('ix-select'));
  await ctrl.focusInput();
  await ctrl.arrowDown();
  await ctrl.arrowDown();

  await expect(page.getByRole('option', { name: 'Item 1' })).toHaveAttribute(
    'aria-selected',
    'false'
  );
  await expect(page.getByRole('option', { name: 'Item 2' })).toHaveAttribute(
    'aria-selected',
    'false'
  );
});

test('multiple mode: chip close button accessible name includes item label', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select mode="multiple">
      <ix-select-item value="1" label="Item 1"></ix-select-item>
      <ix-select-item value="2" label="Item 2"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2'];
  });

  const chips = select.locator('ix-filter-chip');
  await expect(chips).toHaveCount(2);

  await expect(
    chips.filter({ hasText: 'Item 1' }).locator('ix-icon-button button')
  ).toHaveAttribute('aria-label', 'Remove Item 1');
  await expect(
    chips.filter({ hasText: 'Item 2' }).locator('ix-icon-button button')
  ).toHaveAttribute('aria-label', 'Remove Item 2');
});

test('listbox proxy: selected value stays aria-selected when another row has focus', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select value="1">
      <ix-select-item value="1" label="Item 1"></ix-select-item>
      <ix-select-item value="2" label="Item 2"></ix-select-item>
    </ix-select>
  `);

  const ctrl = selectController(page.locator('ix-select'));
  await ctrl.focusInput();
  await ctrl.arrowDown();
  await ctrl.arrowDown();

  await expect(page.getByRole('option', { name: 'Item 1' })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByRole('option', { name: 'Item 2' })).toHaveAttribute(
    'aria-selected',
    'false'
  );
});

test('multiple mode: removing a hidden item from "+N" dropdown updates count', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select mode="multiple" style="width: 220px; display: block;">
      <ix-select-item value="1" label="Item number one"></ix-select-item>
      <ix-select-item value="2" label="Item number two"></ix-select-item>
      <ix-select-item value="3" label="Item number three"></ix-select-item>
      <ix-select-item value="4" label="Item number four"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3', '4'];
  });

  const overflowChip = select.locator('ix-filter-chip.chip-overflow');
  await expect(overflowChip).toBeVisible();
  const initialCount = await overflowChip.textContent();

  await overflowChip.click();

  const overflowDropdown = select.locator('ix-dropdown.overflow-dropdown');
  const hiddenChip = overflowDropdown
    .locator('ix-filter-chip.chip-hidden-item')
    .first();
  await hiddenChip.locator('ix-icon-button button').click();

  await expect(overflowChip).not.toHaveText(initialCount ?? '');
});

test('multiple mode: "+N" chip tooltip (title) updates when hidden count changes', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select mode="multiple" style="width: 220px; display: block;">
      <ix-select-item value="1" label="Item number one"></ix-select-item>
      <ix-select-item value="2" label="Item number two"></ix-select-item>
      <ix-select-item value="3" label="Item number three"></ix-select-item>
      <ix-select-item value="4" label="Item number four"></ix-select-item>
      <ix-select-item value="5" label="Item number five"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3'];
  });

  const overflowChip = select.locator('ix-filter-chip.chip-overflow');
  await expect(overflowChip).toBeVisible();
  const initialCount = (await overflowChip.textContent()) ?? '';
  await expect(overflowChip).toHaveAttribute('title', initialCount);

  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3', '4', '5'];
  });

  await expect(overflowChip).not.toHaveText(initialCount);
  const updatedCount = (await overflowChip.textContent()) ?? '';
  await expect(overflowChip).toHaveAttribute('title', updatedCount);
});

test('multiple mode: "+N" chip tooltip (title) updates after removing a hidden item', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select mode="multiple" style="width: 220px; display: block;">
      <ix-select-item value="1" label="Item number one"></ix-select-item>
      <ix-select-item value="2" label="Item number two"></ix-select-item>
      <ix-select-item value="3" label="Item number three"></ix-select-item>
      <ix-select-item value="4" label="Item number four"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3', '4'];
  });

  const overflowChip = select.locator('ix-filter-chip.chip-overflow');
  await expect(overflowChip).toBeVisible();
  const initialCount = (await overflowChip.textContent()) ?? '';
  await expect(overflowChip).toHaveAttribute('title', initialCount);

  await overflowChip.click();
  await select
    .locator('ix-dropdown.overflow-dropdown ix-filter-chip.chip-hidden-item')
    .first()
    .locator('ix-icon-button button')
    .click();

  await expect(overflowChip).not.toHaveText(initialCount);
  const updatedCount = (await overflowChip.textContent()) ?? '';
  await expect(overflowChip).toHaveAttribute('title', updatedCount);
});

test('multiple mode: focused "+N" chip opens overflow dropdown with Enter', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select mode="multiple" style="width: 220px; display: block;">
      <ix-select-item value="1" label="Item number one"></ix-select-item>
      <ix-select-item value="2" label="Item number two"></ix-select-item>
      <ix-select-item value="3" label="Item number three"></ix-select-item>
      <ix-select-item value="4" label="Item number four"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3', '4'];
  });

  const overflowChip = select.locator('ix-filter-chip.chip-overflow');
  await expect(overflowChip).toBeVisible();

  await overflowChip.focus();
  await expect(overflowChip).toBeFocused();
  await page.keyboard.press('Enter');

  const overflowDropdown = select.locator('ix-dropdown.overflow-dropdown');
  await expect(overflowDropdown).toBeVisible();
  await expect(overflowChip).toHaveAttribute('aria-expanded', 'true');

  const removeButtons = overflowDropdown.locator(
    'ix-filter-chip.chip-hidden-item ix-icon-button button'
  );
  await expect(removeButtons.first()).toBeFocused();
});

test('multiple mode: focused "+N" chip arrow navigation', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-select mode="multiple" style="width: 220px; display: block;">
      <ix-select-item value="1" label="Item number one"></ix-select-item>
      <ix-select-item value="2" label="Item number two"></ix-select-item>
      <ix-select-item value="3" label="Item number three"></ix-select-item>
      <ix-select-item value="4" label="Item number four"></ix-select-item>
    </ix-select>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3', '4'];
  });

  const overflowChip = select.locator('ix-filter-chip.chip-overflow');
  await expect(overflowChip).toBeVisible();

  await overflowChip.focus();
  await expect(overflowChip).toBeFocused();
  await page.keyboard.press('ArrowDown');

  const overflowDropdown = select.locator('ix-dropdown.overflow-dropdown');
  await expect(overflowDropdown).toBeVisible();
  await expect(overflowChip).toHaveAttribute('aria-expanded', 'true');

  const removeButtons = overflowDropdown.locator(
    'ix-filter-chip.chip-hidden-item ix-icon-button button'
  );
  await expect(removeButtons.first()).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(removeButtons.nth(1)).toBeFocused();

  await page.keyboard.press('ArrowUp');
  await expect(removeButtons.first()).toBeFocused();

  await page.keyboard.press('ArrowUp');
  await expect(removeButtons.last()).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(overflowDropdown).not.toBeVisible();
  await expect(overflowChip).toBeFocused();
});

test('multiple mode: focused "+N" chip traps Tab navigation', async ({
  mount,
  page,
}) => {
  await mount(`
    <button data-testid="before-overflow">Before</button>
    <ix-select mode="multiple" style="width: 220px; display: block;">
      <ix-select-item value="1" label="Item number one"></ix-select-item>
      <ix-select-item value="2" label="Item number two"></ix-select-item>
      <ix-select-item value="3" label="Item number three"></ix-select-item>
      <ix-select-item value="4" label="Item number four"></ix-select-item>
    </ix-select>
    <button data-testid="after-overflow">After</button>
  `);

  const select = page.locator('ix-select');
  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = ['1', '2', '3', '4'];
  });

  const overflowChip = select.locator('ix-filter-chip.chip-overflow');
  await expect(overflowChip).toBeVisible();

  await overflowChip.focus();
  await expect(overflowChip).toBeFocused();
  await page.keyboard.press('ArrowDown');

  const overflowDropdown = select.locator('ix-dropdown.overflow-dropdown');
  await expect(overflowDropdown).toBeVisible();

  const removeButtons = overflowDropdown.locator(
    'ix-filter-chip.chip-hidden-item ix-icon-button button'
  );
  const beforeOverflow = page.locator('[data-testid="before-overflow"]');
  const afterOverflow = page.locator('[data-testid="after-overflow"]');

  await expect(removeButtons.first()).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(removeButtons.nth(1)).toBeFocused();
  await expect(afterOverflow).not.toBeFocused();

  await removeButtons.last().focus();
  await page.keyboard.press('Tab');
  await expect(removeButtons.first()).toBeFocused();
  await expect(afterOverflow).not.toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(removeButtons.last()).toBeFocused();
  await expect(beforeOverflow).not.toBeFocused();
});

test('does not emit unhandled rejection when select is unmounted during validation', async ({
  mount,
  page,
}) => {
  const inputNotFoundErrors: string[] = [];

  page.on('pageerror', (error) => {
    if (error.message.includes('Input element not found')) {
      inputNotFoundErrors.push(error.message);
    }
  });

  await page.addInitScript(() => {
    window.addEventListener('unhandledrejection', (event) => {
      const msg =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason);
      if (!msg.includes('Input element not found')) {
        return;
      }
      const target = window as unknown as { __ixUnhandled?: string[] };
      target.__ixUnhandled = target.__ixUnhandled ?? [];
      target.__ixUnhandled.push(msg);
    });
  });

  await mount(`<div id="select-host"></div>`);

  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const host = document.getElementById('select-host');
        if (!host) {
          throw new Error('Select host element not found');
        }
        const select = document.createElement('ix-select');
        select.setAttribute('required', '');
        select.setAttribute('label', 'Example');

        const item = document.createElement('ix-select-item');
        item.setAttribute('value', 'a');
        item.setAttribute('label', 'Option A');
        select.appendChild(item);
        host.appendChild(select);

        setTimeout(() => {
          host.innerHTML = '';
          setTimeout(resolve, 0);
        }, 0);
      })
  );

  await page.evaluate(
    () => new Promise<void>((resolve) => setTimeout(resolve, 0))
  );

  const injected = await page.evaluate(
    () =>
      (window as unknown as { __ixUnhandled?: string[] }).__ixUnhandled ?? []
  );

  expect([...inputNotFoundErrors, ...injected]).toEqual([]);
});

test('required select prevents form submission when empty', async ({
  mount,
  page,
  makeAxeBuilder,
}) => {
  await mount(`
      <form>
        <ix-select name="department" required>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
        </ix-select>
        <button type="submit">Submit</button>
      </form>
    `);

  const form = page.locator('form');
  const select = page.locator('ix-select');
  const submitButton = page.locator('button[type="submit"]');

  await preventFormSubmission(form);

  await expect(select).toHaveAttribute('hydrated', '');
  const submissions = await form.evaluateHandle((element) => {
    const counter = { count: 0 };
    element.addEventListener('submit', () => counter.count++);
    return counter;
  });
  await expect(select).not.toHaveClass(/ix-invalid--required/);

  await submitButton.click();

  await expect(select).toHaveClass(/ix-invalid--required/);
  expect(await submissions.evaluate((counter) => counter.count)).toBe(0);
  expect((await makeAxeBuilder().analyze()).violations).toEqual([]);

  await select.evaluate((element: HTMLIxSelectElement) => {
    element.value = '1';
  });
  await expect(select).not.toHaveClass(/ix-invalid--required/);
  await submitButton.click();
  expect(await submissions.evaluate((counter) => counter.count)).toBe(1);
});

test('multiple required selects prevent form submission when any is empty', async ({
  mount,
  page,
}) => {
  await mount(`
      <form>
        <ix-select name="department" required>
          <ix-select-item value="1" label="Department 1">Test</ix-select-item>
          <ix-select-item value="2" label="Department 2">Test</ix-select-item>
        </ix-select>
        <ix-select name="location" required>
          <ix-select-item value="ny" label="New York">Test</ix-select-item>
          <ix-select-item value="london" label="London">Test</ix-select-item>
        </ix-select>
        <button type="submit">Submit</button>
      </form>
    `);

  const form = page.locator('form');
  const departmentSelect = page.locator('ix-select[name="department"]');
  const locationSelect = page.locator('ix-select[name="location"]');
  const submitButton = page.locator('button[type="submit"]');

  await preventFormSubmission(form);

  await expect(departmentSelect).toHaveAttribute('hydrated', '');
  await expect(locationSelect).toHaveAttribute('hydrated', '');
  await departmentSelect.locator('[data-select-dropdown]').click();
  await departmentSelect.locator('ix-select-item').first().click();

  await submitButton.click();
  await expect(locationSelect).toHaveClass(/ix-invalid--required/);

  await locationSelect.locator('[data-select-dropdown]').click();
  await locationSelect.locator('ix-select-item').first().click();

  const isFormValidNow = await form.evaluate((form: HTMLFormElement) =>
    form.checkValidity()
  );
  expect(isFormValidNow).toBe(true);
});

test('custom invalidText is used for validation feedback', async ({
  mount,
  page,
}) => {
  await mount(`
      <form>
        <ix-select name="department" required invalid-text="Please select your department">
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
        </ix-select>
        <button type="submit">Submit</button>
      </form>
    `);

  const form = page.locator('form');
  const select = page.locator('ix-select');
  const submitButton = page.locator('button[type="submit"]');

  await preventFormSubmission(form);

  await expect(select).toHaveAttribute('hydrated', '');
  await submitButton.click();
  const fieldWrapper = select.locator('ix-field-wrapper');
  await expect(fieldWrapper).toContainText('Please select your department');
});

test('novalidate form allows submission without validation feedback', async ({
  mount,
  page,
}) => {
  await mount(`
      <form novalidate>
        <ix-select name="department" required>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
        </ix-select>
        <button type="submit">Submit</button>
      </form>
    `);

  const form = page.locator('form');
  const select = page.locator('ix-select');
  const submitButton = page.locator('button[type="submit"]');

  await preventFormSubmission(form);

  await expect(select).toHaveAttribute('hydrated', '');
  const submissions = await form.evaluateHandle((element) => {
    const counter = { count: 0 };
    element.addEventListener('submit', () => counter.count++);
    return counter;
  });
  const isFormValid = await form.evaluate((form: HTMLFormElement) =>
    form.checkValidity()
  );
  expect(isFormValid).toBe(false);

  await submitButton.click();
  expect(await submissions.evaluate((counter) => counter.count)).toBe(1);
  await expect(select).not.toHaveClass(/ix-invalid--required/);
});

test('required select validity follows property changes', async ({
  mount,
  page,
}) => {
  await mount(`
    <form>
      <ix-select name="department" required>
        <ix-select-item value="1" label="Item 1"></ix-select-item>
      </ix-select>
      <button type="submit">Submit</button>
    </form>
  `);

  const form = page.locator('form');
  const select = page.locator('ix-select');
  await preventFormSubmission(form);
  await expect(select).toHaveAttribute('hydrated', '');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(select).toHaveClass(/ix-invalid--required/);

  for (const property of ['required', 'disabled', 'readonly'] as const) {
    await select.evaluate((element: HTMLIxSelectElement, property) => {
      element[property] = property !== 'required';
    }, property);
    await expect
      .poll(() =>
        form.evaluate((element: HTMLFormElement) => element.checkValidity())
      )
      .toBe(true);
    await expect(select).not.toHaveClass(/ix-invalid--required/);

    await select.evaluate((element: HTMLIxSelectElement, property) => {
      element[property] = property === 'required';
    }, property);
    await expect
      .poll(() =>
        form.evaluate((element: HTMLFormElement) => element.checkValidity())
      )
      .toBe(false);
    await expect(select).toHaveClass(/ix-invalid--required/);
  }
});

test('required select honors formnovalidate on the submitter', async ({
  mount,
  page,
}) => {
  await mount(`
    <form>
      <ix-select name="department" required>
        <ix-select-item value="1" label="Item 1"></ix-select-item>
      </ix-select>
      <button type="submit" formnovalidate>Save draft</button>
      <button type="submit">Submit</button>
    </form>
  `);

  const form = page.locator('form');
  const select = page.locator('ix-select');
  await preventFormSubmission(form);
  await expect(select).toHaveAttribute('hydrated', '');
  const submissions = await form.evaluateHandle((element) => {
    const counter = { count: 0 };
    element.addEventListener('submit', () => counter.count++);
    return counter;
  });

  await page.getByRole('button', { name: 'Save draft' }).click();
  expect(await submissions.evaluate((counter) => counter.count)).toBe(1);
  await expect(select).not.toHaveClass(/ix-invalid--required/);

  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(select).toHaveClass(/ix-invalid--required/);
  expect(await submissions.evaluate((counter) => counter.count)).toBe(1);
});

test('required select retains external form validation after reconnecting', async ({
  mount,
  page,
}) => {
  await mount(`
    <div>
      <form id="first-form"></form>
      <form id="second-form">
        <button type="submit">Submit</button>
      </form>
      <ix-select form="first-form" name="department" required>
        <ix-select-item value="1" label="Item 1"></ix-select-item>
      </ix-select>
    </div>
  `);

  const select = page.locator('ix-select');
  const firstForm = page.locator('#first-form');
  const secondForm = page.locator('#second-form');
  await preventFormSubmission(secondForm);
  await expect(select).toHaveAttribute('hydrated', '');
  expect(
    await firstForm.evaluate((element) => element.matches(':invalid'))
  ).toBe(true);

  await select.evaluate((element) => {
    const parent = element.parentElement;
    if (!parent) {
      throw new Error('Select parent element not found');
    }
    element.remove();
    element.setAttribute('form', 'second-form');
    parent.appendChild(element);
  });
  await expect
    .poll(() => firstForm.evaluate((element) => element.matches(':invalid')))
    .toBe(false);
  await expect
    .poll(() => secondForm.evaluate((element) => element.matches(':invalid')))
    .toBe(true);

  const submissions = await secondForm.evaluateHandle((element) => {
    const counter = { count: 0 };
    element.addEventListener('submit', () => counter.count++);
    return counter;
  });
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(select).toHaveClass(/ix-invalid--required/);
  expect(await submissions.evaluate((counter) => counter.count)).toBe(0);

  await select.evaluate((element: HTMLIxSelectElement) => {
    element.value = '1';
  });
  await expect(select).not.toHaveClass(/ix-invalid--required/);
  await page.getByRole('button', { name: 'Submit' }).click();
  expect(await submissions.evaluate((counter) => counter.count)).toBe(1);
});

test('multiple mode validation works correctly', async ({ mount, page }) => {
  await mount(`
      <form>
        <ix-select name="departments" required mode="multiple">
          <ix-select-item value="1" label="Sales">Test</ix-select-item>
          <ix-select-item value="2" label="Marketing">Test</ix-select-item>
          <ix-select-item value="3" label="Engineering">Test</ix-select-item>
        </ix-select>
        <button type="submit">Submit</button>
      </form>
    `);

  const form = page.locator('form');
  const select = page.locator('ix-select');
  const submitButton = page.locator('button[type="submit"]');

  await preventFormSubmission(form);

  await expect(select).toHaveAttribute('hydrated', '');
  await submitButton.click();
  await expect(select).toHaveClass(/ix-invalid--required/);

  await page.locator('[data-select-dropdown]').click();
  await page.locator('ix-select-item').first().click();
  await page.locator('ix-select-item').nth(1).click();

  const isFormValid = await form.evaluate((form: HTMLFormElement) =>
    form.checkValidity()
  );
  expect(isFormValid).toBe(true);
  await expect(select).not.toHaveClass(/ix-invalid--required/);
});

test('programmatic value setting updates validation state', async ({
  mount,
  page,
}) => {
  await mount(`
      <form>
        <ix-select name="department" required>
          <ix-select-item value="1" label="Item 1">Test</ix-select-item>
          <ix-select-item value="2" label="Item 2">Test</ix-select-item>
        </ix-select>
        <button type="submit">Submit</button>
      </form>
    `);

  const select = page.locator('ix-select');
  const submitButton = page.locator('button[type="submit"]');

  await preventFormSubmission(page.locator('form'));
  await expect(select).toHaveAttribute('hydrated', '');
  await submitButton.click();
  await expect(select).toHaveClass(/ix-invalid--required/);

  await select.evaluate((el: HTMLIxSelectElement) => {
    el.value = '1';
  });

  await expect(select).not.toHaveClass(/ix-invalid--required/);
});
