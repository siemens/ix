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
  }
});
