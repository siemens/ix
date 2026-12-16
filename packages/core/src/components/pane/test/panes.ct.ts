/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Locator, Page } from '@playwright/test';
import { iconStar } from '@siemens/ix-icons/icons';
import {
  expectCollectedAfterRemoval,
  regressionTest,
  viewPorts,
} from '@utils/test';

async function expectPaneIsMobile(page: Page, isMobile: boolean) {
  const pane = page.locator('ix-pane').first();
  await expect(pane).toHaveJSProperty('isMobile', isMobile);
  await expect(pane.locator('.mobile-pane')).toHaveCount(isMobile ? 1 : 0);
}

async function remountRightPane(page: Page) {
  await page.evaluate(() => {
    const layout = document.querySelector('ix-pane-layout');
    const previous = layout?.querySelector('ix-pane[slot="right"]');
    previous?.remove();

    const next = document.createElement('ix-pane');
    next.setAttribute('slot', 'right');
    next.setAttribute('heading', 'Change log');
    next.setAttribute('size', '320px');
    (next as HTMLIxPaneElement).expanded = true;
    next.innerHTML = '<p>Remounted pane</p>';
    layout?.appendChild(next);
  });

  await expect(page.locator('ix-pane').first()).toHaveAttribute('hydrated');
}

const paneLayoutMarkup = `
  <ix-pane-layout variant="inline" layout="full-vertical">
    <ix-pane slot="right" heading="Change log" size="320px" expanded>
      <p>Change log content</p>
    </ix-pane>
    <div slot="content">Main content</div>
  </ix-pane-layout>
`;

