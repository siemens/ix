/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { iconRocket } from '@siemens/ix-icons/icons';
import { expectAccessibleNode, regressionTest } from '@utils/test';

declare global {
  interface Window {
    submitCount: number;
    isFormSubmitted: boolean;
  }
}

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`<ix-button>Content</ix-button>`);
  expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-button>Content</ix-button>`);
  const button = page.locator('ix-button');
  await expect(button).toHaveAttribute('hydrated');
});

regressionTest(
  'exposes the tooltip description before focus and while open',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-button id="save" aria-describedby="save-tip">Save</ix-button>
      <ix-tooltip id="save-tip" for="#save">Save the item</ix-tooltip>
    `);
    const button = page.getByRole('button', { name: 'Save' });
    await expect(page.locator('#save')).not.toHaveAttribute('aria-describedby');
    await expect(page.locator('ix-tooltip')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    const expectSave = () =>
      expectAccessibleNode(page, {
        role: 'button',
        name: 'Save',
        description: 'Save the item',
      });
    await expectSave();
    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
    await button.focus();
    await expect(page.getByRole('tooltip')).toHaveCount(1);
    await expectSave();
    await page
      .locator('#save')
      .evaluate((el) => el.setAttribute('href', '#saved'));
    await expect(page.locator('ix-button a')).toBeAttached();
    await expectSave();
  }
);

regressionTest(
  'resolves references on the first reconnect after a detached render',
  async ({ mount, page }) => {
    await mount(`<span id="label">Label</span>
      <ix-button aria-labelledby="label">Fallback</ix-button>`);
    await expectAccessibleNode(page, { role: 'button', name: 'Label' });
    const host = await page.locator('ix-button').elementHandle();
    if (!host) throw new Error('Missing button');
    await host.evaluate((el) => {
      el.remove();
      el.setAttribute('href', '#save');
    });
    await expect
      .poll(() => host.evaluate((el) => !!el.shadowRoot?.querySelector('a')))
      .toBe(true);
    await host.evaluate((el) => document.body.append(el));
    await expectAccessibleNode(page, { role: 'button', name: 'Label' });
  }
);

regressionTest(
  'does not reuse a removed label under a different ID',
  async ({ mount, page }) => {
    await mount(`<span id="label">Label</span>
      <ix-button aria-labelledby="label">Fallback</ix-button>`);
    await expectAccessibleNode(page, { role: 'button', name: 'Label' });
    const label = await page.locator('#label').elementHandle();
    if (!label) throw new Error('Missing label');
    await label.evaluate((el) => el.remove());
    await expectAccessibleNode(page, { role: 'button', name: 'Fallback' });
    await label.evaluate((el) => {
      el.id = 'unrelated';
      el.textContent = 'Unrelated';
      document.body.append(el);
    });
    await expectAccessibleNode(page, { role: 'button', name: 'Fallback' });
  }
);

regressionTest(
  'toggles relocated and pending attributes as one logical value',
  async ({ mount, page }) => {
    await mount(`<ix-button aria-label="Original">Fallback</ix-button>`);
    const host = page.locator('ix-button');
    const button = host.getByRole('button');
    await expect(button).toHaveAccessibleName('Original');
    expect(
      await host.evaluate((el) => el.toggleAttribute('ARIA-LABEL', true))
    ).toBe(true);
    await expect(button).toHaveAccessibleName('Original');
    expect(
      await host.evaluate((el) => {
        el.setAttribute('aria-label', 'New');
        return el.toggleAttribute('aria-label');
      })
    ).toBe(false);
    await expect(button).toHaveAccessibleName('Fallback');
  }
);

regressionTest(
  'limits removal hooks to instances with relocated attributes',
  async ({ mount, page }) => {
    await mount(
      `<ix-button id="send" aria-live="polite" aria-disabled="true" aria-label="Send">Submit</ix-button>
       <ix-button id="other" aria-live="off">Other</ix-button>`
    );
    const host = page.locator('#send');
    const control = host.getByRole('button', { name: 'Send' });
    await expect(control).toHaveAttribute('aria-disabled', 'false');
    await expect(host).toHaveAttribute('aria-disabled', 'true');
    await expect(host).toHaveAttribute('aria-live', 'polite');
    await expect(control).not.toHaveAttribute('aria-live');
    expect(
      await host.evaluate((el) => {
        const prototype = Object.getPrototypeOf(el);
        return ['removeAttribute', 'toggleAttribute', 'ariaLabel'].filter(
          (name) => Object.prototype.hasOwnProperty.call(prototype, name)
        );
      })
    ).toEqual([]);
    expect(
      await page
        .locator('#other')
        .evaluate(
          (el) =>
            el.removeAttribute === Element.prototype.removeAttribute &&
            el.toggleAttribute === Element.prototype.toggleAttribute
        )
    ).toBe(true);
    expect(
      await host.evaluate((el) =>
        Object.prototype.hasOwnProperty.call(el, 'ariaLive')
      )
    ).toBe(false);
    await host.evaluate((el) => el.toggleAttribute('aria-label', false));
    await expect(host.getByRole('button')).toHaveAccessibleName('Submit');
  }
);

