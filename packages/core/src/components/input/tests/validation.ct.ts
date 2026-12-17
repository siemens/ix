/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Locator } from '@playwright/test';
import { test, waitForRender } from '@utils/test';

type ClearableInput =
  | HTMLIxInputElement
  | HTMLIxNumberInputElement
  | HTMLIxTextareaElement;

test.describe('validation', () => {
  test.describe('ix-input', () => {
    test('validation class should persist if provided by user', async ({
      mount,
      page,
    }) => {
      await mount('<ix-input class="ix-invalid"></ix-input>');
      const input = page.locator('ix-input');
      const shadowDomInput = input.locator('input');

      await shadowDomInput.fill('my example');
      await shadowDomInput.blur();

      await expect(input).toHaveClass(/ix-invalid/);
    });

    test('min-length validation should be triggered', async ({
      mount,
      page,
    }) => {
      await mount('<ix-input min-length="3" value="123"></ix-input>');

      const input = page.locator('ix-input');
      const shadowDomInput = input.locator('input');

      await shadowDomInput.fill('12');
      await shadowDomInput.blur();

      await expect(input).toHaveClass(/ix-invalid/);
    });
  });

  test.describe('error message exposure for linked controls', () => {
    [
      'ix-input',
      'ix-textarea',
      'ix-number-input',
      'ix-date-input',
      'ix-time-input',
      'ix-datetime-input',
    ].forEach((selector) => {
      test(`${selector} - should reference a rendered error element and expose the error text once`, async ({
        mount,
        page,
        makeAxeBuilder,
      }) => {
        await mount(
          `<${selector} label="City" invalid-text="Unknown city" class="ix-invalid"></${selector}>`
        );
        const component = page.locator(selector);
        await expect(component).toHaveAttribute('hydrated');
        const native = component.locator('input, textarea');
        const fieldWrapper = component.locator('ix-field-wrapper');
        const errorMessage = fieldWrapper.locator('.error-message-container');

        await expect(native).toHaveAttribute(
          'aria-errormessage',
          /-errormessage$/
        );
        await expect(errorMessage).toHaveText('Unknown city');
        await expect(errorMessage).not.toHaveAttribute('hidden');
        await expect(errorMessage).toHaveAttribute('aria-live', 'polite');
        await expect(
          fieldWrapper.locator('ix-typography.bottom-text')
        ).toHaveAttribute('aria-hidden', 'true');
        await expect(fieldWrapper).not.toHaveAttribute('role', 'alert');

        await expect
          .poll(async () => {
            const snapshot = await component.ariaSnapshot();
            return snapshot.split('Unknown city').length - 1;
          })
          .toBe(1);

        const results = await makeAxeBuilder().analyze();
        expect(results.violations).toEqual([]);
      });
    });

    test('ix-select - should keep the visible error text as the only exposed copy', async ({
      mount,
      page,
    }) => {
      await mount(
        `<ix-select label="City" invalid-text="Unknown city" class="ix-invalid"></ix-select>`
      );
      const component = page.locator('ix-select');
      await expect(component).toHaveAttribute('hydrated');
      const fieldWrapper = component.locator('ix-field-wrapper');

      await expect(fieldWrapper).toHaveAttribute('role', 'alert');
      await expect(
        fieldWrapper.locator('.error-message-container')
      ).toBeHidden();
      await expect(
        fieldWrapper.locator('ix-typography.bottom-text')
      ).not.toHaveAttribute('aria-hidden');
      await expect(component.locator('input')).not.toHaveAttribute(
        'aria-errormessage'
      );
    });
  });

  test.describe('custom validation with ix-invalid class', () => {
    ['ix-input', 'ix-textarea'].forEach((selector) => {
      test(`${selector} - should expose the invalid state to assistive technology`, async ({
        mount,
        page,
      }) => {
        await mount(
          `<${selector} label="Phone" invalid-text="Enter a valid phone number." class="ix-invalid"></${selector}>`
        );
        const component = page.locator(selector);
        const control = component.getByRole('textbox', { name: 'Phone' });

        const expectInvalidAria = async () => {
          await expect(control).toHaveAttribute('aria-invalid', 'true');
          await expect(control).toHaveAttribute(
            'aria-errormessage',
            /^ix-component-ix-field-wrapper-.*/
          );
          const errorMessageId =
            await control.getAttribute('aria-errormessage');
          await expect(component.locator(`#${errorMessageId}`)).toHaveText(
            'Enter a valid phone number.'
          );
        };

        await expectInvalidAria();

        await control.fill('12');
        await control.blur();

        await expectInvalidAria();
      });

      test(`${selector} - should reference a rendered error message element without axe violations`, async ({
        mount,
        page,
        makeAxeBuilder,
      }) => {
        await mount(
          `<${selector} label="City" invalid-text="Unknown city" class="ix-invalid"></${selector}>`
        );
        const component = page.locator(selector);
        await expect(component).toHaveAttribute('hydrated');
        const control = component.getByRole('textbox', { name: 'City' });

        await expect(control).toHaveAttribute('aria-invalid', 'true');
        await expect(control).toHaveAttribute(
          'aria-errormessage',
          /^ix-component-ix-field-wrapper-.*/
        );
        const errorMessageId = await control.getAttribute('aria-errormessage');

        const errorMessage = component.locator(`#${errorMessageId}`);
        await expect(errorMessage).toHaveText('Unknown city');
        await expect(errorMessage).not.toHaveCSS('display', 'none');

        const results = await makeAxeBuilder().analyze();
        expect(results.violations).toEqual([]);
      });

      test(`${selector} - should expose the error text to assistive technology only once`, async ({
        mount,
        page,
      }) => {
        await mount(
          `<${selector} label="City" invalid-text="Unknown city" class="ix-invalid"></${selector}>`
        );
        const component = page.locator(selector);
        await expect(component).toHaveAttribute('hydrated');
        const control = component.getByRole('textbox', { name: 'City' });
        const fieldWrapper = component.locator('ix-field-wrapper');

        await expect(control).toHaveAccessibleErrorMessage('Unknown city');
        await expect(control).not.toHaveAccessibleDescription(/Unknown city/);
        await expect(
          fieldWrapper.locator('.error-message-container')
        ).toHaveAttribute('aria-live', 'polite');
        await expect(
          fieldWrapper.locator('ix-typography.bottom-text')
        ).toHaveAttribute('aria-hidden', 'true');
        await expect(fieldWrapper).not.toHaveAttribute('role', 'alert');
        await expect(fieldWrapper).not.toHaveAttribute('aria-live');

        // The error text must appear exactly once in the accessibility tree.
        await expect
          .poll(async () => {
            const snapshot = await component.ariaSnapshot();
            return snapshot.split('Unknown city').length - 1;
          })
          .toBe(1);
      });

      test(`${selector} - should render the error message as an empty live region before the field becomes invalid`, async ({
        mount,
        page,
      }) => {
        await mount(
          `<${selector} label="City" invalid-text="Unknown city"></${selector}>`
        );
        const component = page.locator(selector);
        await expect(component).toHaveAttribute('hydrated');
        const errorMessage = component.locator(
          'ix-field-wrapper .error-message-container'
        );

        // A live region only announces changes, so it has to exist (and be
        // empty) before the error text is added.
        await expect(errorMessage).toHaveAttribute('aria-live', 'polite');
        await expect(errorMessage).toBeAttached();
        await expect(errorMessage).not.toHaveAttribute('hidden');
        await expect(errorMessage).toHaveText('');

        await component.evaluate((element) =>
          element.classList.add('ix-invalid')
        );

        await expect(errorMessage).toHaveText('Unknown city');
        await expect(
          component.getByRole('textbox', { name: 'City' })
        ).toHaveAccessibleErrorMessage('Unknown city');
      });

      test(`${selector} - should not keep stale error text rendered after the invalid state is removed`, async ({
        mount,
        page,
      }) => {
        await mount(
          `<${selector} label="City" invalid-text="Unknown city" class="ix-invalid"></${selector}>`
        );
        const component = page.locator(selector);
        const errorMessage = component.locator(
          'ix-field-wrapper .error-message-container'
        );
        await expect(errorMessage).toHaveText('Unknown city');

        await component.evaluate((element) =>
          element.classList.remove('ix-invalid')
        );

        await expect(errorMessage).toHaveText('');
      });

      test(`${selector} - should update the invalid state when ix-invalid is toggled without interaction`, async ({
        mount,
        page,
      }) => {
        await mount(
          `<${selector} label="Phone" invalid-text="Enter a valid phone number."></${selector}>`
        );
        const component = page.locator(selector);
        const control = component.getByRole('textbox', { name: 'Phone' });

        await expect(control).not.toHaveAttribute('aria-invalid', 'true');
        await expect(control).not.toHaveAttribute('aria-errormessage');

        await component.evaluate((element) =>
          element.classList.add('ix-invalid')
        );

        await expect(control).toHaveAttribute('aria-invalid', 'true');
        await expect(control).toHaveAttribute(
          'aria-errormessage',
          /^ix-component-ix-field-wrapper-.*/
        );
        const errorMessageId = await control.getAttribute('aria-errormessage');
        expect(errorMessageId).toBeTruthy();
        await expect(control).not.toHaveAttribute(
          'aria-describedby',
          new RegExp(`(^|\\s)${errorMessageId}(\\s|$)`)
        );

        await component.evaluate((element) =>
          element.classList.remove('ix-invalid')
        );

        await expect(control).not.toHaveAttribute('aria-invalid', 'true');
        await expect(control).not.toHaveAttribute('aria-errormessage');
        await expect(control).not.toHaveAttribute(
          'aria-describedby',
          new RegExp(`(^|\\s)${errorMessageId}(\\s|$)`)
        );
      });

      test(`${selector} - should expose the invalid state of every control on the page`, async ({
        mount,
        page,
      }) => {
        await mount(`
          <${selector} label="Phone" invalid-text="Enter a valid phone number." class="ix-invalid"></${selector}>
          <${selector} label="Fax" invalid-text="Enter a valid fax number." class="ix-invalid"></${selector}>
        `);

        for (const [name, invalidText] of [
          ['Phone', 'Enter a valid phone number.'],
          ['Fax', 'Enter a valid fax number.'],
        ]) {
          const component = page.locator(selector, {
            has: page.getByRole('textbox', { name }),
          });
          const control = component.getByRole('textbox', { name });

          await expect(control).toHaveAttribute('aria-invalid', 'true');
          await expect(control).toHaveAttribute(
            'aria-errormessage',
            /^ix-component-ix-field-wrapper-.*/
          );
          const errorMessageId =
            await control.getAttribute('aria-errormessage');
          await expect(component.locator(`#${errorMessageId}`)).toHaveText(
            invalidText
          );
        }
      });
    });
  });

  test.describe('ix-number-input', () => {
    test('number input should NOT be invalid if value is zero (zero is valid)', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input required></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      await shadowDomInput.fill('0');
      await shadowDomInput.blur();

      await expect(ixInput).not.toHaveClass(/ix-invalid--required/);
    });

    test('validityStateChange emitted only if validity change', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input required value="10"></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      await ixInput.evaluate((el) => {
        (el as any).__validityChanged = false;
        el.addEventListener('validityStateChange', () => {
          (el as any).__validityChanged = true;
        });
      });

      await shadowDomInput.fill('15');
      await shadowDomInput.blur();

      const firstCheckResult = await ixInput.evaluate(
        (el) => (el as any).__validityChanged
      );
      expect(firstCheckResult).toBe(false);

      await ixInput.evaluate((el) => {
        (el as any).__validityChanged = false;
      });

      await shadowDomInput.clear();
      await shadowDomInput.blur();

      const secondCheckResult = await ixInput.evaluate(
        (el) => (el as any).__validityChanged
      );
      expect(secondCheckResult).toBe(true);
    });

    test('number input should be invalid if value is empty and required', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input required></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      await shadowDomInput.fill('');
      await shadowDomInput.blur();
      await expect(ixInput).toHaveClass(/ix-invalid--required/);
    });

    test('number input should accept scientific notation', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input step="0.1"></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      await shadowDomInput.fill('1E6');
      await shadowDomInput.blur();
      await expect(shadowDomInput).toHaveValue('1000000');
      await expect(ixInput).not.toHaveClass(/ix-invalid/);

      await shadowDomInput.fill('1E-1');
      await shadowDomInput.blur();
      await expect(shadowDomInput).toHaveValue('0.1');
      await expect(ixInput).not.toHaveClass(/ix-invalid/);

      await shadowDomInput.fill('2.5e3');
      await shadowDomInput.blur();
      await expect(shadowDomInput).toHaveValue('2500');
      await expect(ixInput).not.toHaveClass(/ix-invalid/);
    });

    test('number input should be valid when empty and not required', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      await shadowDomInput.fill('');
      await shadowDomInput.blur();
      await expect(ixInput).not.toHaveClass(/ix-invalid/);
    });

    test('number input should reject letter input', async ({ mount, page }) => {
      await mount('<ix-number-input required value="1"></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      await shadowDomInput.pressSequentially('abc');

      await expect(shadowDomInput).toHaveValue('1');
    });

    test('increment by step', async ({ mount, page }) => {
      await mount(
        '<ix-number-input show-stepper-buttons step="3" value="5"></ix-number-input>'
      );

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');
      await expect(shadowDomInput).toHaveAttribute('step', '3');
      await expect(ixInput).toHaveAttribute('value', '5');

      const buttonPlus = ixInput.getByLabel('increment number');
      await buttonPlus.click();

      await expect(ixInput).toHaveAttribute('value', '8');
    });

    test('stepper buttons should handle undefined values', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input show-stepper-buttons></ix-number-input>');

      const ixInput = page.locator('ix-number-input');
      const shadowDomInput = ixInput.locator('input');

      ixInput.evaluate((el) => {
        // @ts-ignore
        el.value = undefined;
      });

      const buttonPlus = ixInput.getByLabel('increment number');
      await buttonPlus.click();

      await expect(shadowDomInput).toHaveValue('1');
    });
  });
});

