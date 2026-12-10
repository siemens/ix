/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, regressionTest as test } from '@utils/test';

const fields = [
  { tag: 'ix-input', role: 'textbox' },
  { tag: 'ix-textarea', role: 'textbox' },
  { tag: 'ix-number-input', role: 'spinbutton' },
  { tag: 'ix-date-input', role: 'textbox' },
  { tag: 'ix-time-input', role: 'textbox' },
  { tag: 'ix-datetime-input', role: 'textbox' },
  { tag: 'ix-select', role: 'combobox' },
] as const;

test.describe('host focus()', () => {
  test('accessibility', async ({ mount, page, makeAxeBuilder }) => {
    await mount(
      fields.map(({ tag }) => `<${tag} label="${tag}"></${tag}>`).join('')
    );
    await Promise.all(
      fields.map(({ tag }) =>
        expect(page.locator(tag)).toHaveAttribute('hydrated')
      )
    );

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);
  });

  for (const { tag, role } of fields) {
    test(`${tag} focuses the native control`, async ({ mount, page }) => {
      await mount(`<${tag} label="Name"></${tag}>`);
      const host = page.locator(tag);
      await expect(host).toHaveAttribute('hydrated');

      await host.evaluate((element: HTMLElement) => element.focus());

      await expect(page.getByRole(role, { name: 'Name' })).toBeFocused();
    });

    test(`${tag} focuses the native control when readonly`, async ({
      mount,
      page,
    }) => {
      await mount(`<${tag} label="Name" readonly></${tag}>`);
      const host = page.locator(tag);
      await expect(host).toHaveAttribute('hydrated');

      await host.evaluate((element: HTMLElement) => element.focus());

      await expect(page.getByRole(role, { name: 'Name' })).toBeFocused();
    });

    // Guards against delegation falling through to inner buttons (e.g. steppers)
    test(`${tag} keeps the focus unchanged when disabled`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<button>Before</button><${tag} label="Name" disabled></${tag}>`
      );
      const host = page.locator(tag);
      await expect(host).toHaveAttribute('hydrated');
      const before = page.getByRole('button', { name: 'Before' });
      await before.focus();

      await host.evaluate((element: HTMLElement) => element.focus());

      await expect(before).toBeFocused();
    });

    test(`${tag} focuses the native control on label click`, async ({
      mount,
      page,
    }) => {
      await mount(`<${tag} label="Name"></${tag}>`);
      await expect(page.locator(tag)).toHaveAttribute('hydrated');

      await page.locator(tag).getByText('Name').click();

      await expect(page.getByRole(role, { name: 'Name' })).toBeFocused();
    });

    test(`${tag} focuses the native control on helper text click`, async ({
      mount,
      page,
    }) => {
      await mount(`<${tag} label="Name" helper-text="Helper"></${tag}>`);
      await expect(page.locator(tag)).toHaveAttribute('hydrated');

      // A hidden copy exists for aria-describedby
      await page.getByText('Helper').filter({ visible: true }).click();

      await expect(page.getByRole(role, { name: 'Name' })).toBeFocused();
    });

    test(`${tag} is a single tab stop`, async ({ mount, page }) => {
      await mount(
        `<button>Before</button><${tag} label="Name"></${tag}><button>After</button>`
      );
      await expect(page.locator(tag)).toHaveAttribute('hydrated');
      const before = page.getByRole('button', { name: 'Before' });
      const control = page.getByRole(role, { name: 'Name' });
      await before.focus();

      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

      await page.keyboard.press('Shift+Tab');
      await expect(control).toBeFocused();

      await page.keyboard.press('Shift+Tab');
      await expect(before).toBeFocused();
    });
  }

  // Inner buttons must not catch delegated focus once the native control is disabled
  for (const markup of [
    '<ix-input label="Name" type="password" value="secret" disabled></ix-input>',
    '<ix-number-input label="Name" value="5" show-stepper-buttons disabled></ix-number-input>',
  ]) {
    test(`keeps the focus unchanged for ${markup}`, async ({ mount, page }) => {
      await mount(`<button>Before</button>${markup}`);
      const host = page.locator('[label="Name"]');
      await expect(host).toHaveAttribute('hydrated');
      const before = page.getByRole('button', { name: 'Before' });
      await before.focus();

      await host.evaluate((element: HTMLElement) => element.focus());

      await expect(before).toBeFocused();
    });
  }

  test('ix-number-input with steppers focuses the spinbutton when readonly', async ({
    mount,
    page,
  }) => {
    await mount(
      '<ix-number-input label="Name" value="5" show-stepper-buttons readonly></ix-number-input>'
    );
    const host = page.locator('ix-number-input');
    await expect(host).toHaveAttribute('hydrated');

    await host.evaluate((element: HTMLElement) => element.focus());

    await expect(page.getByRole('spinbutton', { name: 'Name' })).toBeFocused();
  });

  test('ix-datetime-input does not open the picker on focus()', async ({
    mount,
    page,
  }) => {
    await mount('<ix-datetime-input label="Name"></ix-datetime-input>');
    const host = page.locator('ix-datetime-input');
    await expect(host).toHaveAttribute('hydrated');

    await host.evaluate((element: HTMLElement) => element.focus());

    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await expect(host.getByTestId('datetime-dropdown')).not.toHaveAttribute(
      'show'
    );
  });

  // Delegation only searches the shadow tree, so slotted focusables are skipped
  for (const { tag, role } of fields.filter(({ tag }) =>
    ['ix-input', 'ix-number-input', 'ix-datetime-input'].includes(tag)
  )) {
    test(`${tag} skips focusable start-slot content`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<${tag} label="Name"><button slot="start">Start</button></${tag}>`
      );
      const host = page.locator(tag);
      await expect(host).toHaveAttribute('hydrated');

      await host.evaluate((element: HTMLElement) => element.focus());

      await expect(page.getByRole(role, { name: 'Name' })).toBeFocused();
    });
  }
});