regressionTest(
  'forwards dynamic ARIA attributes only to the inner control',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`<ix-button aria-label="Initial">Content</ix-button>`);
    const host = page.locator('ix-button');
    const control = host.getByRole('button');
    await expect(host).toHaveAttribute('hydrated');
    await expect(control).toHaveAttribute('aria-label', 'Initial');
    await expect(host).not.toHaveAttribute('aria-label');

    for (const attribute of [
      'aria-label',
      'aria-expanded',
      'aria-pressed',
      'aria-current',
    ]) {
      for (const value of ['true', 'false', 'false', '']) {
        await host.evaluate(
          (element, { attribute, value }) =>
            element.setAttribute(attribute, value),
          { attribute, value }
        );
        await expect(control).toHaveAttribute(attribute, value);
        await expect(host).not.toHaveAttribute(attribute);
      }

      await host.evaluate(
        (element, attribute) => element.removeAttribute(attribute),
        attribute
      );
      await expect(control).not.toHaveAttribute(attribute);
    }

    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
  }
);

regressionTest(
  'clears forwarded ARIA when reflected properties are set to null',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-button aria-label="Initial" aria-expanded="false" aria-pressed="false"
        aria-current="false" aria-description="Initial"
        aria-braillelabel="Initial">Content</ix-button>
    `);
    const host = page.locator('ix-button');
    const control = host.getByRole('button');
    await expect(host).toHaveAttribute('hydrated');

    for (const [attribute, property] of [
      ['aria-label', 'ariaLabel'],
      ['aria-expanded', 'ariaExpanded'],
      ['aria-pressed', 'ariaPressed'],
      ['aria-current', 'ariaCurrent'],
      ['aria-description', 'ariaDescription'],
      ['aria-braillelabel', 'ariaBrailleLabel'],
    ] as const) {
      await expect(control).toHaveAttribute(attribute);
      await expect(host).not.toHaveAttribute(attribute);

      for (const value of ['true', 'false', 'false', '']) {
        await host.evaluate(
          (element, { property, value }) => {
            Reflect.set(element, property, value);
          },
          { property, value }
        );
        await expect(control).toHaveAttribute(attribute, value);
        await expect(host).not.toHaveAttribute(attribute);
        await host.evaluate((element, property) => {
          Reflect.set(element, property, null);
        }, property);
        await expect(control).not.toHaveAttribute(attribute);
        await expect(host).not.toHaveAttribute(attribute);
      }
    }

    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
  }
);

regressionTest(
  'tracks external ID lists, ID changes and unsupported reference properties',
  async ({ mount, page }) => {
    await mount(`
      <ix-button aria-controls="second first" aria-details="first"
        aria-flowto="second first" aria-owns="second" aria-errormessage="first">Open</ix-button>
      <div id="first">First</div><div id="second">Second</div>
    `);
    const host = page.locator('ix-button');
    const button = host.getByRole('button');
    const relationships = () =>
      button.evaluate((el) => {
        const ids = (property: string, attribute: string) => {
          const elements: readonly Element[] | null = Reflect.get(el, property);
          return property in el
            ? (elements?.map((node) => node.id) ?? [])
            : (el.getAttribute(attribute)?.split(' ') ?? []);
        };
        return [
          ids('ariaControlsElements', 'aria-controls'),
          ids('ariaDetailsElements', 'aria-details'),
          ids('ariaFlowToElements', 'aria-flowto'),
          ids('ariaOwnsElements', 'aria-owns'),
          ids('ariaErrorMessageElements', 'aria-errormessage'),
        ];
      });
    const initial = [
      ['second', 'first'],
      ['first'],
      ['second', 'first'],
      ['second'],
      ['first'],
    ];
    await expect.poll(relationships).toEqual(initial);
    await page.locator('#first').evaluate((el) => (el.id = 'renamed'));
    await expect
      .poll(relationships)
      .toEqual([['second'], [], ['second'], ['second'], []]);
    await page.locator('#renamed').evaluate((el) => (el.id = 'first'));
    await expect.poll(relationships).toEqual(initial);
    await host.evaluate((el) => {
      for (const name of [
        'aria-controls',
        'aria-details',
        'aria-flowto',
        'aria-owns',
        'aria-errormessage',
      ])
        el.removeAttribute(name);
    });
    await expect.poll(relationships).toEqual([[], [], [], [], []]);
  }
);

regressionTest(
  'retains direct element references without IDs and clears them through native setters',
  async ({ mount, page }) => {
    await mount(
      `<span hidden>First</span><span hidden>Second</span><ix-button>Save</ix-button>`
    );
    const host = page.locator('ix-button');
    const button = host.getByRole('button');
    const descriptions = () =>
      button.evaluate(
        (
          el: HTMLElement & {
            ariaDescribedByElements?: readonly Element[] | null;
          }
        ) => el.ariaDescribedByElements?.map((node) => node.textContent) ?? []
      );
    for (const text of ['First', 'Second']) {
      await host.evaluate((el, label) => {
        const target = Array.from(document.querySelectorAll('span')).find(
          (node) => node.textContent === label
        );
        if (!target) throw new Error(`Missing description: ${label}`);
        Reflect.set(el, 'ariaDescribedByElements', [target]);
      }, text);
      await expect.poll(descriptions).toEqual([text]);
      await expect(host).not.toHaveAttribute('aria-describedby');
    }
    await host.evaluate((el) =>
      Reflect.set(el, 'ariaDescribedByElements', null)
    );
    await expect.poll(descriptions).toEqual([]);
  }
);

regressionTest(
  'preserves reapplied ARIA after reconnecting with a shared observer',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <div>
        <ix-button id="reconnected" aria-label="Initial">Content</ix-button>
        <ix-button id="other">Other</ix-button>
      </div>
    `);
    const host = page.locator('#reconnected');
    const control = host.getByRole('button');
    await expect(host).toHaveAttribute('hydrated');
    await expect(page.locator('#other')).toHaveAttribute('hydrated');
    await expect(control).toHaveAccessibleName('Initial');

    await host.evaluate((element) => {
      const parent = element.parentElement;
      if (!parent) {
        throw new Error('Expected the button to have a parent before removal');
      }
      element.remove();
      element.removeAttribute('aria-label');
      element.setAttribute('aria-label', 'Reapplied');
      parent.appendChild(element);
    });

    await expect(control).toHaveAttribute('aria-label', 'Reapplied');
    await expect(control).toHaveAccessibleName('Reapplied');
    await expect(host).not.toHaveAttribute('aria-label');
    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);

    await host.evaluate((element) => element.removeAttribute('aria-label'));
    await expect(control).not.toHaveAttribute('aria-label');
  }
);

