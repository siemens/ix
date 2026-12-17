/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Locator } from '@playwright/test';
import {
  iconInfo,
  iconInfoFilled,
  iconSquareFilled,
  iconStar,
} from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';
import { BadgePage } from './badge.page';

const html = String.raw;

async function expectVisibleTooltipText(tooltip: Locator, text: string) {
  await expect(tooltip).toHaveClass(/visible/);

  const metrics = await tooltip.evaluate((el) => {
    const slot = el.shadowRoot?.querySelector(
      'slot:not([name])'
    ) as HTMLSlotElement | null;
    const assigned = slot?.assignedNodes({ flatten: true }) ?? [];
    const slottedText = assigned.map((node) => node.textContent ?? '').join('');
    let width = 0;
    let height = 0;

    if (assigned[0]) {
      const range = document.createRange();
      range.selectNodeContents(assigned[0]);
      const rect = range.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
    }

    return {
      slottedText,
      width,
      height,
      fontSize: getComputedStyle(el).fontSize,
    };
  });

  expect(metrics.slottedText).toBe(text);
  expect(metrics.fontSize).toBe('14px');
  // Guard against host font-size:0 collapsing tooltip glyphs (empty bubble).
  expect(metrics.width).toBeGreaterThan(8);
  expect(metrics.height).toBeGreaterThan(8);
}