test.describe.configure({
  mode: 'parallel',
});

function getInputSelector(selector: string): string {
  return selector === 'ix-textarea' ? 'textarea' : 'input';
}

function setupIxChangeEmittedListener(el: Element): void {
  (globalThis as any).__ixChangeEmitted = false;
  el.addEventListener('ixChange', () => {
    (globalThis as any).__ixChangeEmitted = true;
  });
}

function setupIxChangeCountListener(el: Element): void {
  (globalThis as any).__ixChangeCount = 0;
  el.addEventListener('ixChange', () => {
    (globalThis as any).__ixChangeCount++;
  });
}

function setupIxChangeValueListener(el: Element): void {
  (globalThis as any).__ixChangeValue = undefined;
  (globalThis as any).__ixChangeEmitted = false;
  el.addEventListener('ixChange', ((e: CustomEvent) => {
    (globalThis as any).__ixChangeValue = e.detail;
    (globalThis as any).__ixChangeEmitted = true;
  }) as EventListener);
}

function getIxChangeEmitted(): boolean {
  return (globalThis as any).__ixChangeEmitted === true;
}

function getIxChangeCount(): number {
  return (globalThis as any).__ixChangeCount;
}

function getIxChangeValue<T>(): T {
  return (globalThis as any).__ixChangeValue as T;
}

