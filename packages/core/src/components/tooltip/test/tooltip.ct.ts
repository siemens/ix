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

// Playwright's accessible description ignores ariaDescribedByElements across
// shadow boundaries, so read Chromium's accessibility tree directly
async function getButtonDescription(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.find((node) => node.role?.value === 'button')?.description
    ?.value;
}

regressionTest.describe('a11y description', () => {
  regressionTest(
    'closed tooltip passes axe and describes a native button',
    async ({ mount, page, makeAxeBuilder }) => {
      await mount(`
        <ix-tooltip for="#anchor">tooltip text</ix-tooltip>
        <button id="anchor">native</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(
        page.getByRole('button', { name: 'native', exact: true })
      ).toHaveAttribute('aria-describedby', /ix-component-ix-tooltip/);

      const results = await makeAxeBuilder().analyze();
      expect(
        results.violations.filter((v) => v.id === 'aria-tooltip-name')
      ).toEqual([]);
      await expect(tooltip).not.toHaveAttribute('role');
      expect(await getButtonDescription(page)).toBe('tooltip text');
    }
  );

  regressionTest(
    'sets role="tooltip" only while open',
    async ({ mount, page }) => {
      await mount(`
      <ix-tooltip for="#anchor">tooltip text</ix-tooltip>
      <button id="anchor">native</button>
    `);
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).not.toHaveAttribute('role');

      await page.getByRole('button', { name: 'native', exact: true }).hover();
      await expect(tooltip).toHaveAttribute('role', 'tooltip');

      await page.mouse.move(700, 500);
      await expect(tooltip).not.toHaveAttribute('role');
    }
  );

  regressionTest(
    'keeps description while closed, delayed and open',
    async ({ mount, page }) => {
      await page.clock.install({ time: CLOCK_START });
      await mount(`
        <ix-tooltip for="#anchor" show-delay="300">tooltip text</ix-tooltip>
        <button id="anchor">native</button>
      `);
      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect.poll(() => getButtonDescription(page)).toBe('tooltip text');
      await page.clock.pauseAt(CLOCK_PAUSE);

      const anchor = page.getByRole('button', { name: 'native', exact: true });
      await anchor.focus();
      await page.clock.runFor(299);
      await expect(tooltip).not.toHaveClass(/visible/);
      expect(await getButtonDescription(page)).toBe('tooltip text');

      await page.clock.runFor(1);
      await page.clock.resume();
      await expect(tooltip).toHaveClass(/visible/);
      expect(await getButtonDescription(page)).toBe('tooltip text');

      await anchor.blur();
      await expect(tooltip).not.toHaveClass(/visible/);
      expect(await getButtonDescription(page)).toBe('tooltip text');
    }
  );

  regressionTest(
    'describes the inner button of ix-button and ix-icon-button',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".anchor">tooltip text</ix-tooltip>
        <ix-button class="anchor">button</ix-button>
      `);
      await expect(page.locator('ix-tooltip')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-button')).toHaveAttribute('hydrated');
      await expect.poll(() => getButtonDescription(page)).toBe('tooltip text');
    }
  );

  regressionTest(
    're-links the description when the inner control of ix-button is replaced',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".anchor">tooltip text</ix-tooltip>
        <ix-button class="anchor">button</ix-button>
      `);
      await expect(page.locator('ix-tooltip')).toHaveAttribute('hydrated');
      await expect(page.locator('ix-button')).toHaveAttribute('hydrated');
      await expect.poll(() => getButtonDescription(page)).toBe('tooltip text');

      await page.locator('ix-button').evaluate((el) => {
        el.setAttribute('href', '#target');
      });
      await expect(page.locator('ix-button a')).toHaveCount(1);
      await expect
        .poll(() =>
          page.locator('ix-button').evaluate((el) => {
            const a = el.shadowRoot?.querySelector('a') as
              | (HTMLAnchorElement & { ariaDescribedByElements?: Element[] })
              | null
              | undefined;
            return [
              a?.localName,
              a?.getAttribute('aria-describedby'),
              a?.ariaDescribedByElements?.map((e: Element) => e.localName),
            ];
          })
        )
        .toEqual(['a', '', ['ix-tooltip']]);
    }
  );

  regressionTest(
    'preserves existing aria-describedby and restores it on removal',
    async ({ mount, page }) => {
      await mount(`
        <span id="other">other</span>
        <ix-tooltip for="#anchor">tooltip text</ix-tooltip>
        <button id="anchor" aria-describedby="other">native</button>
      `);
      const anchor = page.getByRole('button', { name: 'native', exact: true });
      await expect(page.locator('ix-tooltip')).toHaveAttribute('hydrated');
      await expect(anchor).toHaveAttribute(
        'aria-describedby',
        /^other ix-component-ix-tooltip/
      );

      await page.locator('ix-tooltip').evaluate((host) => host.remove());
      await expect(anchor).toHaveAttribute('aria-describedby', 'other');
    }
  );

  regressionTest(
    'links and unlinks anchors when the DOM changes',
    async ({ mount, page }) => {
      await mount(`
        <ix-tooltip for=".anchor">tooltip text</ix-tooltip>
        <button class="anchor" id="first">first</button>
      `);
      await expect(page.locator('ix-tooltip')).toHaveAttribute('hydrated');
      await expect(
        page.getByRole('button', { name: 'first', exact: true })
      ).toHaveAttribute('aria-describedby', /ix-component-ix-tooltip/);

      await page.evaluate(() => {
        const added = document.createElement('button');
        added.className = 'anchor';
        added.textContent = 'second';
        document.querySelector('#mount')?.appendChild(added);
        document.querySelector('#first')?.classList.remove('anchor');
      });

      await expect(
        page.getByRole('button', { name: 'second', exact: true })
      ).toHaveAttribute('aria-describedby', /ix-component-ix-tooltip/);
      await expect(
        page.getByRole('button', { name: 'first', exact: true })
      ).not.toHaveAttribute('aria-describedby');
    }
  );

  regressionTest(
    'describes an anchor in the same shadow tree',
    async ({ mount, page }) => {
      await mount(``);
      await page.evaluate(() => {
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = `
          <ix-tooltip for="#anchor">tooltip text</ix-tooltip>
          <button id="anchor">native</button>`;
        document.querySelector('#mount')?.appendChild(host);
      });
      await expect(page.locator('ix-tooltip')).toHaveAttribute('hydrated');
      await expect.poll(() => getButtonDescription(page)).toBe('tooltip text');
    }
  );
});
