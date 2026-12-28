/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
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

regressionTest(
  'uses the label from the enclosing shadow tree',
  async ({ mount, page }) => {
    await mount(
      '<span id="terms">Wrong label</span><div id="container"></div>'
    );
    await page.locator('#container').evaluate((container) => {
      container.attachShadow({ mode: 'open' }).innerHTML = `
      <span id="terms">Accept terms</span>
      <ix-checkbox aria-labelledby="terms" checked></ix-checkbox>
    `;
    });
    await expectAccessibleNode(page, {
      role: 'checkbox',
      name: 'Accept terms',
    });
    await expect(page.getByRole('checkbox')).toBeChecked();
  }
);

regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
  await mount(`<ix-checkbox label="Accept terms"></ix-checkbox>`);

  const checkbox = page.getByRole('checkbox', { name: 'Accept terms' });
  await expect(checkbox).toHaveAttribute('type', 'checkbox');
  await expect(page.locator('ix-checkbox button')).toHaveCount(0);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

for (const state of [
  '',
  'checked',
  'indeterminate',
  'disabled',
  'checked disabled',
  'indeterminate disabled',
]) {
  regressionTest(
    `border radius follows the xs token (${state || 'unchecked'})`,
    async ({ mount, page }) => {
      await mount(`<ix-checkbox label="Accept terms" ${state}></ix-checkbox>`);
      const host = page.locator('ix-checkbox');
      await expect(host).toHaveAttribute('hydrated');

      const control = host.locator('.checkbox-control');
      await expect(control).toHaveCSS('border-radius', '2px');

      await host.evaluate((element) => {
        element.style.setProperty('--si-sys-sizing-border-radius-xs', '5px');
      });
      await expect(control).toHaveCSS('border-radius', '5px');

      if (!state.includes('disabled')) {
        await page.keyboard.press('Tab');
        await expect(page.getByRole('checkbox')).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'solid');
        await expect(control).toHaveCSS('border-radius', '5px');
      }
    }
  );
}

regressionTest(
  'native checkbox border and focus follow the xs token',
  async ({ mount, page }) => {
    await mount(`
    <div>
      <input class="ix-form-control" type="checkbox" id="accept">
      <label for="accept">Accept terms</label>
    </div>
  `);
    await page.addStyleTag({
      url: 'http://localhost:8080/dist/siemens-ix/siemens-ix-legacy.css',
    });
    const label = page.getByText('Accept terms');
    const checkbox = page.getByRole('checkbox', { name: 'Accept terms' });
    const radius = () =>
      label.evaluate(
        (element) => getComputedStyle(element, '::before').borderRadius
      );

    await expect.poll(radius).toBe('2px');
    await label.evaluate((element) => {
      element.style.setProperty('--si-sys-sizing-border-radius-xs', '5px');
    });
    await page.keyboard.press('Tab');
    await expect(checkbox).toBeFocused();
    expect(
      await label.evaluate(
        (element) => getComputedStyle(element, '::before').outlineStyle
      )
    ).toBe('solid');
    await expect.poll(radius).toBe('5px');
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked();
    await expect.poll(radius).toBe('5px');
    await checkbox.evaluate((element: HTMLInputElement) => {
      element.indeterminate = true;
    });
    await expect.poll(radius).toBe('5px');
  }
);

regressionTest(`form-ready`, async ({ mount, page }) => {
  await mount(`<form><ix-checkbox name="my-field-name"></ix-checkbox></form>`);

  const formElement = page.locator('form');
  preventFormSubmission(formElement);
  await page.locator('ix-checkbox').click();

  await expectFormValue(formElement, 'my-field-name', 'on');
});

regressionTest(`form-ready with value`, async ({ mount, page }) => {
  await mount(
    `<form><ix-checkbox name="my-field-name" value="custom-value"></ix-checkbox></form>`
  );

  const formElement = page.locator('form');
  preventFormSubmission(formElement);
  await page.locator('ix-checkbox').click();

  await expectFormValue(formElement, 'my-field-name', 'custom-value');
});

regressionTest(`form-ready default active`, async ({ mount, page }) => {
  await mount(
    `<form><ix-checkbox name="my-field-name" checked></ix-checkbox></form>`
  );

  const formElement = page.locator('form');
  preventFormSubmission(formElement);
  await expectFormValue(formElement, 'my-field-name', 'on');
});