function createIxChangePromise<T>(el: Element): Promise<T> {
  return new Promise<T>((resolve) => {
    el.addEventListener('ixChange', ((e: CustomEvent) => {
      resolve(e.detail);
    }) as EventListener);
  });
}

function createValidityOrValueChangePromise(
  el: Element,
  eventTriggered: number
): Promise<{ event: string; count?: number }> {
  return new Promise((resolve) => {
    el.addEventListener('validityStateChange', () => {
      eventTriggered++;
      resolve({ event: 'validityStateChange', count: eventTriggered });
    });
    el.addEventListener('valueChange', () => {
      resolve({ event: 'valueChange' });
    });
  });
}

function createValidityOrValueChangePromiseSimple(
  el: Element
): Promise<{ event: string; count?: number }> {
  return new Promise((resolve) => {
    el.addEventListener('validityStateChange', () => {
      resolve({ event: 'validityStateChange' });
    });
    el.addEventListener('valueChange', () => {
      resolve({ event: 'valueChange' });
    });
  });
}

function setElementValue(el: Element, value: string): void {
  (el as any).value = value;
}

const getMessageIds = async (host: Locator) => ({
  errorId: await host
    .locator('ix-field-wrapper .error-message-container')
    .getAttribute('id')
    .then((id) => id ?? ''),
  helperId: await host
    .locator('ix-field-wrapper .helper-message-container')
    .getAttribute('id')
    .then((id) => id ?? ''),
});

