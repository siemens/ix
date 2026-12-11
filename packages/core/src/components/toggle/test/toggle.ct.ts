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
  expectFormValue,
  preventFormSubmission,
  regressionTest,
} from '@utils/test';

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(
    `<ix-toggle text-on="On" text-off="Off" aria-label="Wi-Fi"></ix-toggle>`
  );

  const unchecked = await makeAxeBuilder().analyze();
  expect(unchecked.violations).toEqual([]);

  await page.getByRole('switch', { name: 'Wi-Fi' }).click();
  await expect(page.locator('ix-toggle')).toHaveAttribute(
    'aria-checked',
    'true'
  );

  const checked = await makeAxeBuilder().analyze();
  expect(checked.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-toggle></ix-toggle>`);
  const toggle = page.locator('ix-toggle');
  await expect(toggle).toHaveAttribute('hydrated');
  await expect(toggle).toBeVisible();
});

regressionTest(
  'preserves host switch semantics after dynamic ARIA updates',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`<ix-toggle aria-label="Initial"></ix-toggle>`);
    const host = page.locator('ix-toggle');
    await expect(host).toHaveAttribute('hydrated');
    await expect(host).toHaveRole('switch');

    for (const label of ['Updated', 'Updated again']) {
      await host.evaluate(
        (element, label) => element.setAttribute('aria-label', label),
        label
      );
      const control = page.getByRole('switch', { name: label });
      await expect(control).toBeVisible();
      await control.click();
      await expect(control).toHaveAccessibleName(label);
      expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
    }

    await host.evaluate((element) =>
      element.setAttribute('aria-description', 'Details')
    );
    await expect(host).toHaveAccessibleDescription('Details');
    await host.evaluate((element) =>
      element.removeAttribute('aria-description')
    );
    await expect(host).not.toHaveAttribute('aria-description');
    await expect(host).toHaveRole('switch');
  }
);

regressionTest('should toggle', async ({ mount, page }) => {
  await mount(`<ix-toggle></ix-toggle>`);
  const toggle = page.locator('ix-toggle');
  await expect(toggle).toHaveAttribute('hydrated');
  await toggle.click();

  await expect(toggle).toHaveJSProperty('checked', true);
});

regressionTest(
  'should not toggle - default prevented',
  async ({ mount, page }) => {
    await mount(`<ix-toggle></ix-toggle>`);
    const toggle = page.locator('ix-toggle');

    await toggle.evaluate((t) => {
      t.addEventListener('checkedChange', (e) => {
        e.preventDefault();
      });
    });

    await expect(toggle).toHaveAttribute('hydrated');

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', false);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(toggle.locator('.switch')).not.toHaveClass(/checked/);
  }
);

regressionTest(
  'cancelled checkedChange reverts a checked value set in the handler',
  async ({ mount, page }) => {
    await mount(`<ix-toggle aria-label="Case B"></ix-toggle>`);
    const toggle = page.locator('ix-toggle');
    await expect(toggle).toHaveAttribute('hydrated');

    await toggle.evaluate((element) => {
      element.addEventListener('checkedChange', (event) => {
        (event.target as HTMLIxToggleElement).checked = true;
        event.preventDefault();
      });
    });

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', false);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(toggle.locator('.switch')).not.toHaveClass(/checked/);
  }
);

regressionTest(
  'keeps a checked value set in the handler when the event is not cancelled',
  async ({ mount, page }) => {
    await mount(`<ix-toggle aria-label="Case B"></ix-toggle>`);
    const toggle = page.locator('ix-toggle');
    await expect(toggle).toHaveAttribute('hydrated');

    await toggle.evaluate((element) => {
      element.addEventListener('checkedChange', (event) => {
        (event.target as HTMLIxToggleElement).checked = false;
      });
    });

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', false);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
  }
);

regressionTest(
  'cancelled checkedChange restores the indeterminate state',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle indeterminate aria-label="Mixed switch"></ix-toggle>`
    );
    const toggle = page.locator('ix-toggle');
    await expect(toggle).toHaveAttribute('hydrated');

    await toggle.evaluate((element) => {
      element.addEventListener('checkedChange', (event) => {
        event.preventDefault();
      });
    });

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', false);
    await expect(toggle).toHaveJSProperty('indeterminate', true);
    await expect(toggle).toHaveAttribute('aria-checked', 'mixed');
    await expect(toggle.locator('.switch')).toHaveClass(/indeterminate/);
  }
);

regressionTest(
  'cancelled checkedChange keeps the previous form value',
  async ({ mount, page }) => {
    await mount(
      `<form><ix-toggle name="my-field-name" aria-label="Form"></ix-toggle></form>`
    );
    const form = page.locator('form');
    const toggle = page.locator('ix-toggle');
    await expect(toggle).toHaveAttribute('hydrated');
    await preventFormSubmission(form);

    await toggle.evaluate((element) => {
      element.addEventListener('checkedChange', (event) => {
        (event.target as HTMLIxToggleElement).checked = true;
        event.preventDefault();
      });
    });

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', false);
    await expectFormValue(form, 'my-field-name', null);
  }
);