regressionTest(`disabled`, async ({ mount, page }) => {
  await mount(`<ix-checkbox label="some label" disabled></ix-checkbox>`);
  const checkbox = page.getByRole('checkbox', { name: 'some label' });
  await expect(checkbox).toBeDisabled();
});

regressionTest(`disabled = undefined`, async ({ mount, page }) => {
  await mount(`<ix-checkbox label="some label"></ix-checkbox>`);
  const checkboxElement = page.locator('ix-checkbox');
  const nativeInput = checkboxElement.locator('input');
  const label = checkboxElement.locator('ix-typography');

  const checkedChange$ = checkboxElement.evaluate(
    (element: HTMLIxCheckboxElement) => {
      // Needs to be tested because at runtime undefined assignment could happen
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      element.disabled = undefined as any;
      return new Promise<void>((resolve) => {
        element.addEventListener('checkedChange', () => resolve());
      });
    }
  );

  await checkboxElement.click();
  await checkedChange$;

  await expect(checkboxElement).not.toHaveClass(/disabled/);
  await expect(nativeInput).not.toBeDisabled();

  const checkboxLabelColor = 'rgb(255, 255, 255)';
  await expect(label).toHaveCSS('color', checkboxLabelColor);
});

regressionTest(
  'label-less checkbox has 20px layout size and 24px active area',
  async ({ mount, page }) => {
    await mount(
      `<div style="padding: 16px"><ix-checkbox aria-label="Accept" name="no-label"></ix-checkbox></div>`
    );
    const checkbox = page.locator('ix-checkbox');
    await expect(checkbox).toHaveClass(/label-less/);
    await expect(checkbox).toHaveCSS('width', '20px');
    await expect(checkbox).toHaveCSS('height', '20px');
    await expect(page.getByRole('checkbox', { name: 'Accept' })).toBeVisible();

    const box = await checkbox.boundingBox();
    if (!box) {
      throw new Error('checkbox has no bounding box');
    }
    const centerY = box.y + box.height / 2;
    await page.mouse.click(box.x - 1.5, centerY);
    await expect(checkbox).toHaveJSProperty('checked', true);

    await page.mouse.click(box.x - 3, centerY);
    await expect(checkbox).toHaveJSProperty('checked', true);
  }
);

regressionTest(
  'default slot label is not label-less',
  async ({ mount, page }) => {
    await mount(
      `<ix-checkbox name="slot-label">Custom slot label text</ix-checkbox>`
    );
    const checkbox = page.locator('ix-checkbox');
    await expect(checkbox).toHaveAttribute('hydrated');
    await expect(checkbox).not.toHaveClass(/label-less/);
    await expect(checkbox).toHaveText(/Custom slot label text/);
    await expect
      .poll(() =>
        checkbox.evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).width)
        )
      )
      .toBeGreaterThan(24);
  }
);

regressionTest('label', async ({ mount, page }) => {
  await mount(`<ix-checkbox label="some label"></ix-checkbox>`);
  const checkboxElement = page.locator('ix-checkbox').locator('label');
  await expect(checkboxElement).toHaveText(/some label/);
});

test('Checkbox should not cause layout shift when checked', async ({
  mount,
  page,
}) => {
  await mount(`
    <ix-checkbox label="test"></ix-checkbox>
    <div id="element-below">This element should not move</div>
  `);

  await expect(page.locator('ix-checkbox')).toHaveAttribute('hydrated');

  const initialBounds = await page.$eval('#element-below', (el) => {
    const rect = el.getBoundingClientRect();
    return { top: rect.top, left: rect.left };
  });

  const checkbox = page.getByRole('checkbox', { name: 'test' });
  await checkbox.click();
  await expect(checkbox).toBeChecked();

  const newBounds = await page.$eval('#element-below', (el) => {
    const rect = el.getBoundingClientRect();
    return { top: rect.top, left: rect.left };
  });

  expect(newBounds.top).toBeCloseTo(initialBounds.top, 0);
  expect(newBounds.left).toBeCloseTo(initialBounds.left, 0);
});

test.describe('accessibility', () => {
  test('should expose aria-label for accessibility queries', async ({
    mount,
    page,
  }) => {
    await mount(`<ix-checkbox label="Accept Terms"></ix-checkbox>`);
    const checkbox = page.getByRole('checkbox', { name: 'Accept Terms' });
    await expect(checkbox).toBeVisible();
    await checkbox.click();
    await expect(checkbox).toHaveAttribute('aria-checked', 'true');
  });
});