test.describe('toggling required', () => {
  [
    'ix-input',
    'ix-number-input',
    'ix-textarea',
    'ix-select',
    'ix-time-input',
    'ix-datetime-input',
  ].forEach((selector) => {
    test(`${selector} - updates validation state immediately`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<${selector} invalid-text="Field is required"></${selector}>`
      );
      const host = page.locator(selector);
      const nativeInput = host.locator(getInputSelector(selector)).first();
      const invalidText = host
        .locator('ix-field-wrapper')
        .locator('ix-typography')
        .filter({ hasText: 'Field is required' });

      await expect(host).toHaveAttribute('hydrated');
      if (selector === 'ix-select') {
        await nativeInput.focus();
      } else {
        await nativeInput.fill('');
      }
      await nativeInput.blur();

      await host.evaluate((el: HTMLElement & { required: boolean }) => {
        el.required = true;
      });
      await expect(host).toHaveClass(/ix-invalid--required/);
      await expect(invalidText).toBeVisible();

      await host.evaluate((el: HTMLElement & { required: boolean }) => {
        el.required = false;
      });
      await expect(host).not.toHaveClass(/ix-invalid/);
      await expect(invalidText).toBeHidden();
    });
  });
});

test.describe('toggling required emits validityStateChange', () => {
  ['ix-input', 'ix-number-input', 'ix-textarea'].forEach((selector) => {
    test(selector, async ({ mount, page }) => {
      await mount(`<${selector}></${selector}>`);
      const host = page.locator(selector);
      const nativeInput = host.locator(getInputSelector(selector));

      await nativeInput.fill('');
      await nativeInput.blur();

      await host.evaluate((el: HTMLElement) => {
        el.dataset.emitted = '';
        el.addEventListener('validityStateChange', (event: Event) => {
          const { valueMissing } = (event as CustomEvent<ValidityState>).detail;
          el.dataset.emitted += valueMissing ? 'missing,' : 'valid,';
        });
      });

      await host.evaluate((el: HTMLElement & { required: boolean }) => {
        el.required = true;
      });
      await expect(host).toHaveAttribute('data-emitted', 'missing,');

      await host.evaluate((el: HTMLElement & { required: boolean }) => {
        el.required = false;
      });
      await expect(host).toHaveAttribute('data-emitted', 'missing,valid,');
    });
  });
});

test.describe('novalidate form', () => {
  ['ix-input', 'ix-number-input', 'ix-textarea'].forEach((selector) => {
    test(`${selector} - should not show validity feedback but still emit validityStateChange`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<form novalidate><${selector} required value="1"></${selector}></form>`
      );
      const host = page.locator(selector);
      const nativeInput = host.locator(getInputSelector(selector));

      await host.evaluate((el: HTMLElement) => {
        el.dataset.invalidCount = '0';
        el.addEventListener('validityStateChange', (event: Event) => {
          if ((event as CustomEvent<ValidityState>).detail?.valid) {
            el.dataset.validEmitted = 'true';
          } else {
            el.dataset.invalidCount = `${Number(el.dataset.invalidCount) + 1}`;
          }
        });
      });

      await nativeInput.fill('');
      await nativeInput.blur();

      await expect(host).toHaveAttribute('data-invalid-count', '1');
      await waitForRender(page);
      await expect(host).not.toHaveClass(/ix-invalid/);

      // Staying invalid must not re-emit the event
      await nativeInput.focus();
      await nativeInput.blur();
      await nativeInput.fill('2');
      await nativeInput.blur();

      await expect(host).toHaveAttribute('data-valid-emitted', 'true');
      await expect(host).toHaveAttribute('data-invalid-count', '1');
    });

    test(`${selector} - should clear built-in feedback once the form opts out`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<form><${selector} required value="1"></${selector}></form>`
      );
      const host = page.locator(selector);
      const nativeInput = host.locator(getInputSelector(selector));

      await nativeInput.fill('');
      await nativeInput.blur();
      await expect(host).toHaveClass(/ix-invalid--required/);

      await page
        .locator('form')
        .evaluate((form: HTMLFormElement) => (form.noValidate = true));
      await nativeInput.focus();
      await nativeInput.blur();

      await expect(host).not.toHaveClass(/ix-invalid/);
    });

    test(`${selector} - should emit validityStateChange when recovering after the form opts out`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<form><${selector} required value="1"></${selector}></form>`
      );
      const host = page.locator(selector);
      const nativeInput = host.locator(getInputSelector(selector));

      await host.evaluate((el: HTMLElement) => {
        el.dataset.emitted = '';
        el.addEventListener('validityStateChange', (event: Event) => {
          const { valid } = (event as CustomEvent<ValidityState>).detail;
          el.dataset.emitted += valid ? 'valid,' : 'invalid,';
        });
      });

      await nativeInput.fill('');
      await nativeInput.blur();
      await expect(host).toHaveAttribute('data-emitted', 'invalid,');

      await page
        .locator('form')
        .evaluate((form: HTMLFormElement) => (form.noValidate = true));
      await nativeInput.fill('2');
      await nativeInput.blur();

      await expect(host).toHaveAttribute('data-emitted', 'invalid,valid,');
    });

    test(`${selector} - should emit validityStateChange when recovering after the form opts back in`, async ({
      mount,
      page,
    }) => {
      await mount(
        `<form novalidate><${selector} required value="1"></${selector}></form>`
      );
      const host = page.locator(selector);
      const nativeInput = host.locator(getInputSelector(selector));

      await host.evaluate((el: HTMLElement) => {
        el.dataset.emitted = '';
        el.addEventListener('validityStateChange', (event: Event) => {
          const { valid } = (event as CustomEvent<ValidityState>).detail;
          el.dataset.emitted += valid ? 'valid,' : 'invalid,';
        });
      });

      await nativeInput.fill('');
      await nativeInput.blur();
      await expect(host).toHaveAttribute('data-emitted', 'invalid,');

      await page
        .locator('form')
        .evaluate((form: HTMLFormElement) => (form.noValidate = false));
      await nativeInput.fill('2');
      await nativeInput.blur();

      await expect(host).toHaveAttribute('data-emitted', 'invalid,valid,');
    });
  });

  // Only fields with `getValidityState` get `aria-invalid` from the validation hook
  test('ix-input - should sync aria-invalid on the native input once the form opts out', async ({
    mount,
    page,
  }) => {
    await mount('<form><ix-input required></ix-input></form>');
    const host = page.locator('ix-input');
    const nativeInput = host.locator('input');

    await expect(host).toHaveAttribute('hydrated', '');
    await nativeInput.focus();
    await nativeInput.blur();
    await expect(nativeInput).toHaveAttribute('aria-invalid', 'true');

    await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => (form.noValidate = true));
    await nativeInput.fill('2');

    await expect(nativeInput).not.toHaveAttribute('aria-invalid', 'true');
    await expect(host).not.toHaveClass(/ix-invalid/);
  });

  ['<form novalidate>', '<form>'].forEach((formTag) => {
    test(`ix-input - should keep consumer-set invalid state for assistive technology in ${formTag}`, async ({
      mount,
      page,
    }) => {
      await mount(
        `${formTag}<ix-input class="ix-invalid" invalid-text="Consumer error"></ix-input></form>`
      );
      const host = page.locator('ix-input');
      const nativeInput = host.locator('input');
      const errorId = await host
        .locator('ix-field-wrapper .error-message-container')
        .getAttribute('id')
        .then((id) => id ?? '');

      await nativeInput.fill('valid');
      await nativeInput.blur();

      await expect(host).toHaveClass(/ix-invalid/);
      await expect(nativeInput).toHaveAttribute('aria-invalid', 'true');
      await expect(nativeInput).not.toHaveAttribute('aria-describedby');
      await expect(nativeInput).toHaveAttribute(
        'aria-errormessage',
        new RegExp(`(^|\\s)${errorId}(\\s|$)`)
      );
    });
  });
});

