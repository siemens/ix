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
  test('accessibility', async ({ mount, makeAxeBuilder }) => {
    await mount(
      fields.map(({ tag }) => `<${tag} label="${tag}"></${tag}>`).join('')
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
  }

  test('ix-input prefers the native input over focusable start slot content', async ({
    mount,
    page,
  }) => {
    await mount(`
      <ix-input label="Name">
        <button slot="start">Prefix</button>
      </ix-input>
    `);
    const host = page.locator('ix-input');
    await expect(host).toHaveAttribute('hydrated');

    await host.evaluate((element: HTMLElement) => element.focus());

    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
  });
});