regressionTest(
  'all button variants follow default and compact density',
  async ({ mount, page }) => {
    const variants = [
      'primary',
      'secondary',
      'tertiary',
      'subtle-primary',
      'subtle-secondary',
      'subtle-tertiary',
      'danger-primary',
      'danger-secondary',
      'danger-tertiary',
    ];

    await mount(
      `<div style="display: flex; gap: 8px; flex-wrap: wrap;">${variants
        .map(
          (variant) => `<ix-button variant="${variant}">${variant}</ix-button>`
        )
        .join('')}</div>`
    );

    const buttons = page.locator('ix-button');
    await expect(buttons).toHaveCount(variants.length);
    for (const button of await buttons.all()) {
      await expect(button).toHaveCSS('height', '32px');
    }

    await page.locator('body').evaluate((body) => {
      body.setAttribute('data-ix-density', 'compact');
    });

    for (const button of await buttons.all()) {
      await expect(button).toHaveCSS('height', '24px');
    }
  }
);

regressionTest(
  'uses density spacing tokens for button internals',
  async ({ mount, page }) => {
    await mount(
      `
        <ix-button id="default-button">Content</ix-button>
        <ix-button id="icon-button" icon="rocket">Content</ix-button>
        <ix-button id="loading-button" loading>Content</ix-button>
        <ix-button id="override-button" style="--ix-button--padding: 0 20px">
          Content
        </ix-button>
      `,
      { icons: { iconRocket } }
    );

    await expect(page.locator('#default-button')).toHaveCSS(
      'min-width',
      '80px'
    );
    await expect(page.locator('#default-button').locator('button')).toHaveCSS(
      'padding-left',
      '8px'
    );
    await expect(page.locator('#default-button').locator('button')).toHaveCSS(
      'padding-right',
      '8px'
    );
    await expect(page.locator('#icon-button').locator('.icon')).toHaveCSS(
      'margin-right',
      '4px'
    );
    await expect(
      page.locator('#loading-button').locator('ix-spinner')
    ).toHaveCSS('margin-right', '4px');
    await expect(page.locator('#override-button').locator('button')).toHaveCSS(
      'padding-left',
      '20px'
    );
  }
);

regressionTest('show icon', async ({ mount, page }) => {
  await mount(`<ix-button icon="rocket">Content</ix-button>`, {
    icons: { iconRocket },
  });
  const button = page.locator('ix-button');
  await expect(button.locator('ix-icon')).toBeVisible();
  await expect(button.locator('ix-icon')).toHaveClass(/size-20/);
});