regressionTest(
  'expanded pane toggle aria-controls is valid',
  async ({ mount, page, makeAxeBuilder }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`
      <div style="height: 100vh">
        <ix-pane-layout>
          <ix-pane slot="right" heading="Details" size="320px" expanded>
            <p>Pane content</p>
          </ix-pane>
          <div slot="content">
            <h1>Pane</h1>
          </div>
        </ix-pane-layout>
      </div>
    `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    const toggle = page.getByRole('button', { name: 'Collapse pane' });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect
      .poll(() =>
        toggle.evaluate((button: HTMLButtonElement) => {
          const controlled = (
            button as HTMLButtonElement & {
              ariaControlsElements?: ReadonlyArray<Element> | null;
            }
          ).ariaControlsElements?.[0];
          return controlled instanceof HTMLElement ? controlled.id : '';
        })
      )
      .toBe('pane-right');

    const iconButton = pane.locator('ix-icon-button');
    const checkAxe = async () => {
      const { violations } = await makeAxeBuilder()
        .include('ix-pane')
        .withRules(['aria-valid-attr-value', 'aria-allowed-attr'])
        .analyze();
      expect(violations).toEqual([]);
    };

    await expect(iconButton).not.toHaveAttribute('aria-expanded');
    await checkAxe();

    await toggle.click();

    const collapsed = page.getByRole('button', { name: 'Expand pane' });
    await expect(collapsed).toHaveAttribute('aria-expanded', 'false');
    await expect(iconButton).not.toHaveAttribute('aria-expanded');
    await checkAxe();
  }
);

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-pane></ix-pane>`);
  const pane = page.locator('ix-pane');
  await expect(pane).toHaveAttribute('hydrated');
});

regressionTest('expanded', async ({ mount, page }) => {
  await mount(
    `
    <ix-pane
      heading="LEFT"
      composition="left"
      icon="star"
      expanded="true"
    >
      <h1>Test Heading</h1>
    </ix-pane>
  `,
    {
      icons: { iconStar },
    }
  );

  const title = page.locator('h1');
  await expect(title).toBeVisible();
});

regressionTest(
  'no-padding removes content padding except top',
  async ({ mount, page }) => {
    await mount(`
    <ix-pane
      heading="LEFT"
      composition="left"
      expanded="true"
      no-padding="true"
    >
      <h1>Test Heading</h1>
    </ix-pane>
  `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    const content = pane.locator('.side-pane-content');
    await expect(content).toHaveClass(/no-padding/);

    const padding = await content.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        left: style.paddingLeft,
        right: style.paddingRight,
        bottom: style.paddingBottom,
        top: style.paddingTop,
      };
    });

    expect(padding.left).toBe('0px');
    expect(padding.right).toBe('0px');
    expect(padding.bottom).toBe('0px');
    expect(padding.top).not.toBe('0px');
  }
);

regressionTest('prevent pane expansion', async ({ mount, page }) => {
  await mount(
    `
    <ix-pane
      heading="LEFT"
      composition="left"
      variant="inline"
      icon="star"
      expanded="false"
    >
      <h1>Test Heading</h1>
    </ix-pane>
  `,
    {
      icons: { iconStar },
    }
  );

  const pane = page.locator('ix-pane');

  await page.evaluate(() => {
    const paneElement = document.querySelector('ix-pane');
    paneElement?.addEventListener('expandedChanged', (event: Event) => {
      event.preventDefault();
    });
  });

  const iconButton = page.locator('ix-icon-button');
  await iconButton.click();

  const isExpanded = await pane.evaluate(
    (el: HTMLIxPaneElement) => el.expanded
  );
  expect(isExpanded).toBe(false);
});

regressionTest('close on click outside', async ({ page, mount }) => {
  await mount(`
    <ix-pane
      expanded="true"
      close-on-click-outside="true"
    >
      <button aria-label="test content">Test</button>
    </ix-pane>
    <button>Element outside</button>`);

  const pane = page.locator('ix-pane');
  await expect(pane).toHaveAttribute('hydrated');

  const exampleContent = page.getByLabel('test content');
  await expect(exampleContent).toBeVisible();

  await page.getByText('Element outside').click();
  await expect(exampleContent).not.toBeVisible();
});

regressionTest(
  'should not has listener when not expanded',
  async ({ page, mount }) => {
    await mount('');

    const removeEventListenerCalled = page.evaluate(() => {
      return new Promise<string>((resolve) => {
        window.removeEventListener = (eventName: string) => {
          resolve(eventName);
        };
      });
    });

    await mount(`
    <ix-pane
      expanded="true"
      close-on-click-outside="true"
      aria-label-collapse-close-button="myclose"
    >
      <button aria-label="test content">Test</button>
    </ix-pane>
    <button>Element outside</button>
    `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    await pane.getByLabel('myclose').click();

    const exampleContent = page.getByLabel('test content');
    await expect(exampleContent).not.toBeVisible();

    // Wait for the removeEventListener to be called.
    // Not the perfect expect condition could potentially lead to false positives
    // with additional listeners
    await expect(removeEventListenerCalled).resolves.toBe('click');
  }
);

regressionTest(
  'icon direction reacts correctly to slot and expanded state for all compositions',
  async ({ mount, page }) => {
    const paneSlots = [
      { slot: 'left', expanded: false, expected: 'double-chevron-right' },
      { slot: 'left', expanded: true, expected: 'double-chevron-left' },
      { slot: 'right', expanded: false, expected: 'double-chevron-left' },
      { slot: 'right', expanded: true, expected: 'double-chevron-right' },
      { slot: 'top', expanded: false, expected: 'double-chevron-down' },
      { slot: 'top', expanded: true, expected: 'double-chevron-up' },
      { slot: 'bottom', expanded: false, expected: 'double-chevron-up' },
      { slot: 'bottom', expanded: true, expected: 'double-chevron-down' },
    ];

    for (const paneSlot of paneSlots) {
      await mount(`
        <ix-pane
          heading="TEST"
          slot="${paneSlot.slot}"
          expanded="${paneSlot.expanded}"
        ></ix-pane>
      `);

      const pane = page.locator('ix-pane');
      await expect(pane).toHaveAttribute('hydrated');

      const iconButton = pane.locator('ix-icon-button');
      await expect(iconButton).toBeVisible();

      const iconValue = await iconButton.evaluate(
        (el: HTMLIxIconButtonElement) => el.icon
      );

      expect(iconValue).toContain(paneSlot.expected);
    }
  }
);

regressionTest(
  'dispatchExpandedChangedEvent toggles and emits correct value',
  async ({ mount, page }) => {
    await mount(`
    <ix-pane
      heading="TEST"
      composition="left"
      expanded="false"
    ></ix-pane>
  `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    const emittedValue = await page.evaluate(() => {
      return new Promise<boolean>((resolve) => {
        const pane = document.querySelector('ix-pane')!;

        pane.addEventListener(
          'expandedChanged',
          (event: CustomEvent<{ slot: string; expanded: boolean }>) => {
            resolve(event.detail.expanded);
          }
        );

        const button = pane.shadowRoot!.querySelector(
          'ix-icon-button'
        ) as HTMLElement;

        button.click();
      });
    });

    expect(emittedValue).toBe(true);

    const finalState = await pane.evaluate(
      (el: HTMLIxPaneElement) => el.expanded
    );

    expect(finalState).toBe(true);
  }
);

regressionTest(
  'pane closes with single click when expanded',
  async ({ mount, page }) => {
    await mount(`
    <ix-pane
      heading="TEST"
      composition="left"
      expanded="true"
    ></ix-pane>
  `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    const iconButton = pane.locator('ix-icon-button');

    await iconButton.click();

    const isExpanded = await pane.evaluate(
      (el: HTMLIxPaneElement) => el.expanded
    );

    expect(isExpanded).toBe(false);
  }
);

regressionTest(
  'floating panes close in LIFO order on Escape key press',
  async ({ mount, page }) => {
    await mount(`
      <ix-pane
        id="pane1"
        heading="Pane 1"
        variant="floating"
        hide-on-collapse
        expanded="true"
      >
        <button>Content 1</button>
      </ix-pane>
      <ix-pane
        id="pane2"
        heading="Pane 2"
        variant="floating"
        hide-on-collapse
      >
        <button autofocus>Content 2</button>
      </ix-pane>
    `);

    const pane1 = page.locator('#pane1');
    const pane2 = page.locator('#pane2');
    await expect(pane1).toHaveAttribute('hydrated');
    await expect(pane2).toHaveAttribute('hydrated');

    await pane2.evaluate((el: HTMLIxPaneElement) => {
      el.expanded = true;
    });

    await expect(
      page.locator('button', { hasText: 'Content 2' })
    ).toBeFocused();

    await page.keyboard.press('Escape');

    const pane2Expanded = await pane2.evaluate(
      (el: HTMLIxPaneElement) => el.expanded
    );
    const pane1Expanded = await pane1.evaluate(
      (el: HTMLIxPaneElement) => el.expanded
    );

    expect(pane2Expanded).toBe(false);
    expect(pane1Expanded).toBe(true);
  }
);

regressionTest(
  'floating pane focuses element with autofocus attribute when opened',
  async ({ mount, page }) => {
    await mount(`
      <ix-pane
        heading="Test"
        variant="floating"
        hide-on-collapse
        expanded="false"
      >
        <button autofocus aria-label="auto-focused-btn">Click me</button>
      </ix-pane>
    `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    await pane.evaluate((el: HTMLIxPaneElement) => {
      el.expanded = true;
    });

    await expect(page.locator('[aria-label="auto-focused-btn"]')).toBeFocused();
  }
);

regressionTest(
  'floating pane focuses close button when no autofocus element',
  async ({ mount, page }) => {
    await mount(`
      <ix-pane
        heading="Test"
        variant="floating"
        hide-on-collapse
        expanded="false"
      >
        <p>No autofocus here</p>
      </ix-pane>
    `);

    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');

    await pane.evaluate((el: HTMLIxPaneElement) => {
      el.expanded = true;
    });

    await expect(
      pane.getByRole('button', { name: 'Close pane' })
    ).toBeFocused();
  }
);

regressionTest.describe('pane under forced application layout', () => {
  const forcedDesktopApp = `
    <ix-application force-breakpoint="lg">
      ${paneLayoutMarkup}
    </ix-application>
  `;

  regressionTest(
    'keeps desktop pane when window shrinks under force-breakpoint lg',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(forcedDesktopApp);

      await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, false);
    }
  );

  regressionTest(
    'new pane stays desktop after remount while narrow under force-breakpoint lg',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(forcedDesktopApp);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await remountRightPane(page);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);
    }
  );

  regressionTest(
    'pane is desktop when mounted on a narrow viewport under force-breakpoint lg',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.sm);
      await mount(forcedDesktopApp);

      await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');
      await expectPaneIsMobile(page, false);
    }
  );

  regressionTest(
    'pane is mobile when mounted on a wide viewport under force-breakpoint sm',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(`
        <ix-application force-breakpoint="sm">
          ${paneLayoutMarkup}
        </ix-application>
      `);

      await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');
      await expectPaneIsMobile(page, true);
    }
  );

  regressionTest(
    'clearing force-breakpoint returns pane to viewport-driven mode',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(forcedDesktopApp);
      await expectPaneIsMobile(page, false);

      await page
        .locator('ix-application')
        .evaluate((el: HTMLIxApplicationElement) => {
          el.removeAttribute('force-breakpoint');
        });

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, true);

      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);
    }
  );

  regressionTest(
    'reconnected pane still follows force-breakpoint updates',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(forcedDesktopApp);
      await expectPaneIsMobile(page, false);

      await page.evaluate(() => {
        const layout = document.querySelector('ix-pane-layout');
        const pane = layout?.querySelector('ix-pane[slot="right"]');
        if (!layout || !pane) {
          throw new Error('Expected pane layout and right pane');
        }
        pane.remove();
        layout.appendChild(pane);
      });

      const pane = page.locator('ix-pane').first();
      const application = page.locator('ix-application');
      await expect(pane).toHaveAttribute('hydrated');
      await expectPaneIsMobile(page, false);

      await application.evaluate((el: HTMLIxApplicationElement) => {
        el.forceBreakpoint = 'sm';
      });
      await expect(application).toHaveClass(/breakpoint-sm/);
      await expectPaneIsMobile(page, true);
    }
  );

  regressionTest(
    'moving pane layout outside forced application restores viewport mode',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(`
        <div id="host">
          ${forcedDesktopApp}
        </div>
      `);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, false);

      await page.evaluate(() => {
        const host = document.getElementById('host');
        const layout = document.querySelector('ix-pane-layout');
        if (!host || !layout) {
          throw new Error('Expected host and pane layout');
        }
        layout.remove();
        host.appendChild(layout);
      });

      await expect(page.locator('ix-pane').first()).toHaveAttribute('hydrated');
      // Stale forced context must not keep the pane in desktop mode.
      await expectPaneIsMobile(page, true);

      // Application may still force the shared layout bus; the detached pane
      // must keep listening to the viewport itself.
      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, true);
    }
  );
});

regressionTest.describe('standalone pane follows viewport', () => {
  regressionTest(
    'enters and leaves mobile across remount while narrow',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(paneLayoutMarkup);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, true);

      await remountRightPane(page);
      await expectPaneIsMobile(page, true);

      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);
    }
  );
});

regressionTest.describe('pane under application without forced layout', () => {
  regressionTest(
    'follows viewport across remount while narrow',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(`
        <ix-application>
          ${paneLayoutMarkup}
        </ix-application>
      `);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, true);

      await remountRightPane(page);
      await expectPaneIsMobile(page, true);

      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);
    }
  );
});

regressionTest.describe('pane under pinned menu', () => {
  const pinnedMenuApp = `
    <ix-application>
      <ix-menu pinned>
        <ix-menu-item>Item</ix-menu-item>
      </ix-menu>
      ${paneLayoutMarkup}
    </ix-application>
  `;

  regressionTest(
    'stays desktop when window shrinks',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(pinnedMenuApp);

      await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await expectPaneIsMobile(page, false);
    }
  );

  regressionTest(
    'new pane stays desktop after remount while narrow',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(pinnedMenuApp);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.sm);
      await remountRightPane(page);
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);
    }
  );

  regressionTest(
    'new pane-layout stays desktop when mounted while narrow, then maximized',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.lg);
      await mount(`
        <ix-application>
          <ix-menu pinned>
            <ix-menu-item>Item</ix-menu-item>
          </ix-menu>
        </ix-application>
      `);

      await page.setViewportSize(viewPorts.sm);
      await page.evaluate((markup) => {
        document
          .querySelector('ix-application')
          ?.insertAdjacentHTML('beforeend', markup);
      }, paneLayoutMarkup);

      await expect(page.locator('ix-pane').first()).toHaveAttribute('hydrated');
      await expectPaneIsMobile(page, false);

      await page.setViewportSize(viewPorts.lg);
      await expectPaneIsMobile(page, false);
    }
  );
});

regressionTest(
  'is garbage collected after it was removed',
  async ({ mount, page }) => {
    const pane = await mount(`<ix-pane heading="Pane"></ix-pane>`);
    await expectCollectedAfterRemoval(page, pane);
  }
);

regressionTest(
  'follows breakpoint changes after it was reattached',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    const pane = await mount(`<ix-pane heading="Pane"></ix-pane>`);
    await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');

    await pane.evaluate((el) => el.parentElement?.append(el));
    await page.setViewportSize(viewPorts.sm);

    await expect
      .poll(() => pane.evaluate((el: HTMLIxPaneElement) => el.isMobile))
      .toBe(true);
  }
);

regressionTest(
  'follows slot changes after it was reattached',
  async ({ mount, page }) => {
    const pane = await mount(`<ix-pane slot="left" heading="Pane"></ix-pane>`);
    await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');

    await pane.evaluate((el) => el.parentElement?.append(el));
    await pane.evaluate((el) => el.setAttribute('slot', 'bottom'));

    await expect
      .poll(() => pane.evaluate((el: HTMLIxPaneElement) => el.composition))
      .toBe('bottom');
  }
);

regressionTest(
  'follows the size of its parent after it was reattached',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`
      <div style="width: 600px; height: 400px">
        <ix-pane heading="Pane" composition="left" size="50%" expanded></ix-pane>
      </div>
    `);
    const pane = page.locator('ix-pane');
    await expect(pane).toHaveCSS('width', '300px');

    await pane.evaluate((el) => el.parentElement?.append(el));
    await pane.evaluate((el) => {
      if (el.parentElement) el.parentElement.style.width = '400px';
    });

    await expect(pane).toHaveCSS('width', '200px');
  }
);

regressionTest(
  'collapsed size grows with rem content when the root font size increases',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`
      <div style="width: 600px; height: 400px">
        <ix-pane heading="Pane" composition="top"></ix-pane>
      </div>
    `);
    const pane = page.locator('ix-pane');
    await expect(pane).toHaveAttribute('hydrated');
    await expect(pane).toHaveCSS('height', '40px');

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '32px';
    });

    const button = pane.locator('ix-icon-button');
    await expect
      .poll(async () => (await pane.boundingBox())?.height)
      .toBeGreaterThan(40);
    const paneBox = await pane.boundingBox();
    const buttonBox = await button.boundingBox();
    if (!paneBox || !buttonBox) {
      throw new Error('Pane or icon button is not rendered');
    }
    expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(
      paneBox.y + paneBox.height
    );
  }
);

const resizablePaneMarkup = (composition: string, attributes = '') => `
  <div style="display: flex; width: 800px; height: 600px">
    <ix-pane
      heading="Pane"
      composition="${composition}"
      size="240px"
      resizable
      expanded
      ${attributes}
    ></ix-pane>
  </div>