test.describe('aria message references', () => {
  test('ix-input - should only swap generated message ids and keep other references', async ({
    mount,
    page,
  }) => {
    await mount('<ix-input required></ix-input>');
    const host = page.locator('ix-input');
    const nativeInput = host.locator('input');
    const { errorId, helperId } = await getMessageIds(host);

    await nativeInput.focus();
    await nativeInput.blur();
    await expect(nativeInput).toHaveAttribute('aria-errormessage', errorId);
    await expect(nativeInput).not.toHaveAttribute('aria-describedby');
    await nativeInput.evaluate((el) =>
      el.setAttribute('aria-describedby', 'consumer-description')
    );

    await nativeInput.fill('valid');
    await nativeInput.blur();

    await expect(nativeInput).not.toHaveAttribute('aria-errormessage');
    await expect(nativeInput).toHaveAttribute(
      'aria-describedby',
      `consumer-description ${helperId}`
    );

    await nativeInput.fill('');
    await nativeInput.blur();

    await expect(nativeInput).toHaveAttribute('aria-errormessage', errorId);
    await expect(nativeInput).toHaveAttribute(
      'aria-describedby',
      'consumer-description'
    );
  });

  test('ix-input - should drop the generated error reference once the form opts out', async ({
    mount,
    page,
  }) => {
    // Announced before it is touched, unlike a missing required value
    await mount(
      '<form><ix-input pattern="[0-9]+" value="abc"></ix-input></form>'
    );
    const host = page.locator('ix-input');
    const nativeInput = host.locator('input');
    const { errorId, helperId } = await getMessageIds(host);

    await nativeInput.focus();
    await nativeInput.blur();
    await expect(nativeInput).toHaveAttribute('aria-errormessage', errorId);
    await expect(nativeInput).not.toHaveAttribute('aria-describedby');

    await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => (form.noValidate = true));
    await nativeInput.focus();
    await nativeInput.blur();

    await expect(nativeInput).toHaveAttribute('aria-invalid', 'true');
    await expect(nativeInput).not.toHaveAttribute('aria-errormessage');
    await expect(nativeInput).toHaveAttribute('aria-describedby', helperId);
  });
});

test('validation classes are applied after the field was moved in the DOM', async ({
  mount,
  page,
}) => {
  await mount(`
    <div id="source"><ix-input invalid-text="Consumer error"></ix-input></div>
    <div id="target"></div>
  `);
  const host = page.locator('ix-input');
  await expect(host).toHaveAttribute('hydrated');

  await host.evaluate((el) => {
    el.ownerDocument.getElementById('target')?.appendChild(el);
  });
  await expect(page.locator('#target ix-input')).toBeAttached();
  await host.evaluate((el) => el.classList.add('ix-invalid'));

  await expect(
    host
      .locator('ix-field-wrapper')
      .locator('ix-typography')
      .filter({ hasText: 'Consumer error' })
  ).toBeVisible();
});

