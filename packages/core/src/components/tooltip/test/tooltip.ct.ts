/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Page } from '@playwright/test';
import { iconRocket } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

// Playwright's accessible description ignores ariaDescribedByElements across
// shadow boundaries, so read the browser's own accessibility tree instead
async function getButtonDescription(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.find((node) => node.role?.value === 'button')?.description
    ?.value;
}

// Fake clock for the delay tests: time runs normally until hydration,
// then is paused so the delay timers only fire when the test advances them
const CLOCK_START = new Date('2026-01-01T00:00:00Z');
const CLOCK_PAUSE = new Date('2026-01-01T01:00:00Z');

// Reduce flaky behavior
regressionTest.describe.configure({
  mode: 'serial',
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-tooltip for=".test">tooltip</ix-tooltip>
    <ix-button class="test">button</ix-button>
  `);
  const tooltip = page.locator('ix-tooltip');
  await expect(tooltip).toHaveAttribute('hydrated');

  const button = page.locator('ix-button');
  await expect(button).toHaveAttribute('hydrated');

  await button.hover();

  await expect(tooltip).toHaveAttribute('hydrated');
  await expect(tooltip).toHaveClass(/visible/);
});

regressionTest('renders in shadow DOM', async ({ mount, page }) => {
  await mount(``);

  await page.evaluate(() => {
    customElements.define('test-component', class extends HTMLElement {});
    const testComponent = document.createElement('test-component');
    testComponent.attachShadow({ mode: 'open' });

    const tooltip = document.createElement('ix-tooltip');
    tooltip.innerHTML = 'tooltip';
    tooltip.for = '.test';

    const button = document.createElement('ix-button');
    button.innerHTML = 'button';
    button.classList.add('test');

    document.querySelector('#mount')?.appendChild(testComponent);
    testComponent.shadowRoot?.appendChild(button);
    testComponent.shadowRoot?.appendChild(tooltip);
  });

  const tooltip = page.locator('ix-tooltip');
  await expect(tooltip).toHaveAttribute('hydrated');
  const button = page.locator('ix-button');
  await expect(button).toHaveAttribute('hydrated');

  await button.hover();

  await expect(tooltip).toHaveAttribute('hydrated');
  await expect(tooltip).toHaveClass(/visible/);
});

regressionTest('renders in slot', async ({ mount, page }) => {
  await mount(`
    <ix-blind>
      <ix-tooltip for=".test">tooltip</ix-tooltip>
      <ix-button class="test">button</ix-button>
    </ix-blind>
  `);

  const tooltip = page.locator('ix-tooltip');
  const button = page.locator('ix-button');

  await button.hover();

  await expect(tooltip).toHaveAttribute('hydrated');
  await expect(tooltip).toHaveClass(/visible/);
});

regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
  await mount(`
    <ix-tooltip for=".test">tooltip</ix-tooltip>
    <ix-button class="test">button</ix-button>
  `);

  const button = page.locator('ix-button');
  await button.hover();

  const tooltip = page.locator('ix-tooltip');
  await expect(tooltip).toHaveClass(/visible/);

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest(
  'accessibility after DOM re-attachment',
  async ({ mount, makeAxeBuilder, page }) => {
    await mount(`
      <div id="container">
        <ix-tooltip for=".test">tooltip</ix-tooltip>
        <ix-button class="test">button</ix-button>
      </div>
    `);

    await page.evaluate(() => {
      const container = document.getElementById('container');
      const tooltip = container?.querySelector('ix-tooltip');

      if (!container || !tooltip) {
        throw new Error('Expected tooltip test elements');
      }

      tooltip.remove();
      container.appendChild(tooltip);
    });

    const button = page.locator('ix-button');
    await button.hover();

    const tooltip = page.locator('ix-tooltip');
    await expect(tooltip).toHaveClass(/visible/);

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  }
);

regressionTest.describe('a11y', () => {
  regressionTest(
    'closed tooltip has no role and passes axe',
    async ({ mount, makeAxeBuilder, page }) => {
      await mount(`
        <ix-tooltip for=".test">tooltip</ix-tooltip>
        <button class="test">button</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).not.toHaveAttribute('role');
      await expect(
        page.getByRole('button', { name: 'button', exact: true })
      ).not.toHaveAttribute('aria-describedby');

      const results = await makeAxeBuilder().analyze();
      expect(
        results.violations.filter((v) => v.id === 'aria-tooltip-name')
      ).toEqual([]);
    }
  );

  regressionTest(
    'describes the anchor and keeps the role only while open',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".test">Save the item</ix-tooltip>
        <button class="test">Save</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const button = page.getByRole('button', { name: 'Save', exact: true });
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).not.toHaveAttribute('role');
      await expect(button).not.toHaveAttribute('aria-describedby');

      await button.focus();
      await expect(tooltip).toHaveClass(/visible/);
      await expect(tooltip).toHaveAttribute('role', 'tooltip');
      const id = await tooltip.getAttribute('id');
      expect(id).toMatch(/^ix-tooltip-\d+$/);
      await expect(button).toHaveAttribute('aria-describedby', id ?? '');
      await expect(button).toHaveAccessibleDescription('Save the item');

      await page.keyboard.press('Escape');
      await expect(tooltip).not.toHaveClass(/visible/);
      await expect(tooltip).not.toHaveAttribute('role');
      await expect(button).not.toHaveAttribute('aria-describedby');
    }
  );

  regressionTest(
    'updates the role when aria-label or aria-labelledby change while closed',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".test" aria-label="Label">tooltip</ix-tooltip>
        <button class="test">button</button>
        <span id="label">Name</span>
        <span id="empty"></span>
        <img id="image" alt="Image name" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
      `);
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).toHaveAttribute('role', 'tooltip');

      await tooltip.evaluate((el) => el.removeAttribute('aria-label'));
      await expect(tooltip).not.toHaveAttribute('role');

      await tooltip.evaluate((el) =>
        el.setAttribute('aria-labelledby', 'missing')
      );
      await expect(tooltip).not.toHaveAttribute('role');

      await tooltip.evaluate((el) =>
        el.setAttribute('aria-labelledby', 'empty')
      );
      await expect(tooltip).not.toHaveAttribute('role');

      await tooltip.evaluate((el) =>
        el.setAttribute('aria-labelledby', 'image')
      );
      await expect(tooltip).toHaveAttribute('role', 'tooltip');

      await tooltip.evaluate((el) =>
        el.setAttribute('aria-labelledby', 'label')
      );
      await expect(tooltip).toHaveAttribute('role', 'tooltip');
    }
  );

  regressionTest(
    'keeps the description of the newly focused anchor during a pending hide',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".test" show-delay="1000" hide-delay="50">tooltip</ix-tooltip>
        <button class="test first">A</button>
        <button class="test second">B</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const first = page.locator('button.first');
      const second = page.locator('button.second');
      await expect(tooltip).toHaveAttribute('hydrated');

      await first.focus();
      await expect(tooltip).toHaveClass(/visible/, { timeout: 3000 });

      await page.clock.install({ time: CLOCK_START });
      await page.clock.pauseAt(CLOCK_PAUSE);

      await second.focus();
      await page.clock.runFor(1);
      await page.clock.runFor(100);
      await page.clock.resume();
      await expect(tooltip).not.toHaveClass(/visible/);
      await expect(second).toHaveAttribute('aria-describedby', /.+/);
      await expect(first).not.toHaveAttribute('aria-describedby');
    }
  );

  regressionTest(
    'keeps the description of a focused anchor while another anchor is hovered',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".test">tooltip</ix-tooltip>
        <button class="test first">A</button>
        <button class="test second">B</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const first = page.locator('button.first');
      const second = page.locator('button.second');
      await expect(tooltip).toHaveAttribute('hydrated');

      await first.focus();
      await expect(tooltip).toHaveClass(/visible/);

      await second.hover();
      await expect(second).toHaveAttribute('aria-describedby', /.+/);
      await expect(first).toHaveAttribute('aria-describedby', /.+/);

      await page.mouse.move(0, 0);
      await expect(second).not.toHaveAttribute('aria-describedby');
      await expect(first).toHaveAttribute('aria-describedby', /.+/);
    }
  );

  regressionTest(
    'removes the generated id after closing',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".test">tooltip</ix-tooltip>
        <button class="test">button</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await page.locator('button.test').focus();
      await expect(tooltip).toHaveAttribute('id', /^ix-tooltip-\d+$/);

      await page.keyboard.press('Escape');
      await expect(tooltip).not.toHaveAttribute('id');
    }
  );

  regressionTest(
    'does not link a light DOM anchor from a tooltip inside a shadow tree',
    async ({ mount, page }) => {
      await mount(`<button class="test">Save</button>`);
      await page.evaluate(() => {
        customElements.define(
          'test-tooltip-host',
          class extends HTMLElement {}
        );
        const host = document.createElement('test-tooltip-host');
        const tooltip = document.createElement('ix-tooltip');
        tooltip.textContent = 'tooltip';
        tooltip.for = document.querySelector('button.test') as HTMLElement;
        host.attachShadow({ mode: 'open' }).append(tooltip);
        document.querySelector('#mount')!.append(host);
      });
      await expect(
        page.locator('test-tooltip-host ix-tooltip')
      ).toHaveAttribute('hydrated');
      await page.getByRole('button', { name: 'Save', exact: true }).focus();
      await expect(
        page.locator('test-tooltip-host ix-tooltip.visible')
      ).toHaveCount(1);
      const result = await page.evaluate(() => {
        const button = document.querySelector<
          HTMLButtonElement & { ariaDescribedByElements?: Element[] | null }
        >('button.test');
        return {
          attribute: button?.getAttribute('aria-describedby') ?? null,
          elements: button?.ariaDescribedByElements?.length ?? 0,
        };
      });
      expect(result).toEqual({ attribute: null, elements: 0 });
    }
  );

  regressionTest(
    'links the description on focus before the show delay elapses',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".test" show-delay="5000">Delayed description</ix-tooltip>
        <button class="test">Anchor</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const button = page.locator('button.test');
      await expect(tooltip).toHaveAttribute('hydrated');

      await button.focus();
      await expect(tooltip).not.toHaveClass(/visible/);
      await expect(button).toHaveAttribute('aria-describedby', /.+/);

      await button.blur();
      await expect(button).not.toHaveAttribute('aria-describedby');
    }
  );

  for (const [tag, attrs] of [
    ['ix-button', ''],
    ['ix-icon-button', 'icon="rocket" aria-label="Info"'],
  ]) {
    regressionTest(
      `describes a ${tag} anchor only while open`,
      async ({ mount, page }) => {
        await mount(
          `
          <ix-tooltip for=".test">Anchor description</ix-tooltip>
          <${tag} class="test" ${attrs}>Anchor</${tag}>
        `,
          { icons: { iconRocket } }
        );
        const tooltip = page.locator('ix-tooltip');
        const anchor = page.locator(`${tag}.test`);
        const inner = anchor.locator('button');
        await expect(tooltip).toHaveAttribute('hydrated');
        await expect(anchor).toHaveAttribute('hydrated');

        await inner.focus();
        await expect(tooltip).toHaveClass(/visible/);
        expect(await getButtonDescription(page)).toBe('Anchor description');

        await page.keyboard.press('Escape');
        await expect(tooltip).not.toHaveClass(/visible/);
        expect(await getButtonDescription(page)).toBeFalsy();
      }
    );
  }

  regressionTest(
    'describes an anchor inside a shadow tree',
    async ({ mount, page }) => {
      await mount(``);
      await page.evaluate(() => {
        customElements.define('test-anchor', class extends HTMLElement {});
        const host = document.createElement('test-anchor');
        const button = document.createElement('button');
        button.textContent = 'Save';
        button.classList.add('test');
        host.attachShadow({ mode: 'open' }).appendChild(button);

        const tooltip = document.createElement('ix-tooltip');
        tooltip.textContent = 'Save the item';
        tooltip.for = button;

        const mountPoint = document.querySelector('#mount')!;
        mountPoint.append(host, tooltip);
      });

      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      const button = page.getByRole('button', { name: 'Save', exact: true });
      await button.focus();
      await expect(tooltip).toHaveClass(/visible/);
      expect(await getButtonDescription(page)).toBe('Save the item');
    }
  );
  regressionTest('closes on ESC', async ({ mount, page }) => {
    await mount(`
      <ix-tooltip for=".test">tooltip</ix-tooltip>
      <ix-button class="test"></ix-button>
    `);
    const button = page.locator('ix-button');
    await button.hover();
    page.keyboard.down('Escape');
    const tooltip = page.locator('ix-tooltip');
    await expect(tooltip).not.toHaveClass(/visible/);
  });

  regressionTest(
    'closes on ESC without hide delay',
    async ({ mount, page }) => {
      await mount(`
      <ix-tooltip for=".test" hide-delay="60000">tooltip</ix-tooltip>
      <ix-button class="test"></ix-button>
    `);
      const button = page.locator('ix-button');
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await button.hover();
      await expect(tooltip).toHaveClass(/visible/);

      await page.keyboard.press('Escape');
      await expect(tooltip).not.toHaveClass(/visible/);
    }
  );
});

regressionTest('show tooltip after delay', async ({ mount, page }) => {
  await page.clock.install({ time: CLOCK_START });
  await mount(`
    <ix-tooltip for=".test" show-delay="1000">tooltip</ix-tooltip>
    <ix-button class="test">button</ix-button>
  `);
  const tooltip = page.locator('ix-tooltip');
  const dialog = tooltip.locator('dialog');
  const button = page.locator('ix-button');
  await expect(tooltip).toHaveAttribute('hydrated');
  await page.clock.pauseAt(CLOCK_PAUSE);

  await button.hover();
  await page.clock.runFor(999);
  await expect(dialog).toBeHidden();

  await page.clock.runFor(1);
  await expect(dialog).toBeVisible();

  await page.clock.resume();
  await expect(tooltip).toHaveClass(/visible/);
});

regressionTest('hide tooltip after delay', async ({ mount, page }) => {
  await page.clock.install({ time: CLOCK_START });
  await mount(`
    <div style="margin: 32px">
      <ix-tooltip for=".test" hide-delay="1000">tooltip</ix-tooltip>
      <ix-button class="test">button</ix-button>
    </div>
  `);
  const tooltip = page.locator('ix-tooltip');
  const dialog = tooltip.locator('dialog');
  const button = page.locator('ix-button');
  await expect(tooltip).toHaveAttribute('hydrated');

  await button.hover();
  await expect(tooltip).toHaveClass(/visible/);
  await page.clock.pauseAt(CLOCK_PAUSE);

  await page.mouse.move(0, 0);
  await page.clock.runFor(999);
  await expect(dialog).toBeVisible();

  await page.clock.runFor(1);
  await expect(dialog).toBeHidden();

  await page.clock.resume();
  await expect(tooltip).not.toHaveClass(/visible/);
});

regressionTest(
  'avoid double visibility request by focusin event',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-item>Item 1</ix-menu-item>
      <ix-menu-item>Item 2</ix-menu-item>
    </ix-menu>
  `);

    const menuItem1 = page.locator('ix-menu-item:nth-child(1)');
    const menuItem2 = page.locator('ix-menu-item:nth-child(2)');

    await menuItem1.hover();
    await page.waitForTimeout(5);
    await menuItem1.click();
    await page.waitForTimeout(200);
    await expect(menuItem1.locator('ix-tooltip')).toHaveClass(/visible/);

    await menuItem2.hover();
    await page.waitForTimeout(5);
    await menuItem2.click();
    await page.waitForTimeout(200);
    await expect(menuItem2.locator('ix-tooltip')).toHaveClass(/visible/);

    await menuItem1.hover();
    await page.waitForTimeout(5);
    await menuItem1.click();
    await page.waitForTimeout(200);
    await expect(menuItem1.locator('ix-tooltip')).toHaveClass(/visible/);

    await page.mouse.move(0, 0);
    await page.waitForTimeout(200);

    await expect(menuItem1.locator('ix-tooltip')).not.toHaveClass(/visible/);
    await expect(menuItem2.locator('ix-tooltip')).not.toHaveClass(/visible/);
  }
);