regressionTest(
  'a checked value set after a cancelled checkedChange is kept',
  async ({ mount, page }) => {
    await mount(`<ix-toggle aria-label="Case C"></ix-toggle>`);
    const toggle = page.locator('ix-toggle');
    await expect(toggle).toHaveAttribute('hydrated');

    await toggle.evaluate((element) => {
      element.addEventListener('checkedChange', (event) => {
        event.preventDefault();
        const target = event.target as HTMLIxToggleElement;
        setTimeout(() => {
          target.checked = true;
        });
      });
    });

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', true);
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
  }
);

regressionTest('should not toggle if disabled', async ({ mount, page }) => {
  await mount(`<ix-toggle disabled></ix-toggle>`);
  const toggle = page.locator('ix-toggle');
  await expect(toggle).toHaveAttribute('hydrated');
  await toggle.click({
    force: true,
  });

  await expect(toggle).toHaveJSProperty('checked', false);
});

regressionTest(
  'should be toggled ON after indeterminate',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle indeterminate aria-label="Test switch"></ix-toggle>`
    );
    const toggle = page.locator('ix-toggle');
    await expect(toggle).toHaveAttribute('hydrated');
    await expect(toggle).toHaveJSProperty('indeterminate', true);
    await expect(toggle).toHaveJSProperty('checked', false);
    await expect(toggle).toHaveAttribute('aria-checked', 'mixed');
    await expect(toggle).toHaveAttribute('aria-label', 'Test switch');

    await toggle.click();

    await expect(toggle).toHaveJSProperty('checked', true);
    await expect(toggle).toHaveJSProperty('indeterminate', false);
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(toggle).toHaveAttribute('aria-label', 'Test switch');
  }
);

regressionTest(`form-ready`, async ({ mount, page }) => {
  await mount(`<form><ix-toggle name="my-field-name"></ix-toggle></form>`);

  const formElement = page.locator('form');
  preventFormSubmission(formElement);
  await page.locator('ix-toggle').click();

  await expectFormValue(formElement, 'my-field-name', 'on');
});

regressionTest(`form-ready with value`, async ({ mount, page }) => {
  await mount(
    `<form><ix-toggle name="my-field-name" value="custom-value"></ix-toggle></form>`
  );

  const formElement = page.locator('form');
  preventFormSubmission(formElement);
  await page.locator('ix-toggle').click();

  await expectFormValue(formElement, 'my-field-name', 'custom-value');
});

regressionTest(`form-ready default active`, async ({ mount, page }) => {
  await mount(
    `<form><ix-toggle name="my-field-name" checked></ix-toggle></form>`
  );

  const toggle = page.locator('ix-toggle');
  await expect(toggle).toHaveAttribute('hydrated');
  await expect(toggle).toHaveJSProperty('checked', true);

  const formElement = page.locator('form');
  preventFormSubmission(formElement);
  await expectFormValue(formElement, 'my-field-name', 'on');
});

regressionTest(
  'should expose stable name via aria-label for accessible queries',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle text-on="Enabled" text-off="Disabled" aria-label="Power"></ix-toggle>`
    );
    const toggleByRole = page.getByRole('switch', { name: 'Power' });
    await expect(toggleByRole).toBeVisible();
  }
);

regressionTest(
  'should be directly clickable via host element with accessible query',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle text-on="On" text-off="Off" aria-label="Notifications"></ix-toggle>`
    );
    const host = page.locator('ix-toggle');
    const sw = page.getByRole('switch', { name: 'Notifications' });
    await expect(sw).toBeVisible();
    await expect(host).toHaveJSProperty('checked', false);
    await sw.click();
    await expect(host).toHaveJSProperty('checked', true);
    await expect(
      page.getByRole('switch', { name: 'Notifications' })
    ).toBeVisible();
  }
);

regressionTest(
  'should keep a stable accessible name; state only in aria-checked',
  async ({ mount, page }) => {
    await mount(`<ix-toggle aria-label="Wi-Fi"></ix-toggle>`);
    const host = page.locator('ix-toggle');
    await expect(host).toHaveAttribute('aria-label', 'Wi-Fi');
    await expect(host).toHaveAttribute('aria-checked', 'false');

    await host.click();

    await expect(host).toHaveAttribute('aria-checked', 'true');
    await expect(host).toHaveAttribute('aria-label', 'Wi-Fi');
  }
);

regressionTest(
  'should respect disabled state when clicking via accessible query',
  async ({ mount, page }) => {
    await mount(
      `<ix-toggle text-on="On" text-off="Off" disabled aria-label="Option"></ix-toggle>`
    );
    const toggle = page.getByRole('switch', { name: 'Option' });
    await toggle.click({ force: true });
    await expect(toggle).toHaveJSProperty('checked', false);
  }
);