test.describe('ixChange event', () => {
  test.describe('on blur', () => {
    ['ix-input', 'ix-textarea'].forEach((selector) => {
      test(`${selector} - should emit ixChange on blur when value changed`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="initial"></${selector}>`);

        const component = page.locator(selector);
        const input = component.locator(getInputSelector(selector));

        const ixChangePromise = component.evaluate(
          createIxChangePromise<string>
        );

        await input.focus();
        await input.fill('changed');
        await input.blur();

        const emittedValue = await ixChangePromise;
        expect(emittedValue).toBe('changed');
      });

      test(`${selector} - should NOT emit ixChange on blur when value unchanged`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="initial"></${selector}>`);

        const component = page.locator(selector);
        const input = component.locator(getInputSelector(selector));

        await component.evaluate(setupIxChangeEmittedListener);

        await input.focus();
        await input.blur();

        const ixChangeEmitted = await page.evaluate(getIxChangeEmitted);
        expect(ixChangeEmitted).toBe(false);
      });
    });

    test('ix-number-input - should emit ixChange on blur when value changed', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input value="100"></ix-number-input>');

      const component = page.locator('ix-number-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(createIxChangePromise<number>);

      await input.focus();
      await input.fill('200');
      await input.blur();

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe(200);
    });

    test('ix-number-input - should NOT emit ixChange on blur when value unchanged', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input value="100"></ix-number-input>');

      const component = page.locator('ix-number-input');
      const input = component.locator('input');

      await component.evaluate(setupIxChangeEmittedListener);

      await input.focus();
      await input.blur();

      const ixChangeEmitted = await page.evaluate(getIxChangeEmitted);
      expect(ixChangeEmitted).toBe(false);
    });

    test('ix-datetime-input - should emit ixChange on blur when value changed', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(
        createIxChangePromise<string | undefined>
      );

      await input.focus();
      await input.fill('2024/06/15 14:30:00');
      await input.blur();

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe('2024/06/15 14:30:00');
    });

    test('ix-datetime-input - should NOT emit ixChange on blur when value unchanged', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');

      await component.evaluate(setupIxChangeEmittedListener);

      await input.focus();
      await input.blur();

      const ixChangeEmitted = await page.evaluate(getIxChangeEmitted);
      expect(ixChangeEmitted).toBe(false);
    });
  });

  test.describe('on Enter keydown', () => {
    test('ix-input - should emit ixChange on Enter when value changed', async ({
      mount,
      page,
    }) => {
      await mount('<ix-input value="initial"></ix-input>');

      const component = page.locator('ix-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(createIxChangePromise<string>);

      await input.focus();
      await input.fill('changed');
      await input.press('Enter');

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe('changed');
    });

    test('ix-input - should NOT double-emit ixChange on Enter then blur', async ({
      mount,
      page,
    }) => {
      await mount('<ix-input value="initial"></ix-input>');

      const component = page.locator('ix-input');
      const input = component.locator('input');

      await component.evaluate(setupIxChangeCountListener);

      await input.focus();
      await input.fill('changed');
      await input.press('Enter');
      await input.blur();

      const count = await page.evaluate(getIxChangeCount);
      expect(count).toBe(1);
    });

    test('ix-number-input - should emit ixChange on Enter when value changed', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input value="100"></ix-number-input>');

      const component = page.locator('ix-number-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(createIxChangePromise<number>);

      await input.focus();
      await input.fill('200');
      await input.press('Enter');

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe(200);
    });

    test('ix-number-input - should NOT double-emit ixChange on Enter then blur', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input value="100"></ix-number-input>');

      const component = page.locator('ix-number-input');
      const input = component.locator('input');

      await component.evaluate(setupIxChangeCountListener);

      await input.focus();
      await input.fill('200');
      await input.press('Enter');
      await input.blur();

      const count = await page.evaluate(getIxChangeCount);
      expect(count).toBe(1);
    });

    test('ix-textarea - should NOT emit ixChange on Enter (Enter creates newline)', async ({
      mount,
      page,
    }) => {
      await mount('<ix-textarea value="initial"></ix-textarea>');

      const component = page.locator('ix-textarea');
      const textarea = component.locator('textarea');

      await component.evaluate(setupIxChangeEmittedListener);

      await textarea.focus();
      await textarea.fill('changed');
      await textarea.press('Enter');

      const emitted = await page.evaluate(getIxChangeEmitted);
      expect(emitted).toBe(false);
    });
  });

  test.describe('on picker selection', () => {
    test('ix-time-input - should emit ixChange when time is picked', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-time-input format="HH:mm:ss" value="10:00:00"></ix-time-input>'
      );

      const component = page.locator('ix-time-input');
      const input = component.locator('input');
      const clockButton = component.getByTestId('open-time-picker');

      await component.evaluate(setupIxChangeValueListener);

      await input.focus();
      await clockButton.click();

      const dropdown = page.getByTestId('time-dropdown');
      await expect(dropdown).toBeVisible();

      const timePicker = component.locator('ix-time-picker');
      await timePicker.locator('[data-element-container-id="hour-12"]').click();
      await timePicker.getByRole('button', { name: 'Confirm' }).click();

      await page.waitForFunction(getIxChangeEmitted, { timeout: 5000 });

      const emittedValue = await page.evaluate(getIxChangeValue<string>);
      expect(emittedValue).toBeDefined();
      expect(typeof emittedValue).toBe('string');
      expect(emittedValue).toContain('12:');
    });

    test('ix-datetime-input - should emit ixChange when datetime is picked', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');
      const calendarButton = component.locator('ix-icon-button').first();

      await component.evaluate(setupIxChangeValueListener);

      await input.focus();
      await calendarButton.click();

      const dropdown = component.getByTestId('datetime-dropdown');
      await expect(dropdown).toBeVisible();

      // Select day
      await component.getByRole('gridcell', { name: /^15\s.+$/ }).click();

      // Select time
      await component.getByRole('option', { name: 'hr: 14' }).click();
      await component.getByRole('option', { name: 'min: 30' }).click();
      await component.getByRole('option', { name: 'sec: 45' }).click();

      await component.getByRole('button', { name: 'Done' }).click();

      await page.waitForFunction(getIxChangeEmitted, { timeout: 5000 });

      const emittedValue = await page.evaluate(getIxChangeValue<string>);
      expect(emittedValue).toBeDefined();
      expect(emittedValue).toBe('2024/05/15 14:30:45');
    });
  });

  test.describe('programmatic value changes', () => {
    ['ix-input', 'ix-number-input', 'ix-textarea'].forEach((selector) => {
      test(`${selector} - should NOT emit ixChange on programmatic value change`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="initial"></${selector}>`);

        const component = page.locator(selector);

        await component.evaluate(setupIxChangeEmittedListener);

        await component.evaluate(setElementValue, 'programmatic');

        await page.waitForTimeout(100);

        const emitted = await page.evaluate(getIxChangeEmitted);
        expect(emitted).toBe(false);
      });
    });

    test('ix-date-input - should NOT emit ixChange on programmatic value change', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-date-input format="yyyy/LL/dd" value="2024/01/01"></ix-date-input>'
      );

      const component = page.locator('ix-date-input');

      await component.evaluate(setupIxChangeEmittedListener);

      await component.evaluate((el: any) => {
        el.value = '2024/12/31';
      });

      await page.waitForTimeout(100);

      const emitted = await page.evaluate(getIxChangeEmitted);
      expect(emitted).toBe(false);
    });

    test('ix-time-input - should NOT emit ixChange on programmatic value change', async ({
      mount,
      page,
    }) => {
      await mount('<ix-time-input format="HH:mm:ss"></ix-time-input>');

      const component = page.locator('ix-time-input');

      await component.evaluate(setupIxChangeEmittedListener);

      await component.evaluate((el: any) => {
        el.value = '23:59:59';
      });

      await page.waitForTimeout(100);

      const emitted = await page.evaluate(getIxChangeEmitted);
      expect(emitted).toBe(false);
    });

    test('ix-datetime-input - should NOT emit ixChange on programmatic value change', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');

      await component.evaluate(setupIxChangeEmittedListener);

      await component.evaluate((el: any) => {
        el.value = '2024/12/31 23:59:59';
      });

      await page.waitForTimeout(100);

      const emitted = await page.evaluate(getIxChangeEmitted);
      expect(emitted).toBe(false);
    });
  });

  test.describe('disabled and readonly states', () => {
    ['ix-input', 'ix-number-input', 'ix-textarea'].forEach((selector) => {
      test(`${selector} - should NOT emit ixChange when disabled`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="initial" disabled></${selector}>`);

        const component = page.locator(selector);
        const input = component.locator(getInputSelector(selector));

        await component.evaluate(setupIxChangeEmittedListener);

        try {
          await input.focus({ timeout: 1000 });
        } catch {
          // Expected - disabled inputs cannot be focused
        }

        const emitted = await page.evaluate(getIxChangeEmitted);
        expect(emitted).toBe(false);
      });

      test(`${selector} - should NOT emit ixChange when readonly`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="initial" readonly></${selector}>`);

        const component = page.locator(selector);
        const input = component.locator(getInputSelector(selector));

        await component.evaluate(setupIxChangeEmittedListener);

        await input.focus();
        await input.blur();

        const emitted = await page.evaluate(getIxChangeEmitted);
        expect(emitted).toBe(false);
      });
    });

    test('ix-datetime-input - should NOT emit ixChange when disabled', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11" disabled></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');

      await component.evaluate(setupIxChangeEmittedListener);

      try {
        await input.focus({ timeout: 1000 });
      } catch {
        // Expected - disabled inputs cannot be focused
      }

      const emitted = await page.evaluate(getIxChangeEmitted);
      expect(emitted).toBe(false);
    });

    test('ix-datetime-input - should NOT emit ixChange when readonly', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11" readonly></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');

      await component.evaluate(setupIxChangeEmittedListener);

      await input.focus();
      await input.blur();

      const emitted = await page.evaluate(getIxChangeEmitted);
      expect(emitted).toBe(false);
    });
  });

  test.describe('empty value transitions', () => {
    ['ix-input', 'ix-textarea'].forEach((selector) => {
      test(`${selector} - should emit ixChange when changing from empty to value`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value=""></${selector}>`);

        const component = page.locator(selector);
        const input = component.locator(getInputSelector(selector));

        const ixChangePromise = component.evaluate(
          createIxChangePromise<string>
        );

        await input.focus();
        await input.fill('new value');
        await input.blur();

        const emittedValue = await ixChangePromise;
        expect(emittedValue).toBe('new value');
      });

      test(`${selector} - should emit ixChange when changing from value to empty`, async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="existing"></${selector}>`);

        const component = page.locator(selector);
        const input = component.locator(getInputSelector(selector));

        const ixChangePromise = component.evaluate(
          createIxChangePromise<string>
        );

        await input.focus();
        await input.fill('');
        await input.blur();

        const emittedValue = await ixChangePromise;
        expect(emittedValue).toBe('');
      });
    });

    test('ix-number-input - should emit ixChange when changing from empty to value', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input></ix-number-input>');

      const component = page.locator('ix-number-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(createIxChangePromise<number>);

      await input.focus();
      await input.fill('42');
      await input.blur();

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe(42);
    });

    test('ix-number-input - should emit ixChange when changing from value to empty', async ({
      mount,
      page,
    }) => {
      await mount('<ix-number-input value="100"></ix-number-input>');

      const component = page.locator('ix-number-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(
        createIxChangePromise<number | undefined>
      );

      await input.focus();
      await input.fill('');
      await input.blur();

      const emittedValue = await ixChangePromise;
      expect(
        emittedValue === undefined ||
          emittedValue === null ||
          Number.isNaN(emittedValue)
      ).toBe(true);
    });

    test('ix-datetime-input - should emit ixChange when changing from empty to value', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss"></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(
        createIxChangePromise<string | undefined>
      );

      await input.focus();
      await input.fill('2024/06/15 14:30:00');
      await input.blur();

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe('2024/06/15 14:30:00');
    });

    test('ix-datetime-input - should emit ixChange when changing from value to empty', async ({
      mount,
      page,
    }) => {
      await mount(
        '<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>'
      );

      const component = page.locator('ix-datetime-input');
      const input = component.locator('input');

      const ixChangePromise = component.evaluate(
        createIxChangePromise<string | undefined>
      );

      await input.focus();
      await input.fill('');
      await input.blur();

      const emittedValue = await ixChangePromise;
      expect(emittedValue).toBe('');
    });
  });
});

test.describe('prevent initial require validation', async () => {
  [
    'ix-input',
    'ix-number-input',
    'ix-date-input',
    'ix-select',
    'ix-textarea',
  ].forEach((selector) => {
    test(`${selector} - should not show validation on initial load`, async ({
      mount,
      page,
    }) => {
      const template =
        selector === 'ix-number-input'
          ? `<${selector} required value="undefined"></${selector}>`
          : `<${selector} required value=""></${selector}>`;

      await mount(template);

      const inputComponent = page.locator(selector);
      const input = inputComponent.locator(getInputSelector(selector));

      await expect(inputComponent).toBeVisible();
      await expect(inputComponent).not.toHaveClass(/ix-invalid/);

      await input.focus();
      await input.blur();

      await expect(inputComponent).toHaveClass(/ix-invalid/);
    });
  });

  // Only fields with `getValidityState` get `aria-invalid` from the validation hook
  ['ix-input', 'ix-date-input'].forEach((selector) => {
    test(`${selector} - should not mark the native control invalid on initial load`, async ({
      mount,
      page,
    }) => {
      await mount(`<${selector} required></${selector}>`);

      const inputComponent = page.locator(selector);
      const input = inputComponent.locator('input');
      const { helperId } = await getMessageIds(inputComponent);

      // The helper message is referenced at the end of the validation run
      await expect(input).toHaveAttribute('aria-describedby', helperId);
      await expect(input).not.toHaveAttribute('aria-invalid', 'true');
      await expect(input).not.toHaveAttribute('aria-errormessage');
    });
  });

  test('ix-input - should keep a consumer-set invalid state before it is touched', async ({
    mount,
    page,
  }) => {
    await mount(
      '<ix-input required class="ix-invalid" invalid-text="Server error"></ix-input>'
    );

    const inputComponent = page.locator('ix-input');
    const input = inputComponent.locator('input');
    const { errorId } = await getMessageIds(inputComponent);

    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAttribute(
      'aria-errormessage',
      new RegExp(String.raw`(^|\s)${errorId}(\s|$)`)
    );
    await expect(input).not.toHaveAttribute('aria-describedby');
  });

  test('ix-input - should mark the native control invalid once touched', async ({
    mount,
    page,
  }) => {
    await mount('<ix-input required></ix-input>');

    const inputComponent = page.locator('ix-input');
    const input = inputComponent.locator('input');

    await expect(inputComponent).toBeVisible();
    await input.focus();
    await input.blur();

    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAttribute(
      'aria-errormessage',
      /^ix-component-ix-field-wrapper-.*/
    );
  });

  test('ix-date-input - should mark unparsable text invalid before it is touched', async ({
    mount,
    page,
  }) => {
    await mount('<ix-date-input required></ix-date-input>');

    const input = page.locator('ix-date-input').locator('input');

    await input.fill('invalid-date');

    await expect(input).toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe('clear() method', () => {
  const clearTestConfigs = [
    {
      selector: 'ix-input',
      initialValue: 'test',
      validValue: 'valid',
      valueWithInitial: 'initial',
      expectedClearedValue: '',
    },
    {
      selector: 'ix-number-input',
      initialValue: '42',
      validValue: '100',
      valueWithInitial: '100',
      expectedClearedValue: 0,
    },
    {
      selector: 'ix-textarea',
      initialValue: 'test',
      validValue: 'valid',
      valueWithInitial: 'initial',
      expectedClearedValue: '',
    },
  ];

  clearTestConfigs.forEach(
    ({
      selector,
      initialValue,
      validValue,
      valueWithInitial,
      expectedClearedValue,
    }) => {
      test.describe(selector, () => {
        test('should clear value and reset validation state', async ({
          mount,
          page,
          makeAxeBuilder,
        }) => {
          await mount(
            `<${selector} label="Required value" required value="${initialValue}"></${selector}>`
          );

          const component = page.locator(selector);
          await expect(component).toHaveAttribute('hydrated', '');
          const input = component.locator(getInputSelector(selector));

          await input.fill('');
          await input.blur();
          await expect(component).toHaveClass(/ix-invalid/);

          await input.fill(validValue);
          await input.blur();
          await expect(component).not.toHaveClass(/ix-invalid/);

          await component.evaluate((el: ClearableInput) => el.clear());

          await expect(input).toHaveValue('');
          await expect(component).not.toHaveClass(/ix-invalid/);
          await expect(input).not.toHaveAttribute('data-ix-touched');
          expect(
            await component.evaluate((el: ClearableInput) => el.isTouched())
          ).toBe(false);
          expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
        });

        test('should emit valueChange event when cleared', async ({
          mount,
          page,
        }) => {
          await mount(
            `<${selector} value="${valueWithInitial}"></${selector}>`
          );

          const component = page.locator(selector);
          await expect(component).toHaveAttribute('hydrated', '');

          const emittedValues = await component.evaluate(
            async (el: ClearableInput) => {
              const values: Array<string | number | undefined> = [];
              el.addEventListener('valueChange', (event: Event) =>
                values.push(
                  (event as CustomEvent<string | number | undefined>).detail
                )
              );
              await el.clear();
              return values;
            }
          );
          expect(emittedValues).toEqual([expectedClearedValue]);
        });

        test('should remove invalid class when clearing invalid field', async ({
          mount,
          page,
          makeAxeBuilder,
        }) => {
          await mount(
            `<${selector} label="Required value" required></${selector}>`
          );

          const component = page.locator(selector);
          await expect(component).toHaveAttribute('hydrated', '');
          const input = component.locator(getInputSelector(selector));

          await input.focus();
          await input.fill('');
          await input.blur();
          await expect(component).toHaveClass(/ix-invalid--required/);

          await component.evaluate((el: ClearableInput) => el.clear());
          await expect(component).not.toHaveClass(/ix-invalid/);
          expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
        });

        test('clears native and form values before resolving, including repeated clears', async ({
          mount,
          page,
        }) => {
          await mount(
            `<form><${selector} name="field" required value="${initialValue}"></${selector}></form>`
          );
          const component = page.locator(selector);
          await expect(component).toHaveAttribute('hydrated', '');
          const input = component.locator(getInputSelector(selector));
          await input.fill('');
          await input.blur();
          await input.fill(validValue);
          await input.fill('');

          for (let i = 0; i < 2; i++) {
            const result = await component.evaluate(
              async (el: ClearableInput) => {
                (await el.getNativeInputElement()).value = '123';
                await el.clear();
                const form = el.closest('form');
                if (!form) {
                  throw new Error('Expected the input to be inside a form');
                }
                return {
                  value: (await el.getNativeInputElement()).value,
                  formValue: new FormData(form).get('field'),
                  touched: await el.isTouched(),
                };
              }
            );
            expect(result).toEqual({
              value: '',
              formValue: '',
              touched: false,
            });
            await expect(component).not.toHaveClass(/ix-invalid/);
          }
          await input.focus();
          await input.blur();
          await expect(component).toHaveClass(/ix-invalid--required/);
        });

        test('preserves consumer validation classes when cleared', async ({
          mount,
          page,
        }) => {
          await mount(
            `<${selector} class="ix-invalid" value="${initialValue}"></${selector}>`
          );
          const component = page.locator(selector);
          await expect(component).toHaveAttribute('hydrated', '');
          await component.evaluate((el: ClearableInput) => el.clear());
          await expect(component).toHaveClass(/\bix-invalid\b/);
        });

        for (const required of [true, false]) {
          test(`programmatic empty values preserve touched validation (required=${required})`, async ({
            mount,
            page,
          }) => {
            await mount(
              `<form><${selector} name="field" ${
                required ? 'required' : ''
              } value="${initialValue}"></${selector}></form>`
            );
            const component = page.locator(selector);
            const input = component.locator(getInputSelector(selector));
            await expect(component).toHaveAttribute('hydrated', '');
            await input.focus();
            await input.blur();
            await component.evaluate((el: ClearableInput) => {
              if (el.tagName === 'IX-NUMBER-INPUT') {
                (el as HTMLIxNumberInputElement).value = undefined;
              } else {
                (el as HTMLIxInputElement | HTMLIxTextareaElement).value = '';
              }
            });
            await expect(input).toHaveValue('');
            if (required) {
              await expect(component).toHaveClass(/ix-invalid/);
            } else {
              await expect(component).not.toHaveClass(/ix-invalid/);
            }
            expect(
              await page
                .locator('form')
                .evaluate((form: HTMLFormElement) =>
                  new FormData(form).get('field')
                )
            ).toBe('');
          });
        }
      });
    }
  );
});

test.describe('getValidityState() method', () => {
  ['ix-input', 'ix-number-input', 'ix-textarea'].forEach((selector) => {
    test.describe(selector, () => {
      test('should return valid state when field is valid', async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} value="100"></${selector}>`);

        const component = page.locator(selector);
        await expect(component).toHaveAttribute('hydrated', '');

        const validityState = await component.evaluate(
          async (el: ClearableInput) => {
            const state = await el.getValidityState();
            return { valid: state.valid, valueMissing: state.valueMissing };
          }
        );

        expect(validityState.valid).toBe(true);
        expect(validityState.valueMissing).toBe(false);
      });

      test('should return invalid state when required field is empty', async ({
        mount,
        page,
      }) => {
        await mount(`<${selector} required></${selector}>`);

        const component = page.locator(selector);
        await expect(component).toHaveAttribute('hydrated', '');

        await component.locator(getInputSelector(selector)).fill('');
        const validityState = await component.evaluate(
          async (el: ClearableInput) => {
            const state = await el.getValidityState();
            return { valid: state.valid, valueMissing: state.valueMissing };
          }
        );

        expect(validityState.valid).toBe(false);
        expect(validityState.valueMissing).toBe(true);
      });
    });
  });
});