`;

async function getBoundingBox(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Element has no bounding box');
  }
  return box;
}

async function expectPaneSize(
  page: Page,
  dimension: 'width' | 'height',
  size: number
) {
  await expect
    .poll(
      async () => (await page.locator('ix-pane').boundingBox())?.[dimension]
    )
    .toBeCloseTo(size, 0);
}

regressionTest.describe('resizable', () => {
  regressionTest.beforeEach(async ({ page }) => {
    await page.setViewportSize(viewPorts.lg);
  });

  regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
    await mount(resizablePaneMarkup('left'));
    await expect(page.getByRole('separator')).toBeVisible();

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);
  });

  regressionTest(
    'does not render a resizer by default',
    async ({ mount, page }) => {
      await mount(`
        <div style="width: 800px; height: 600px">
          <ix-pane heading="Pane" composition="left" expanded></ix-pane>
        </div>
      `);
      await expect(page.locator('ix-pane')).toHaveAttribute('hydrated');

      await expect(page.getByRole('separator')).toHaveCount(0);
    }
  );

  regressionTest(
    'renders a resizer only while expanded',
    async ({ mount, page }) => {
      await mount(resizablePaneMarkup('left'));
      const pane = page.locator('ix-pane');
      await expect(page.getByRole('separator')).toHaveCount(1);

      await pane.evaluate((el: HTMLIxPaneElement) => (el.expanded = false));

      await expect(page.getByRole('separator')).toHaveCount(0);
    }
  );

  regressionTest('resizer has ARIA attributes', async ({ mount, page }) => {
    await mount(resizablePaneMarkup('left'));

    const resizer = page.getByRole('separator', { name: 'Resize pane' });
    await expect(resizer).toHaveAttribute('tabindex', '0');
    await expect(resizer).toHaveAttribute('aria-orientation', 'vertical');
    await expect(resizer).toHaveAttribute('aria-controls', 'pane-left');
    await expect(resizer).toHaveAttribute('aria-valuemin', '0');
    await expect(resizer).toHaveAttribute('aria-valuemax', '100');
    await expect(resizer).toHaveAttribute('aria-valuenow', '30');
  });

  regressionTest('uses custom ARIA label', async ({ mount, page }) => {
    await mount(
      resizablePaneMarkup('top', 'aria-label-resizer="Bereich anpassen"')
    );

    const resizer = page.getByRole('separator', { name: 'Bereich anpassen' });
    await expect(resizer).toHaveAttribute('aria-orientation', 'horizontal');
  });

  (
    [
      ['left', 'width', 'ArrowRight', 'ArrowLeft'],
      ['right', 'width', 'ArrowLeft', 'ArrowRight'],
      ['top', 'height', 'ArrowDown', 'ArrowUp'],
      ['bottom', 'height', 'ArrowUp', 'ArrowDown'],
    ] as const
  ).forEach(([composition, dimension, growKey, shrinkKey]) => {
    regressionTest(
      `resizes ${composition} pane with keyboard`,
      async ({ mount, page }) => {
        await mount(resizablePaneMarkup(composition));
        await expectPaneSize(page, dimension, 240);

        await page.getByRole('separator').focus();
        await page.keyboard.press(growKey);
        await page.keyboard.press(growKey);
        await expectPaneSize(page, dimension, 272);

        await page.keyboard.press(shrinkKey);
        await expectPaneSize(page, dimension, 256);
      }
    );
  });

  regressionTest('resizes pane by dragging', async ({ mount, page }) => {
    await mount(resizablePaneMarkup('right'));
    await expectPaneSize(page, 'width', 240);

    const resizer = page.getByRole('separator');
    const box = await getBoundingBox(resizer);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 5 });
    await page.mouse.up();

    await expectPaneSize(page, 'width', 300);
    await expect(page.locator('ix-pane')).not.toHaveClass(/\bresizing\b/);
  });

  regressionTest(
    'keeps a minimum size and leaves space for the layout',
    async ({ mount, page }) => {
      await mount(resizablePaneMarkup('left'));
      await expectPaneSize(page, 'width', 240);

      const resizer = page.getByRole('separator');
      const box = await getBoundingBox(resizer);
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;

      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 400, y, { steps: 5 });
      await expectPaneSize(page, 'width', 120);

      await page.mouse.move(x + 1000, y, { steps: 5 });
      await page.mouse.up();
      await expectPaneSize(page, 'width', 680);
    }
  );

  regressionTest(
    'keeps the resized size after collapsing and expanding',
    async ({ mount, page }) => {
      await mount(resizablePaneMarkup('left'));
      const pane = page.locator('ix-pane');

      await page.getByRole('separator').focus();
      await page.keyboard.press('ArrowRight');
      await expectPaneSize(page, 'width', 256);

      await pane.evaluate((el: HTMLIxPaneElement) => (el.expanded = false));
      await expect(page.getByRole('separator')).toHaveCount(0);
      await pane.evaluate((el: HTMLIxPaneElement) => (el.expanded = true));

      await expectPaneSize(page, 'width', 256);
    }
  );

  regressionTest(
    'discards the resized size when size changes',
    async ({ mount, page }) => {
      await mount(resizablePaneMarkup('left'));
      const pane = page.locator('ix-pane');

      await page.getByRole('separator').focus();
      await page.keyboard.press('ArrowRight');
      await expectPaneSize(page, 'width', 256);

      await pane.evaluate((el: HTMLIxPaneElement) => (el.size = '320px'));

      await expectPaneSize(page, 'width', 320);
    }
  );

  regressionTest(
    'renders resizers for panes inside a pane layout',
    async ({ mount, page }) => {
      await mount(`
        <div style="height: 600px">
          <ix-pane-layout layout="full-vertical">
            <ix-pane slot="left" heading="Left" resizable expanded></ix-pane>
            <ix-pane slot="top" heading="Top" resizable expanded></ix-pane>
            <div slot="content">Content</div>
          </ix-pane-layout>
        </div>
      `);

      await expect(page.getByRole('separator')).toHaveCount(2);
    }
  );

  regressionTest(
    'does not render a resizer on mobile',
    async ({ mount, page }) => {
      await page.setViewportSize(viewPorts.sm);
      await mount(`
        <ix-pane-layout>
          <ix-pane slot="left" heading="Left" resizable expanded></ix-pane>
          <div slot="content">Content</div>
        </ix-pane-layout>
      `);
      await expectPaneIsMobile(page, true);

      await expect(page.getByRole('separator')).toHaveCount(0);
    }
  );
});
