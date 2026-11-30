/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, regressionTest } from '@utils/test';

const validationStates = [
  { name: 'default', className: '' },
  { name: 'invalid', className: 'ix-invalid' },
  { name: 'warning', className: 'ix-warning' },
];

for (const { name, className } of validationStates) {
  regressionTest(
    `${name} text fields use the focus background while focused and not hovered`,
    async ({ mount, page }) => {
      await mount(`
        <ix-input label="Input" class="${className}"></ix-input>
        <ix-textarea label="Textarea" class="${className}"></ix-textarea>
        <ix-number-input label="Number" class="${className}"></ix-number-input>
      `);

      const resolveBackground = (token: string) =>
        page.evaluate((value) => {
          const probe = document.createElement('div');
          probe.style.backgroundColor = `var(${value})`;
          document.body.appendChild(probe);
          const color = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return color;
        }, token);

      const restBackground = await resolveBackground(
        '--si-sys-color-background-1'
      );
      const focusBackground = await resolveBackground(
        '--si-sys-color-background-4'
      );
      expect(restBackground).not.toBe(focusBackground);

      for (const field of [
        page.getByRole('textbox', { name: 'Input' }),
        page.getByRole('textbox', { name: 'Textarea' }),
        page.getByRole('spinbutton', { name: 'Number' }),
      ]) {
        await expect(field).toHaveCSS('background-color', restBackground);

        await field.click();
        await page.mouse.move(0, 0);

        await expect(field).toBeFocused();
        await expect(field).toHaveCSS('background-color', focusBackground);
      }
    }
  );
}
