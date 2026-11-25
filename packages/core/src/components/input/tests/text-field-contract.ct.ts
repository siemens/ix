/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { recordEvents, regressionTest } from '@utils/test';

/**
 * Shared behavior contract of the text-like form fields.
 *
 * Every field listed in `TEXT_FIELDS` has to pass the same specs, so a fix in
 * one component cannot silently miss its siblings. Component specific
 * behavior stays in the component's own test files.
 */
type TextFieldElement =
  | HTMLIxInputElement
  | HTMLIxNumberInputElement
  | HTMLIxTextareaElement;

const TEXT_FIELDS = [
  { tag: 'ix-input', role: 'textbox', control: 'input', typed: 'abc' },
  { tag: 'ix-number-input', role: 'spinbutton', control: 'input', typed: '42' },
  { tag: 'ix-textarea', role: 'textbox', control: 'textarea', typed: 'abc' },
] as const;

for (const { tag, role, control, typed } of TEXT_FIELDS) {
  regressionTest.describe(`text field contract: ${tag}`, () => {
    regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
      await mount(
        `<${tag} label="Label" helper-text="Helper" required></${tag}>`
      );

      const results = await makeAxeBuilder().analyze();
      expect(results.violations).toEqual([]);
    });

    regressionTest('renders', async ({ mount, page }) => {
      await mount(`<${tag} label="Label"></${tag}>`);

      const host = page.locator(tag);
      await expect(host).toHaveAttribute('hydrated');
      await expect(host.getByRole(role, { name: 'Label' })).toBeVisible();
    });

    regressionTest(
      'uses unique ids inside the shadow root',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label" helper-text="Helper"></${tag}>`);
        const host = page.locator(tag);
        await expect(host).toHaveAttribute('hydrated');

        const ids = await host.evaluate((element) =>
          Array.from(element.shadowRoot!.querySelectorAll('[id]')).map(
            (node) => node.id
          )
        );

        expect(ids.length).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
      }
    );

    regressionTest(
      'exposes required state to assistive technology',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label" required></${tag}>`);
        const field = page.locator(tag).getByRole(role, { name: 'Label' });

        await expect(field).toHaveAttribute('aria-required', 'true');
        await expect(field).not.toHaveAttribute('aria-invalid', 'true');
      }
    );

    regressionTest(
      'exposes consumer invalid state to assistive technology',
      async ({ mount, page }) => {
        await mount(
          `<${tag} label="Label" invalid-text="Invalid value" class="ix-invalid"></${tag}>`
        );
        const host = page.locator(tag);
        const field = host.getByRole(role, { name: 'Label' });

        await expect(field).toHaveAttribute('aria-invalid', 'true');
        const errorMessageId = await field.getAttribute('aria-errormessage');
        expect(errorMessageId).toBeTruthy();
        await expect(host.locator(`#${errorMessageId}`)).toHaveText(
          'Invalid value'
        );
      }
    );

    regressionTest(
      'shows required feedback once touched',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label" required></${tag}>`);
        const host = page.locator(tag);
        const field = host.getByRole(role, { name: 'Label' });

        await expect(host).not.toHaveClass(/ix-invalid--required/);

        await field.fill('');
        await field.blur();

        await expect(host).toHaveClass(/ix-invalid--required/);
        await expect(field).toHaveAttribute('aria-invalid', 'true');
      }
    );

    regressionTest(
      'reflects disabled and readonly to the host',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label"></${tag}>`);
        const host = page.locator(tag);
        const field = host.getByRole(role, { name: 'Label' });

        await host.evaluate((element: TextFieldElement) => {
          element.disabled = true;
          element.readonly = true;
        });

        await expect(host).toHaveAttribute('disabled');
        await expect(host).toHaveAttribute('readonly');
        await expect(field).toBeDisabled();
        await expect(field).toHaveAttribute('readonly');
      }
    );

    regressionTest(
      'tracks touched state and emits ixBlur on blur',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label"></${tag}>`);
        const host = page.locator(tag);
        const field = host.getByRole(role, { name: 'Label' });
        const getEvents = await recordEvents(host, ['ixBlur']);

        expect(
          await host.evaluate((element: TextFieldElement) =>
            element.isTouched()
          )
        ).toBe(false);

        await field.focus();
        await field.blur();

        await expect
          .poll(() =>
            host.evaluate((element: TextFieldElement) => element.isTouched())
          )
          .toBe(true);
        expect(await getEvents()).toEqual([{ type: 'ixBlur', detail: null }]);
      }
    );

    regressionTest(
      'focusInput() focuses the native control',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label"></${tag}>`);
        const host = page.locator(tag);

        await host.evaluate((element: TextFieldElement) =>
          element.focusInput()
        );

        await expect(host.getByRole(role, { name: 'Label' })).toBeFocused();
      }
    );

    regressionTest(
      'getNativeInputElement() returns the native control',
      async ({ mount, page }) => {
        await mount(`<${tag} label="Label"></${tag}>`);
        const host = page.locator(tag);

        const nativeTag = await host.evaluate(
          async (element: TextFieldElement) =>
            (await element.getNativeInputElement()).tagName.toLowerCase()
        );

        expect(nativeTag).toBe(control);
      }
    );

    regressionTest(
      'participates in the enclosing form',
      async ({ mount, page }) => {
        await mount(
          `<form id="contract-form"><${tag} label="Label" name="field"></${tag}></form>`
        );
        const host = page.locator(tag);
        const form = page.locator('form');
        const field = host.getByRole(role, { name: 'Label' });

        const formId = await host.evaluate(
          async (element: TextFieldElement) =>
            (await element.getAssociatedFormElement())?.id
        );
        expect(formId).toBe('contract-form');

        await field.fill(typed);

        await expect
          .poll(() =>
            form.evaluate((formElement: HTMLFormElement) =>
              new FormData(formElement).get('field')
            )
          )
          .toBe(typed);
      }
    );
  });
}