regressionTest('show spinner while loading', async ({ mount, page }) => {
  await mount(`<ix-button>Content</ix-button>`);
  const button = page.locator('ix-button');

  await expect(button.locator('ix-spinner')).not.toBeVisible();
  await button.evaluate((btn: HTMLIxButtonElement) => (btn.loading = true));
  await expect(button.locator('ix-spinner')).toBeVisible();
});

regressionTest(
  'replace icon with spinner while loading',
  async ({ mount, page }) => {
    await mount(`<ix-button icon="rocket">Content</ix-button>`, {
      icons: { iconRocket },
    });
    const button = page.locator('ix-button');

    await expect(button.locator('ix-spinner')).not.toBeVisible();
    await button.evaluate((btn: HTMLIxButtonElement) => (btn.loading = true));
    await expect(button.locator('ix-spinner')).toBeVisible();
    await expect(button.locator('ix-icon')).not.toBeVisible();
  }
);

regressionTest(
  'should not fire event when disabled',
  async ({ mount, page }) => {
    await mount(`<ix-button disabled>Content</ix-button>`);
    const button = page.locator('ix-button');

    await expect(button).toHaveAttribute('hydrated');
    await expect(button).toHaveCSS('pointer-events', 'none');
  }
);

regressionTest('disabled', async ({ mount, page }) => {
  await mount('<ix-button disabled>Content</ix-button>');
  const button = page.locator('ix-button');
  const innerButton = button.locator('button');
  await expect(innerButton).toHaveAttribute('aria-disabled', 'true');
  await page.locator('ix-button').evaluate((btn: HTMLButtonElement) => {
    btn.disabled = false;
  });
  await expect(innerButton).toHaveAttribute('aria-disabled', 'false');
});

regressionTest(
  'form can be submitted multiple times',
  async ({ mount, page }) => {
    await mount(`
    <form id="test-form">
      <input type="text" name="test-input" required minlength="1">
      <ix-button type="submit">Submit</ix-button>
    </form>
  `);

    await page.evaluate(() => {
      const form = document.getElementById('test-form');
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        window.submitCount = (window.submitCount || 0) + 1;
      });
    });

    const button = page.locator('ix-button');
    const input = page.locator('input[name="test-input"]');

    for (let i = 0; i < 3; i++) {
      await input.fill('test');
      await button.click();
      const submitCount = await page.evaluate(() => window.submitCount);
      expect(submitCount).toBe(i + 1);
      await page.waitForTimeout(100);
    }

    await expect(button).not.toHaveAttribute('disabled');
    await expect(button).not.toHaveClass(/loading/);
  }
);

regressionTest(
  'should not submit form when form attribute is not set',
  async ({ mount, page }) => {
    await mount(`
    <form id="test-form">
      <input type="text" name="test-input">
    </form>
    <ix-button type="submit">Submit</ix-button>
  `);

    await page.evaluate(() => {
      window.isFormSubmitted = false;
      const form = document.getElementById('test-form');
      if (!form) {
        return;
      }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        window.isFormSubmitted = true;
      });
    });

    const button = page.locator('ix-button');
    await button.click();

    const formSubmitted = await page.evaluate(() => window.isFormSubmitted);
    expect(formSubmitted).toBe(false);
  }
);

regressionTest(
  'should not submit if form attribute is invalid',
  async ({ mount, page }) => {
    await mount(`
    <form id="test-form">
      <input type="text" name="test-input">
    </form>
    <ix-button type="submit" form="invalid-form">Submit</ix-button>
  `);

    await page.evaluate(() => {
      window.isFormSubmitted = false;
      const form = document.getElementById('test-form');

      if (!form) {
        return;
      }

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        window.isFormSubmitted = true;
      });
    });

    const button = page.locator('ix-button');
    await button.click();

    const isFormSubmitted = await page.evaluate(() => window.isFormSubmitted);
    expect(isFormSubmitted).toBe(false);
  }
);

regressionTest(
  'should submit form when form attribute is set',
  async ({ mount, page }) => {
    await mount(`
    <form id="test-form">
      <input type="text" name="test-input">
    </form>
    <ix-button type="submit" form="test-form">Submit</ix-button>
  `);

    await page.evaluate(() => {
      window.isFormSubmitted = false;
      const form = document.getElementById('test-form');

      if (!form) {
        return;
      }

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        window.isFormSubmitted = true;
      });
    });

    const button = page.locator('ix-button');

    await button.click();

    const formSubmitted = await page.evaluate(() => window.isFormSubmitted);
    expect(formSubmitted).toBe(true);
  }
);
