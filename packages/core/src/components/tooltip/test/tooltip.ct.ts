/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Page } from '@playwright/test';
import { regressionTest } from '@utils/test';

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

regressionTest.describe('reset delay', () => {
  const SHOW_DELAY = 1000;

  regressionTest.beforeEach(async ({ mount, page }) => {
    await page.clock.install({ time: CLOCK_START });
    await mount(`
      <div style="margin: 100px">
        <button id="first">First</button>
        <button id="second">Second</button>
        <button id="third">Third</button>
        <ix-tooltip for="#first">First tooltip</ix-tooltip>
        <ix-tooltip for="#second" show-delay="${SHOW_DELAY}" reset-delay="200">Second tooltip</ix-tooltip>
        <ix-tooltip for="#third" show-delay="${SHOW_DELAY}" reset-delay="0">Third tooltip</ix-tooltip>
      </div>
    `);
    for (const tooltip of await page.locator('ix-tooltip').all()) {
      await expect(tooltip).toHaveAttribute('hydrated');
    }
    await page.clock.pauseAt(CLOCK_PAUSE);
  });

  const dialog = (page: Page, id: string) =>
    page.locator(`ix-tooltip[for="#${id}"] dialog`);

  async function hoverAndExpectImmediateShow(page: Page, id: string) {
    await page.getByRole('button', { name: id }).hover();
    await page.clock.runFor(1);
    await expect(dialog(page, id)).toBeVisible();
  }

  async function hoverAndClose(page: Page, id: string) {
    await hoverAndExpectImmediateShow(page, id);
    await page.mouse.move(0, 0);
    await page.clock.runFor(50);
    await expect(dialog(page, id)).toBeHidden();
  }

  async function expectFullShowDelay(page: Page, id: string) {
    await page.clock.runFor(SHOW_DELAY - 1);
    await expect(dialog(page, id)).toBeHidden();
    await page.clock.runFor(1);
    await expect(dialog(page, id)).toBeVisible();
  }

  regressionTest(
    'skips the show delay within 500 ms of closing',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await page.clock.runFor(499);
      await hoverAndExpectImmediateShow(page, 'second');
    }
  );

  regressionTest(
    'restores the full show delay at the deadline',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await page.clock.runFor(500);
      await page.getByRole('button', { name: 'Second' }).hover();
      await expectFullShowDelay(page, 'second');
    }
  );

  regressionTest(
    'restarts the window from the most recent close',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await page.clock.runFor(450);
      await hoverAndClose(page, 'second');
      await page.clock.runFor(199);
      await hoverAndExpectImmediateShow(page, 'third');
    }
  );

  regressionTest(
    'replaces a longer window with a shorter one',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await hoverAndClose(page, 'second');
      await page.clock.runFor(200);
      await page.getByRole('button', { name: 'Third' }).hover();
      await expectFullShowDelay(page, 'third');
    }
  );

  regressionTest(
    'reset-delay="0" preserves an active window until the tooltip closes',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await hoverAndExpectImmediateShow(page, 'third');
      await page.mouse.move(0, 0);
      await page.clock.runFor(20);
      await hoverAndExpectImmediateShow(page, 'second');
      await expect(dialog(page, 'third')).toBeVisible();
    }
  );

  regressionTest(
    'reset-delay="0" clears the previous window on close',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await hoverAndClose(page, 'third');
      await page.getByRole('button', { name: 'Second' }).hover();
      await expectFullShowDelay(page, 'second');
    }
  );

  regressionTest(
    'clears the window when its owner disconnects',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await page
        .locator('ix-tooltip[for="#first"]')
        .evaluate((host) => host.remove());
      await page.getByRole('button', { name: 'Second' }).hover();
      await expectFullShowDelay(page, 'second');
    }
  );

  regressionTest(
    'keeps the window when another tooltip disconnects',
    async ({ page }) => {
      await hoverAndClose(page, 'first');
      await hoverAndClose(page, 'second');
      await page
        .locator('ix-tooltip[for="#first"]')
        .evaluate((host) => host.remove());
      await hoverAndExpectImmediateShow(page, 'third');
    }
  );

  regressionTest(
    'skips the delay when tabbing after Escape closes a tooltip',
    async ({ page }) => {
      await page.getByRole('button', { name: 'First' }).focus();
      await page.clock.runFor(1);
      await expect(dialog(page, 'first')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.clock.runFor(1);
      await expect(dialog(page, 'first')).toBeHidden();
      await page.keyboard.press('Tab');
      await page.clock.runFor(1);
      await expect(dialog(page, 'second')).toBeVisible();
    }
  );

  regressionTest(
    'skips the delay when tabbing before the previous tooltip closes',
    async ({ page }) => {
      await page.getByRole('button', { name: 'First' }).focus();
      await page.clock.runFor(1);
      await expect(dialog(page, 'first')).toBeVisible();
      await page.keyboard.press('Tab');
      await page.clock.runFor(1);
      await expect(dialog(page, 'second')).toBeVisible();
      await expect(dialog(page, 'first')).toBeVisible();
      await page.clock.runFor(49);
      await expect(dialog(page, 'first')).toBeHidden();
      await expect(dialog(page, 'second')).toBeVisible();
    }
  );

  regressionTest(
    'skips the delay when hovering another trigger during the hide delay',
    async ({ page }) => {
      await hoverAndExpectImmediateShow(page, 'first');
      await page.mouse.move(0, 0);
      await page.clock.runFor(20);
      await hoverAndExpectImmediateShow(page, 'second');
    }
  );

  regressionTest(
    'reset-delay="0" keeps the next show delay when no window is active',
    async ({ page }) => {
      await page.getByRole('button', { name: 'Third' }).hover();
      await expectFullShowDelay(page, 'third');
      await page.getByRole('button', { name: 'Second' }).hover();
      await expectFullShowDelay(page, 'second');
    }
  );

  regressionTest(
    'stops skipping the delay when a visible tooltip disconnects',
    async ({ page }) => {
      await hoverAndExpectImmediateShow(page, 'first');
      await page
        .locator('ix-tooltip[for="#first"]')
        .evaluate((host) => host.remove());
      await page.getByRole('button', { name: 'Second' }).hover();
      await expectFullShowDelay(page, 'second');
    }
  );

  regressionTest(
    'does not start a window when a delayed show is canceled',
    async ({ page }) => {
      await page.getByRole('button', { name: 'Second' }).hover();
      await page.clock.runFor(SHOW_DELAY - 1);
      await page.mouse.move(0, 0);
      await page.clock.runFor(50);
      await expect(dialog(page, 'second')).toBeHidden();
      await page.getByRole('button', { name: 'Third' }).hover();
      await expectFullShowDelay(page, 'third');
    }
  );

  for (const method of ['showPopover', 'hidePopover']) {
    regressionTest(
      `does not start a window when ${method} is missing`,
      async ({ page }) => {
        const first = dialog(page, 'first');
        await first.evaluate((element, name) => {
          Object.defineProperty(element, name, { value: undefined });
        }, method);

        await page.getByRole('button', { name: 'First' }).hover();
        await page.clock.runFor(1);
        await expect(first).toBeVisible({ visible: method === 'hidePopover' });
        await page.mouse.move(0, 0);
        await page.clock.runFor(50);
        await page.getByRole('button', { name: 'Second' }).hover();
        await expectFullShowDelay(page, 'second');
      }
    );
  }

  regressionTest(
    'allows entering an interactive tooltip during its 150 ms hide delay',
    async ({ page }) => {
      await page.locator('ix-tooltip[for="#first"]').evaluate((host) => {
        host.setAttribute('interactive', '');
      });
      await hoverAndExpectImmediateShow(page, 'first');
      const first = dialog(page, 'first');
      await page.mouse.move(0, 0);
      await page.clock.runFor(149);
      await expect(first).toBeVisible();
      await first.hover();
      await page.clock.runFor(150);
      await expect(first).toBeVisible();
      await page.getByRole('button', { name: 'Second' }).focus();
      await page.clock.runFor(1);
      await expect(dialog(page, 'second')).toBeVisible();
      await page.mouse.move(0, 0);
      await page.clock.runFor(150);
      await expect(first).toBeHidden();
    }
  );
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