test('number input preserves decimal typing after being touched', async ({
  mount,
  page,
}) => {
  await mount('<ix-number-input value="1" step="0.01"></ix-number-input>');
  const component = page.locator('ix-number-input');
  await expect(component).toHaveAttribute('hydrated', '');
  const input = component.getByRole('spinbutton');
  await input.focus();
  await input.blur();
  await input.focus();
  await input.press('End');
  await input.press('.');
  await input.press('0');
  await input.press('5');
  await expect(input).toHaveValue('1.05');
  await expect(component).toHaveJSProperty('value', 1.05);
});

for (const allowEmptyValueChange of [true, false]) {
  test(`number clear() respects allowEmptyValueChange=${allowEmptyValueChange}`, async ({
    mount,
    page,
  }) => {
    await mount(
      `<ix-number-input value="42" ${
        allowEmptyValueChange ? 'allow-empty-value-change' : ''
      }></ix-number-input>`
    );
    const component = page.locator('ix-number-input');
    await expect(component).toHaveAttribute('hydrated', '');
    const values = await component.evaluate(
      async (el: HTMLIxNumberInputElement) => {
        const events: Array<number | undefined> = [];
        el.addEventListener('valueChange', (event) =>
          events.push(event.detail)
        );
        await el.clear();
        return events;
      }
    );
    expect(values).toEqual([allowEmptyValueChange ? null : 0]);
    await expect(component.locator('input')).toHaveValue('');
    await expect(component).toHaveJSProperty('value', undefined);
  });
}
