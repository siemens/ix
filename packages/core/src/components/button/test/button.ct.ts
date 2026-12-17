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
import { regressionTest } from '@utils/test';

declare global {
  interface Window {
    submitCount: number;
    isFormSubmitted: boolean;
  }
}

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(`
    <ix-button>Default</ix-button>
    <ix-button disabled>Disabled</ix-button>
    <ix-button loading>Loading</ix-button>
  `);

  const buttons = page.locator('ix-button');
  await expect(buttons).toHaveCount(3);
  for (const button of await buttons.all()) {
    await expect(button).toHaveAttribute('hydrated');
  }

  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-button>Content</ix-button>`);
  const button = page.locator('ix-button');
  await expect(button).toHaveAttribute('hydrated');
});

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
            element[property] = value;
          },
          { property, value }
        );
        await expect(control).toHaveAttribute(attribute, value);
        await expect(host).not.toHaveAttribute(attribute);
        await host.evaluate((element, property) => {
          element[property] = null;
        }, property);
        await expect(control).not.toHaveAttribute(attribute);
        await expect(host).not.toHaveAttribute(attribute);
      }
    }

    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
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
    await expect(button.locator('button')).toHaveCSS('pointer-events', 'none');
  }
);

regressionTest(
  'should not propagate click to parent or host listeners when disabled',
  async ({ mount, page }) => {
    await mount(
      `<div id="parent"><ix-button disabled>Content</ix-button></div>`
    );
    const button = page.locator('ix-button');
    await expect(button).toHaveAttribute('hydrated');

    const parentCounter = await page
      .locator('#parent')
      .evaluateHandle((parent) => {
        const count = { clicks: 0 };
        parent.addEventListener('click', () => count.clicks++);
        return count;
      });
    const hostCounter = await button.evaluateHandle((host) => {
      const count = { clicks: 0 };
      host.addEventListener('click', () => count.clicks++);
      return count;
    });

    await button.click({ force: true });

    expect(await parentCounter.evaluate((count) => count.clicks)).toBe(0);
    expect(await hostCounter.evaluate((count) => count.clicks)).toBe(0);
  }
);

regressionTest(
  'should not propagate click to parent when loading',
  async ({ mount, page }) => {
    await mount(
      `<div id="parent"><ix-button loading>Content</ix-button></div>`
    );
    const button = page.locator('ix-button');
    await expect(button).toHaveAttribute('hydrated');

    const parentCounter = await page
      .locator('#parent')
      .evaluateHandle((parent) => {
        const count = { clicks: 0 };
        parent.addEventListener('click', () => count.clicks++);
        return count;
      });

    await button.click({ force: true });

    expect(await parentCounter.evaluate((count) => count.clicks)).toBe(0);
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