regressionTest.describe('ix-badge', () => {
  regressionTest.describe('rendering', () => {
    regressionTest('hydrates standalone badge', async ({ mount, page }) => {
      await mount(`<ix-badge label="12" variant="information"></ix-badge>`);
      const badge = new BadgePage(page);

      await badge.expectHydrated();
      await badge.expectStandalone();
      await expect(badge.host).toHaveAttribute('variant', 'information');
      await badge.expectVisibleLabel('12');
    });

    regressionTest(
      'hydrates attached badge with anchor class',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="3" variant="danger">
            <ix-button>Review changes</ix-button>
          </ix-badge>
        `);

        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.expectAttached();
      }
    );

    regressionTest('formats overflow label as 99+', async ({ mount, page }) => {
      await mount(`<ix-badge label="142" variant="accent"></ix-badge>`);
      const badge = new BadgePage(page);
      await badge.expectVisibleLabel('99+');
    });

    regressionTest(
      'accepts preformatted overflow label 99+',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="99+" variant="accent"></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectVisibleLabel('99+');
      }
    );

    regressionTest(
      'renders no indicator when counter label is missing',
      async ({ mount, page }) => {
        await mount(`<ix-badge variant="accent"></ix-badge>`);
        const badge = new BadgePage(page);

        await badge.expectHydrated();
        await badge.expectNoIndicator();
      }
    );

    regressionTest(
      'renders no indicator for non-numeric counter label',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="new" variant="accent"></ix-badge>`);
        const badge = new BadgePage(page);

        await badge.expectHydrated();
        await badge.expectNoIndicator();
      }
    );

    regressionTest(
      'renders standalone dot indicator without label text',
      async ({ mount, page }) => {
        await mount(`<ix-badge type="dot" variant="accent"></ix-badge>`);
        const badge = new BadgePage(page);

        await badge.expectHydrated();
        await badge.expectIndicatorVisible();
        await expect(badge.label).toHaveCount(0);
      }
    );

    regressionTest(
      'status-icon falls back to information for unsupported variants',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="status-icon" variant="accent" aria-label="Status"></ix-badge>`,
          { icons: { iconInfoFilled, iconSquareFilled } }
        );
        const badge = new BadgePage(page);
        await badge.expectHostClass(/\binformation\b/);
        await badge.expectIndicatorVisible();
        await expect(badge.statusIconGlyph).toBeVisible();
        await expect(badge.statusIconPlate).toBeVisible();
      }
    );

    regressionTest(
      'status-icon outline uses a different glyph than filled',
      async ({ mount, page }) => {
        await mount(
          html`
            <ix-badge
              type="status-icon"
              variant="information"
              role="img"
              aria-label="Information filled"
            ></ix-badge>
            <ix-badge
              type="status-icon"
              variant="information"
              outline
              role="img"
              aria-label="Information outline"
            ></ix-badge>
          `,
          {
            icons: {
              iconInfo,
              iconInfoFilled,
              iconSquareFilled,
            },
          }
        );

        const badge = new BadgePage(page);
        const filled = badge.getByRole('img', 'Information filled');
        const outline = badge.getByRole('img', 'Information outline');

        await expect(filled).toHaveClass(/\binformation\b/);
        await expect(outline).toHaveClass(/\boutline\b/);
        await expect(
          badge.indicatorOf(filled).locator('ix-icon.status-icon-glyph')
        ).toBeVisible();
        await expect(
          badge.indicatorOf(filled).locator('ix-icon.status-icon-plate')
        ).toBeVisible();
        await expect(
          badge.indicatorOf(outline).locator('ix-icon.status-icon')
        ).toBeVisible();
        await expect(
          badge.indicatorOf(outline).locator('ix-icon.status-icon-plate')
        ).toHaveCount(0);

        const filledName = await badge
          .indicatorOf(filled)
          .locator('ix-icon.status-icon-glyph')
          .evaluate((el: HTMLIxIconElement) => el.name);
        const outlineName = await badge
          .indicatorOf(outline)
          .locator('ix-icon.status-icon')
          .evaluate((el: HTMLIxIconElement) => el.name);

        expect(filledName).toBeTruthy();
        expect(outlineName).toBeTruthy();
        expect(outlineName).not.toBe(filledName);
      }
    );
  });

  regressionTest.describe('variants', () => {
    regressionTest(
      'applies filled variant class on host',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="1" variant="danger"></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectHostClass(/\bdanger\b/);
      }
    );

    regressionTest(
      'uses the critical contrast color for filled critical badges',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge
            label="1"
            variant="critical"
            style="
              --si-sys-color-text-on-critical: rgb(1, 2, 3);
              --si-sys-color-text-on-warning: rgb(4, 5, 6);
            "
          ></ix-badge>
        `);
        const badge = new BadgePage(page);

        await expect(badge.indicator).toHaveCSS('color', 'rgb(1, 2, 3)');
      }
    );

    regressionTest('applies outline class on host', async ({ mount, page }) => {
      await mount(`<ix-badge label="1" variant="accent" outline></ix-badge>`);
      const badge = new BadgePage(page);
      await badge.expectHostClass(/\boutline\b/);
    });

    regressionTest(
      'uses the default label color for outline variants',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge
            label="1"
            variant="accent"
            outline
            style="
              --ix-badge-default--color: rgb(1, 2, 3);
            "
          ></ix-badge>
        `);
        const badge = new BadgePage(page);

        await expect(badge.indicator).toHaveCSS('color', 'rgb(1, 2, 3)');
      }
    );

    regressionTest('applies border class on host', async ({ mount, page }) => {
      await mount(`<ix-badge label="1" variant="accent" border></ix-badge>`);
      const badge = new BadgePage(page);
      await badge.expectHostClass(/\bborder\b/);
    });

    regressionTest(
      'does not apply border class for status-icon',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="status-icon" variant="information" border aria-label="Status"></ix-badge>`,
          { icons: { iconInfoFilled, iconSquareFilled } }
        );
        const badge = new BadgePage(page);
        await badge.expectNoHostClass(/\bborder\b/);
      }
    );

    regressionTest(
      'falls back to accent for unknown variant',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="1" variant="not-a-variant"></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectHostClass(/\baccent\b/);
      }
    );

    regressionTest(
      'sets custom variant CSS variables on host',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge
            label="1"
            variant="custom"
            background="red"
            badge-color="white"
          ></ix-badge>`
        );

        const badge = new BadgePage(page);
        await badge.expectCustomVariantColors('red', 'white');
      }
    );
  });

  regressionTest.describe('position and animation', () => {
    regressionTest(
      'defaults to top-after position class',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="1">
            <ix-button>Action</ix-button>
          </ix-badge>
        `);
        const badge = new BadgePage(page);
        await badge.expectHostClass(/\btop-after\b/);
      }
    );

    regressionTest(
      'applies bottom-after position class',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="1" position="bottom-after">
            <ix-button>Action</ix-button>
          </ix-badge>
        `);
        const badge = new BadgePage(page);
        await badge.expectHostClass(/\bbottom-after\b/);
      }
    );

    regressionTest(
      'ignores position class when standalone',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="1" position="bottom-after"></ix-badge>`);
        const badge = new BadgePage(page);

        await badge.expectStandalone();
        await badge.expectNoHostClass(/\btop-after\b/);
        await badge.expectNoHostClass(/\bbottom-after\b/);
      }
    );

    regressionTest(
      'applies offset values as CSS custom properties',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge label="1" offset-x="4" offset-y="-2"><button type="button">Action</button></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectOffsets('-6px', '-12px');
      }
    );

    regressionTest(
      'applies dot anatomy default offsets when attached',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge type="dot" variant="accent">
            <button type="button">Action</button>
          </ix-badge>
        `);
        const badge = new BadgePage(page);
        await badge.expectAttached();
        await badge.expectOffsets('-6px', '-6px');
      }
    );

    regressionTest(
      'applies enable-animation class on host',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="1" enable-animation></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectHostClass(/\benable-animation\b/);
      }
    );
  });

  regressionTest.describe('pulse centering', () => {
    const deviceScaleFactor = 2;
    regressionTest.use({ deviceScaleFactor });

    const cases = [
      { density: 'default', attrs: 'type="status-icon" variant="info"' },
      {
        density: 'default',
        attrs: 'type="status-icon" variant="warning" outline',
      },
      { density: 'compact', attrs: 'type="status-icon" variant="alarm"' },
      { density: 'default', attrs: 'type="dot" variant="primary"' },
      { density: 'compact', attrs: 'type="counter" label="5"' },
    ];

    for (const { density, attrs } of cases) {
      regressionTest(
        `centers pulse on indicator (${density}, ${attrs})`,
        async ({ mount, page }) => {
          await page.emulateMedia({ reducedMotion: 'no-preference' });
          await page.evaluate((value) => {
            document.documentElement.setAttribute('data-ix-theme', 'community');
            document.documentElement.setAttribute('data-ix-density', value);
          }, density);
          await mount(
            `<div style="padding: 32px; display: inline-block"><ix-badge ${attrs} enable-animation></ix-badge></div>`
          );
          const badge = new BadgePage(page);

          for (const progress of [0.45, 0.8]) {
            const offset = await badge.measurePulseCenterOffset(
              progress,
              deviceScaleFactor
            );
            expect(Math.abs(offset.x)).toBeLessThanOrEqual(0.25);
            expect(Math.abs(offset.y)).toBeLessThanOrEqual(0.25);
          }
        }
      );
    }
  });

  regressionTest.describe('attached accessibility', () => {
    regressionTest(
      'discards host ARIA when attached (anchor owns naming)',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge
            label="3"
            variant="danger"
            role="status"
            aria-label="Should not stay on host"
          >
            <button>Messages</button>
          </ix-badge>
        `);

        const badge = new BadgePage(page);
        await badge.expectAttached();
        await expect(badge.host).not.toHaveAttribute('role');
        await expect(badge.host).not.toHaveAttribute('aria-label');
        await badge.expectAttachedTextLabelA11y('Messages', '3');
      }
    );

    regressionTest(
      'sets aria-describedby for text label on anchor',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="3" variant="danger">
            <ix-button>Review changes</ix-button>
          </ix-badge>
        `);

        const badge = new BadgePage(page);
        await badge.expectAttachedTextLabelA11y('Review changes', '3');
      }
    );

    regressionTest(
      'does not set aria-describedby for dot badge on anchor',
      async ({ mount, page }) => {
        await mount(
          html`
            <ix-badge type="dot" variant="accent">
              <ix-icon-button
                icon="info"
                aria-label="Notifications"
              ></ix-icon-button>
            </ix-badge>
          `,
          { icons: { iconInfo } }
        );

        const badge = new BadgePage(page);
        await badge.expectDotAttachedNoDescribedBy('Notifications');
      }
    );

    regressionTest(
      'merges aria-describedby with existing anchor ids',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="5" variant="warning">
            <button aria-describedby="existing-id">Inbox</button>
          </ix-badge>
          <span id="existing-id">Existing description</span>
        `);

        const badge = new BadgePage(page);
        await badge.expectMergedDescribedBy('Inbox', 'existing-id', '5');
      }
    );

    regressionTest(
      'does not fight a custom anchor that consumes its description',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge label="5"><badge-anchor></badge-anchor></ix-badge>`
        );
        const anchor = page.locator('badge-anchor');
        await expect(anchor).toHaveAttribute('aria-describedby', /.+/);
        const writes = await anchor.evaluate(async (el) => {
          let count = 0;
          const consume = () => {
            // Bound the repro so a regression cannot starve the browser event loop.
            if (el.hasAttribute('aria-describedby') && ++count < 20)
              el.removeAttribute('aria-describedby');
          };
          const observer = new MutationObserver(consume);
          observer.observe(el, { attributeFilter: ['aria-describedby'] });
          consume();
          await new Promise(requestAnimationFrame);
          observer.disconnect();
          return count;
        });
        expect(writes).toBe(1);
        await expect(anchor).not.toHaveAttribute('aria-describedby');
      }
    );

    regressionTest(
      'leaves nested badge wrappers decorative',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge label="5"><ix-badge label="9"><button>Inbox</button></ix-badge></ix-badge>`
        );
        const inner = page.locator('ix-badge > ix-badge');
        await expect(inner).toHaveAttribute('hydrated');
        await expect(inner).not.toHaveAttribute('aria-describedby');
        await expect(page.getByRole('button')).toHaveAccessibleDescription('9');
      }
    );

    regressionTest(
      'keeps native author references when a badge changes or disconnects',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="5"><button>Inbox</button></ix-badge>
          <span hidden id="help">Messages</span>
          <span hidden data-extra>Priority</span>
        `);
        const badge = new BadgePage(page);
        const button = badge.getButton('Inbox');
        await expect(button).toHaveAttribute('aria-describedby', /.+/);
        await button.evaluate((el) =>
          el.setAttribute('aria-describedby', 'help')
        );
        await expect(button).toHaveAttribute('aria-describedby', /^help .+/);
        const descriptions = () =>
          button.evaluate((el) =>
            (Reflect.get(el, 'ariaDescribedByElements') as Element[]).map(
              (node) => node.textContent
            )
          );
        await button.evaluate((el) => {
          Reflect.set(el, 'ariaDescribedByElements', [
            document.querySelector('[data-extra]'),
          ]);
        });
        await expect.poll(descriptions).toEqual(['Priority', '5']);
        await badge.setLabel('8');
        await expect.poll(descriptions).toEqual(['Priority', '8']);
        await button.evaluate((el) => el.parentElement?.replaceWith(el));
        await expect.poll(descriptions).toEqual(['Priority']);
      }
    );

    regressionTest(
      'preserves relocated button descriptions through badge updates and removal',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="5">
            <ix-button aria-describedby="existing">Inbox</ix-button>
          </ix-badge>
          <span id="existing" hidden>Messages</span>
          <span id="second" hidden>Unread</span>
          <span hidden data-extra>Priority</span>
        `);
        const badge = new BadgePage(page);
        const descriptions = () =>
          badge.getButton('Inbox').evaluate(
            (
              el: HTMLElement & {
                ariaDescribedByElements?: readonly Element[] | null;
              }
            ) => el.ariaDescribedByElements?.map((node) => node.textContent)
          );
        await expect.poll(descriptions).toEqual(['Messages', '5']);
        const anchor = page.locator('ix-button');
        await anchor.evaluate((el) =>
          el.setAttribute('aria-describedby', 'second')
        );
        await expect.poll(descriptions).toEqual(['Unread', '5']);
        await anchor.evaluate((el) => {
          Reflect.set(el, 'ariaDescribedByElements', [
            document.querySelector('[data-extra]'),
          ]);
        });
        await expect.poll(descriptions).toEqual(['Priority', '5']);
        await badge.setLabel('8');
        await expect.poll(descriptions).toEqual(['Priority', '8']);
        await page.locator('ix-badge').evaluate((el) => {
          const anchor = el.querySelector('ix-button');
          if (!anchor) throw new Error('Missing badge anchor');
          el.replaceWith(anchor);
        });
        await expect.poll(descriptions).toEqual(['Priority']);
      }
    );

    regressionTest(
      'updates accessible description when label changes',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="3" variant="danger">
            <button>Messages</button>
          </ix-badge>
        `);

        const badge = new BadgePage(page);
        await badge.expectAttachedTextLabelA11y('Messages', '3');

        await badge.setLabel('8');

        await badge.expectAttachedTextLabelA11y('Messages', '8');
      }
    );

    regressionTest(
      'removes accessible description from anchor on disconnect',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge label="3">
            <button>Messages</button>
          </ix-badge>
        `);

        const badge = new BadgePage(page);
        const button = badge.getButton('Messages');
        await badge.expectAttachedTextLabelA11y('Messages', '3');

        await badge.disconnectKeepingAnchor('Messages');

        await expect(button).not.toHaveAttribute('aria-describedby');
      }
    );

    regressionTest(
      'restores accessible description after reconnect',
      async ({ mount, page }) => {
        await mount(html`
          <div id="mount">
            <ix-badge label="3">
              <button>Messages</button>
            </ix-badge>
          </div>
        `);

        const badge = new BadgePage(page);
        await badge.expectAttachedTextLabelA11y('Messages', '3');

        await page.evaluate(() => {
          const host = document.querySelector('ix-badge');
          const mountPoint = document.getElementById('mount');
          if (host && mountPoint) {
            host.remove();
            mountPoint.appendChild(host);
          }
        });

        await badge.expectAttachedTextLabelA11y('Messages', '3');
      }
    );
  });

  regressionTest.describe('label type', () => {
    regressionTest('renders standalone label text', async ({ mount, page }) => {
      await mount(
        `<ix-badge type="label" label="NEW" variant="accent"></ix-badge>`
      );
      const badge = new BadgePage(page);

      await expect(badge.host).toHaveAttribute('type', 'label');
      await badge.expectVisibleLabel('NEW');
    });

    regressionTest(
      'allows selecting standalone label text',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="label" label="Selectable text" variant="information"></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectHydrated();

        await expect(badge.indicator).toHaveCSS('user-select', 'text');
      }
    );

    regressionTest(
      'keeps attached label text non-selectable',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge type="label" label="Status">
            <button>Row</button>
          </ix-badge>
        `);
        const badge = new BadgePage(page);
        await badge.expectAttached();

        await expect(badge.indicator).toHaveCSS('user-select', 'none');
      }
    );

    regressionTest(
      'renders no indicator for empty label text',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="label" label="   " variant="accent"></ix-badge>`
        );
        const badge = new BadgePage(page);

        await badge.expectHydrated();
        await badge.expectNoIndicator();
      }
    );

    regressionTest(
      'renders label with icon and align-left class',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="label" label="NEW" icon="star" align-left variant="warning"></ix-badge>`,
          { icons: { iconStar } }
        );
        const badge = new BadgePage(page);

        await badge.expectHostClass(/\balign-left\b/);
        await badge.expectHostClass(/\bwith-icon\b/);
        await badge.expectLeadingIconDecorative();
      }
    );

    regressionTest(
      'names leading icon when aria-label-icon is set',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge
            type="label"
            label="NEW"
            icon="star"
            aria-label-icon="Featured"
            variant="accent"
          ></ix-badge>`,
          { icons: { iconStar } }
        );
        const badge = new BadgePage(page);

        await badge.expectLeadingIconNamed('Featured');
        await badge.expectVisibleLabel('NEW');
      }
    );

    regressionTest(
      'sets aria-describedby for attached label on anchor',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge type="label" label="NEW" variant="accent">
            <ix-button>What's new</ix-button>
          </ix-badge>
        `);

        const badge = new BadgePage(page);
        await badge.expectAttachedTextLabelA11y("What's new", 'NEW');
      }
    );
  });

  regressionTest.describe('standalone accessibility', () => {
    regressionTest(
      'standalone dot host matches 12×12 indicator size',
      async ({ mount, page }) => {
        await mount(`<ix-badge type="dot" variant="accent"></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.expectStandalone();

        await expect(async () => {
          const hostBox = await badge.host.boundingBox();
          const indicatorBox = await badge.indicator.boundingBox();

          expect(hostBox?.width).toBeCloseTo(12, 0);
          expect(hostBox?.height).toBeCloseTo(12, 0);
          expect(indicatorBox?.width).toBeCloseTo(12, 0);
          expect(indicatorBox?.height).toBeCloseTo(12, 0);
        }).toPass();
      }
    );

    regressionTest(
      'standalone label host matches indicator size',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="label" label="What's new" icon="star" align-left variant="accent"></ix-badge>`,
          { icons: { iconStar } }
        );
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.expectStandalone();
        await expect(badge.indicator.locator('ix-icon')).toBeVisible();

        await expect(async () => {
          const hostBox = await badge.host.boundingBox();
          const indicatorBox = await badge.indicator.boundingBox();

          expect(hostBox?.height).toBeCloseTo(20, 0);
          expect(indicatorBox?.height).toBeCloseTo(20, 0);
          expect(hostBox?.width).toBeCloseTo(indicatorBox?.width ?? 0, 0);
        }).toPass();
      }
    );

    regressionTest(
      'keeps standalone chrome static without default live region',
      async ({ mount, page }) => {
        await mount(`<ix-badge label="12"></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectStandaloneStaticChrome({
          visibleLabel: '12',
          hostRole: null,
        });
      }
    );

    regressionTest(
      'keeps author role and aria-label on the host for standalone',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="label" label="!" role="alert" aria-label="Urgent update"></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectStandaloneHostAria({
          role: 'alert',
          ariaLabel: 'Urgent update',
        });
        await expect(badge.getByRole('alert', 'Urgent update')).toBeVisible();
      }
    );

    regressionTest(
      'keeps opt-in status live region attributes on the host',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge label="3" role="status" aria-live="polite" aria-label="Cart count"></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectStandaloneHostAria({
          role: 'status',
          ariaLabel: 'Cart count',
          ariaLive: 'polite',
        });
      }
    );

    regressionTest(
      'preserves standalone host semantics after dynamic ARIA updates',
      async ({ mount, page, makeAxeBuilder }) => {
        await mount(
          `<ix-badge label="3" role="status" aria-label="Initial"></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectHydrated();

        for (const label of ['Updated', 'Updated again']) {
          await badge.host.evaluate(
            (element, label) => element.setAttribute('aria-label', label),
            label
          );
          await expect(page.getByRole('status', { name: label })).toBeVisible();
          await badge.setLabel('4');
          await expect(badge.host).toHaveAccessibleName(label);
          await expect(badge.indicator).not.toHaveAttribute('aria-label');
          expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
        }

        await badge.host.evaluate((element) =>
          element.setAttribute('aria-live', 'polite')
        );
        await expect(badge.host).toHaveAttribute('aria-live', 'polite');
        await badge.host.evaluate((element) =>
          element.removeAttribute('aria-live')
        );
        await expect(badge.host).not.toHaveAttribute('aria-live');
        await expect(badge.host).toHaveRole('status');
      }
    );

    regressionTest(
      'removes dynamic ARIA from an attached badge wrapper',
      async ({ mount, page, makeAxeBuilder }) => {
        await mount(
          `<ix-badge label="3"><ix-button>Notifications</ix-button></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.expectAttached();

        await badge.host.evaluate((element) => {
          element.setAttribute('role', 'status');
          element.setAttribute('aria-label', 'Updated');
        });
        await expect(badge.host).not.toHaveAttribute('role');
        await expect(badge.host).not.toHaveAttribute('aria-label');
        await badge.expectAttachedTextLabelA11y('Notifications', '3');
        expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
      }
    );
  });

  regressionTest.describe('tooltip', () => {
    regressionTest(
      'does not render tooltip when tooltip-text is absent',
      async ({ mount, page }) => {
        await mount(`<ix-badge type="label" label="Label"></ix-badge>`);
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.host.hover();

        await expect(badge.host).not.toHaveAttribute('tooltip-text');
        await expect(badge.tooltip()).not.toBeAttached();
      }
    );

    regressionTest(
      'shows label text when tooltip-text attribute is present',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="label" label="Label" tooltip-text></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.indicator.hover();

        await expectVisibleTooltipText(badge.tooltip(), 'Label');
      }
    );

    regressionTest(
      'shows custom tooltip text for standalone counter',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="counter" label="12" tooltip-text="Twelve items"></ix-badge>`
        );
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.indicator.hover();

        await expectVisibleTooltipText(badge.tooltip(), 'Twelve items');
      }
    );

    regressionTest(
      'uses aria-label as tooltip text for standalone dot',
      async ({ mount, page }) => {
        await mount(
          `<ix-badge type="dot" variant="danger" role="img" aria-label="Unread" tooltip-text></ix-badge>`
        );
        const badge = new BadgePage(page);
        const named = badge.getByRole('img', 'Unread');
        await badge.expectHydrated(named);
        await badge.indicatorOf(named).hover();

        await expectVisibleTooltipText(badge.tooltip(named), 'Unread');
      }
    );

    regressionTest(
      'ignores tooltip-text when badge is attached',
      async ({ mount, page }) => {
        await mount(html`
          <ix-badge type="counter" label="3" tooltip-text="Ignored">
            <ix-button>Review</ix-button>
          </ix-badge>
        `);
        const badge = new BadgePage(page);
        await badge.expectHydrated();
        await badge.expectAttached();
        await badge.indicator.hover();

        await expect(badge.tooltip()).not.toBeAttached();
      }
    );
  });

  regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
    await mount(html`
      <div style="display:flex;gap:16px;align-items:center;">
        <ix-badge label="3" variant="danger">
          <ix-button>Review changes</ix-button>
        </ix-badge>
        <ix-badge label="12" variant="information" outline></ix-badge>
        <ix-badge type="label" label="NEW" variant="success"></ix-badge>
        <ix-badge
          type="dot"
          variant="danger"
          role="img"
          aria-label="New items"
        ></ix-badge>
        <ix-badge
          type="dot"
          variant="danger"
          role="img"
          aria-label="Unread"
          tooltip-text
        ></ix-badge>
        <ix-badge
          type="status-icon"
          variant="warning"
          role="img"
          aria-label="Warning"
          tooltip-text
        ></ix-badge>
      </div>
    `);

    await expect(
      page.getByRole('tooltip', { includeHidden: true })
    ).toHaveCount(2);
    await expect(page.getByRole('tooltip')).toHaveCount(0);

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