regressionTest.describe('handles all reference types', () => {
  const testButton = async (page: Page) => {
    const tooltip = page.locator('#tooltip');
    const button = page.locator('#button');

    await button.hover();
    await expect(tooltip).toHaveClass(/visible/);

    await page.mouse.move(0, 0);
    await expect(tooltip).not.toHaveClass(/visible/);
  };

  regressionTest.beforeEach(async ({ mount }) => {
    await mount(`
      <div style="margin: 32px">
        <ix-tooltip id="tooltip">Tooltip</ix-tooltip>
        <ix-button id="button">Button</ix-button>
      </div>
    `);
  });

  regressionTest('handles string', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      tooltip.for = '#button';
    });

    await testButton(page);
  });

  regressionTest('handles element', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      const button = document.getElementById('button') as HTMLIxButtonElement;
      tooltip.for = button;
    });

    await testButton(page);
  });

  regressionTest('handles promise', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      const button = document.getElementById('button') as HTMLIxButtonElement;
      tooltip.for = Promise.resolve(button);
    });

    await testButton(page);
  });
});

regressionTest.describe('handles multiple references', () => {
  const testMultipleButtons = async (page: Page) => {
    const tooltip = page.locator('#tooltip');
    const button1 = page.locator('#button1');
    const button2 = page.locator('#button2');
    const button3 = page.locator('#button3');

    await button1.hover();
    await expect(tooltip).toHaveClass(/visible/);

    await button2.hover();
    await expect(tooltip).toHaveClass(/visible/);

    await button3.hover();
    await expect(tooltip).toHaveClass(/visible/);

    await page.mouse.move(0, 0);
    await expect(tooltip).not.toHaveClass(/visible/);
  };

  regressionTest.beforeEach(async ({ mount }) => {
    await mount(`
      <div style="margin: 32px">
        <ix-tooltip id="tooltip">Tooltip</ix-tooltip>
        <ix-button id="button1">Button1</ix-button>
        <ix-button id="button2">Button2</ix-button>
        <ix-button id="button3">Button3</ix-button>
      </div>
    `);
  });

  regressionTest('handles string array', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      tooltip.for = ['#button1', '#button2', '#button3'];
    });

    await testMultipleButtons(page);
  });

  regressionTest('handles element array', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      const button1 = document.getElementById('button1') as HTMLIxButtonElement;
      const button2 = document.getElementById('button2') as HTMLIxButtonElement;
      const button3 = document.getElementById('button3') as HTMLIxButtonElement;
      tooltip.for = [button1, button2, button3];
    });

    await testMultipleButtons(page);
  });

  regressionTest('handles promise array', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      const button1 = document.getElementById('button1') as HTMLIxButtonElement;
      const button2 = document.getElementById('button2') as HTMLIxButtonElement;
      const button3 = document.getElementById('button3') as HTMLIxButtonElement;
      tooltip.for = [
        Promise.resolve(button1),
        Promise.resolve(button2),
        Promise.resolve(button3),
      ];
    });

    await testMultipleButtons(page);
  });

  regressionTest('handles mixed array', async ({ page }) => {
    await page.evaluate(() => {
      const tooltip = document.getElementById(
        'tooltip'
      ) as HTMLIxTooltipElement;
      const button2 = document.getElementById('button2') as HTMLIxButtonElement;
      const button3 = document.getElementById('button3') as HTMLIxButtonElement;
      tooltip.for = ['#button1', button2, Promise.resolve(button3)];
    });

    await testMultipleButtons(page);
  });
  regressionTest(
    'arrow position for top placement',
    async ({ mount, page }) => {
      await mount(`
    <div style="margin-top: 100px; margin-left: 100px;">
      <ix-tooltip for=".test-arrow-top" placement="top" id="arrow-tooltip-top">Tooltip content</ix-tooltip>
      <ix-button class="test-arrow-top">Hover me</ix-button>
    </div>
  `);
      const button = page.locator('.test-arrow-top');
      await button.hover();
      const tooltip = page.locator('ix-tooltip#arrow-tooltip-top');
      await expect(tooltip).toHaveClass(/visible/);
      const dialog = tooltip.locator('dialog');
      await expect(dialog).toBeVisible();
      const arrowStyle = await page.evaluate((tooltipId) => {
        const host = document.getElementById(tooltipId) as HTMLElement;
        const arrow = host.shadowRoot!.querySelector('.arrow') as HTMLElement;
        const style = globalThis.getComputedStyle(arrow);
        return {
          bottom: style.bottom,
          left: style.left,
        };
      }, 'arrow-tooltip-top');
      expect(arrowStyle.bottom).toBe('-6px');
      expect(arrowStyle.left).not.toBe('unset');
      expect(arrowStyle.left).toContain('px');
    }
  );
  regressionTest(
    'arrow position for bottom placement',
    async ({ mount, page }) => {
      await mount(`
    <div style="margin-top: 100px; margin-left: 100px;">
      <ix-tooltip for=".test-arrow-bottom" placement="bottom" id="arrow-tooltip-bottom">Tooltip content</ix-tooltip>
      <ix-button class="test-arrow-bottom">Hover me</ix-button>
    </div>
  `);

      const button = page.locator('.test-arrow-bottom');
      await button.hover();

      const tooltip = page.locator('ix-tooltip#arrow-tooltip-bottom');
      await expect(tooltip).toHaveClass(/visible/);

      const dialog = tooltip.locator('dialog');
      await expect(dialog).toBeVisible();

      const arrowStyle = await page.evaluate((tooltipId) => {
        const host = document.getElementById(tooltipId) as HTMLElement;
        const arrow = host.shadowRoot!.querySelector('.arrow') as HTMLElement;
        const style = globalThis.getComputedStyle(arrow);
        return {
          top: style.top,
          left: style.left,
        };
      }, 'arrow-tooltip-bottom');

      expect(arrowStyle.top).toBe('-6px');
      expect(arrowStyle.left).not.toBe('unset');
      expect(arrowStyle.left).toContain('px');
    }
  );
});

regressionTest.describe('popover guards', () => {
  const pageErrors = (page: Page) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    return errors;
  };

  regressionTest(
    'does not throw when hidePopover is missing after the tooltip is shown',
    async ({ mount, page }) => {
      const errors = pageErrors(page);
      await mount(`
        <ix-tooltip for=".test" hide-delay="0">tooltip</ix-tooltip>
        <ix-button class="test">button</ix-button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const button = page.locator('ix-button');

      await button.hover();
      await expect(tooltip).toHaveClass(/visible/);

      await tooltip.evaluate(async (host) => {
        const dialog = host.shadowRoot?.querySelector('dialog');
        if (!dialog) {
          throw new Error('Expected tooltip dialog');
        }
        Object.defineProperty(dialog, 'hidePopover', {
          configurable: true,
          value: undefined,
        });
        await (host as HTMLIxTooltipElement).hideTooltip(0);
      });

      await expect(tooltip).not.toHaveClass(/visible/);
      expect(errors.map((error) => error.message)).toEqual([]);
    }
  );

  regressionTest(
    'does not throw when the dialog is detached before hide',
    async ({ mount, page }) => {
      const errors = pageErrors(page);
      await mount(`
        <ix-tooltip for=".test" hide-delay="0">tooltip</ix-tooltip>
        <ix-button class="test">button</ix-button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const button = page.locator('ix-button');

      await button.hover();
      await expect(tooltip).toHaveClass(/visible/);

      await tooltip.evaluate(async (host) => {
        host.shadowRoot?.querySelector('dialog')?.remove();
        await (host as HTMLIxTooltipElement).hideTooltip(0);
      });

      await expect(tooltip).not.toHaveClass(/visible/);
      expect(errors.map((error) => error.message)).toEqual([]);
    }
  );

  regressionTest(
    'does not throw when switching between two triggers',
    async ({ mount, page }) => {
      const errors = pageErrors(page);
      await mount(`
        <ix-tooltip for=".test">tooltip</ix-tooltip>
        <ix-button class="test" id="a">A</ix-button>
        <ix-button class="test" id="b">B</ix-button>
      `);
      const tooltip = page.locator('ix-tooltip');
      await page.locator('#a').hover();
      await expect(tooltip).toHaveClass(/visible/);
      await page.locator('#b').hover();
      await expect(tooltip).toHaveClass(/visible/);
      expect(errors.map((error) => error.message)).toEqual([]);
    }
  );

  regressionTest(
    'does not throw when the tooltip is unmounted while visible',
    async ({ mount, page }) => {
      const errors = pageErrors(page);
      await mount(`
        <ix-tooltip for=".test">tooltip</ix-tooltip>
        <ix-button class="test">button</ix-button>
      `);
      const tooltip = page.locator('ix-tooltip');
      const button = page.locator('ix-button');

      await button.hover();
      await expect(tooltip).toHaveClass(/visible/);

      await tooltip.evaluate((host) => host.remove());
      await expect(tooltip).toHaveCount(0);
      expect(errors.map((error) => error.message)).toEqual([]);
    }
  );
});
