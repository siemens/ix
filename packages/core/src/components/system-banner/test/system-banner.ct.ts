/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect, Locator, Page } from '@playwright/test';
import {
  iconAlarm,
  iconClose,
  iconError,
  iconInfo,
  iconSuccess,
  iconWarning,
  iconWarningOctagon,
  iconWarningRhomb,
} from '@siemens/ix-icons/icons';
import { Mount, regressionTest } from '@utils/test';

const icons = {
  iconAlarm,
  iconClose,
  iconError,
  iconInfo,
  iconSuccess,
  iconWarning,
  iconWarningOctagon,
  iconWarningRhomb,
};

const variants = [
  { variant: 'information', label: 'Information', role: 'status' },
  { variant: 'success', label: 'Success', role: 'status' },
  { variant: 'caution', label: 'Caution', role: 'status' },
  { variant: 'warning', label: 'Warning', role: 'alert' },
  { variant: 'error', label: 'Error', role: 'alert' },
  { variant: 'danger', label: 'Danger', role: 'alert' },
  { variant: 'critical', label: 'Critical', role: 'alert' },
] as const;

const details = { id: 'details', label: 'Details' };

// Mounts with icons and waits until every banner is hydrated.
async function mountBanner(mount: Mount, page: Page, html: string) {
  await mount(html, { icons });
  for (const banner of await page.locator('ix-system-banner').all()) {
    await expect(banner).toHaveAttribute('hydrated');
  }
}

// The action is an object property, so it is set from script.
async function setAction(
  page: Page,
  action: { id: string; label: string; href?: string; target?: string }
) {
  const banner = page.locator('ix-system-banner');
  await banner.evaluate((el: HTMLIxSystemBannerElement, value) => {
    el.action = value as HTMLIxSystemBannerElement['action'];
  }, action);
  await expect(banner.getByText(action.label)).toBeVisible();
}

// Collects console warnings; attach before mounting.
function recordWarnings(page: Page) {
  const warnings: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text());
  });
  return warnings;
}

// Listener is attached before acting; returns a getter for expect.poll.
async function recordEvents(locator: Locator, eventName: string) {
  await locator.evaluate((el, name) => {
    const host = el as HTMLElement & { __events?: Record<string, unknown[]> };
    const store = (host.__events ??= {});
    store[name] = [];
    el.addEventListener(name, (event) =>
      store[name].push((event as CustomEvent).detail ?? null)
    );
  }, eventName);

  return () =>
    locator.evaluate(
      (el, name) =>
        (el as HTMLElement & { __events: Record<string, unknown[]> }).__events[
          name
        ],
      eventName
    );
}

regressionTest.describe('ix-system-banner', () => {
  regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
    await mountBanner(
      mount,
      page,
      variants
        .map(
          ({ variant }) =>
            `<ix-system-banner variant="${variant}" message="Message" dismissible></ix-system-banner>
            <ix-system-banner variant="${variant}" message="Message" dismissible has-icon></ix-system-banner>`
        )
        .join('')
    );
    await page
      .locator('ix-system-banner')
      .evaluateAll((elements: HTMLIxSystemBannerElement[], action) => {
        elements.forEach((el) => (el.action = action));
      }, details);
    await expect(
      page.locator('ix-system-banner .action').first()
    ).toBeVisible();

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);
  });

  regressionTest('renders', async ({ mount, page }) => {
    await mountBanner(
      mount,
      page,
      `<ix-system-banner message="Message"></ix-system-banner>`
    );
    const banner = page.locator('ix-system-banner');

    await expect(banner).toHaveAttribute('hydrated');
    await expect(banner).toHaveAttribute('variant', 'information');
    // No icon by default, but the status is still announced.
    await expect(banner.getByRole('status')).toHaveText(
      /Information\s*Message/
    );
    await expect(banner.getByRole('img')).toHaveCount(0);
    await expect(banner.getByRole('button')).toHaveCount(0);
  });

  for (const { variant, label, role } of variants) {
    regressionTest(
      `${variant} exposes ${role} role and status label`,
      async ({ mount, page }) => {
        await mountBanner(
          mount,
          page,
          `<ix-system-banner variant="${variant}" message="Message" has-icon></ix-system-banner>`
        );
        const region = page.locator('ix-system-banner').getByRole(role);

        await expect(region).toBeVisible();
        await expect(region.getByRole('img', { name: label })).toBeVisible();
      }
    );
  }

  regressionTest(
    'keeps the status in the live region without the icon',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner variant="warning" message="Message"></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');

      await expect(banner.getByRole('img')).toHaveCount(0);
      await expect(banner.getByRole('alert')).toHaveText(/Warning\s*Message/);
    }
  );

  regressionTest(
    'slotted content replaces message',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Fallback"><b>Rich</b> message</ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');

      await expect(banner.getByText('Rich')).toBeVisible();
      await expect(banner.getByText('Fallback')).toBeHidden();
    }
  );

  regressionTest(
    'shows message when only whitespace is slotted',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message">
        </ix-system-banner>`
      );

      await expect(
        page.locator('ix-system-banner').getByText('Message')
      ).toBeVisible();
    }
  );

  regressionTest(
    'updates the message fallback when slotted text changes in place',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Fallback"> </ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await expect(banner.getByText('Fallback')).toBeVisible();

      // Frameworks update interpolated text in place, without slotchange.
      const setText = (text: string) =>
        banner.evaluate((el, value) => {
          (el.firstChild as Text).data = value;
        }, text);

      await setText('Live');
      await expect(banner.getByText('Live')).toBeVisible();
      await expect(banner.getByText('Fallback')).toBeHidden();

      await setText(' ');
      await expect(banner.getByText('Fallback')).toBeVisible();
    }
  );

  regressionTest(
    'updates the message fallback when text changes while detached',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Fallback"> </ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await expect(banner.getByText('Fallback')).toBeVisible();

      // Same text node, so reconnecting fires no slotchange.
      await banner.evaluate((el) => {
        const parent = el.parentElement;
        if (!parent) throw new Error('Banner has no parent');
        el.remove();
        (el.firstChild as Text).data = 'Live';
        parent.append(el);
      });

      await expect(banner.getByText('Live')).toBeVisible();
      await expect(banner.getByText('Fallback')).toBeHidden();
    }
  );

  regressionTest('skips an action without a label', async ({ mount, page }) => {
    const warnings = recordWarnings(page);
    await mountBanner(
      mount,
      page,
      `<ix-system-banner message="Message"></ix-system-banner>`
    );
    const banner = page.locator('ix-system-banner');
    await banner.evaluate((el: HTMLIxSystemBannerElement) => {
      el.action = { id: 'empty', label: ' ' };
    });

    await expect.poll(() => warnings.join()).toContain('without a label');
    await expect(banner.getByRole('button')).toHaveCount(0);
  });

  regressionTest(
    'warns when the action is set as an attribute',
    async ({ mount, page }) => {
      const warnings = recordWarnings(page);
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" action="Details"></ix-system-banner>`
      );

      expect(warnings.join()).toContain('must be an object');
      await expect(
        page.locator('ix-system-banner').getByRole('button')
      ).toHaveCount(0);
    }
  );

  regressionTest('overrides accessible labels', async ({ mount, page }) => {
    await mountBanner(
      mount,
      page,
      `<ix-system-banner
        variant="warning"
        message="Message"
        dismissible
        has-icon
        aria-label-icon="Achtung"
        aria-label-close-button="Schließen"
      ></ix-system-banner>`
    );
    const banner = page.locator('ix-system-banner');

    await expect(banner.getByRole('img', { name: 'Achtung' })).toBeVisible();
    await expect(
      banner.getByRole('button', { name: 'Schließen' })
    ).toBeVisible();
  });

  regressionTest(
    'emits actionClick with the action',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message"></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await setAction(page, details);

      const actionClicks = await recordEvents(banner, 'actionClick');
      await banner.getByRole('button', { name: 'Details' }).click();

      await expect.poll(actionClicks).toEqual([details]);
    }
  );

  regressionTest(
    'renders href actions as links and lets actionClick cancel navigation',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message"></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await setAction(page, {
        id: 'docs',
        label: 'Docs',
        href: '#docs',
        target: '_blank',
      });
      const link = banner.getByRole('link', { name: 'Docs' });

      await expect(link).toHaveAttribute('href', '#docs');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');

      await banner.evaluate((el) =>
        el.addEventListener('actionClick', (event) => event.preventDefault())
      );
      const pagesBefore = page.context().pages().length;
      await link.click();

      expect(page.context().pages()).toHaveLength(pagesBefore);
    }
  );

  regressionTest(
    'does not set rel on href actions with target _self',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message"></ix-system-banner>`
      );
      await setAction(page, {
        id: 'docs',
        label: 'Docs',
        href: '#docs',
        target: '_self',
      });
      const link = page.locator('ix-system-banner').getByRole('link', {
        name: 'Docs',
      });

      await expect(link).toHaveAttribute('target', '_self');
      await expect(link).not.toHaveAttribute('rel', /.*/);
    }
  );

  regressionTest(
    'closes after closeClick and hides when the animation completes',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');

      const closeClicks = await recordEvents(banner, 'closeClick');
      const animationsCompleted = await recordEvents(
        banner,
        'closeAnimationCompleted'
      );
      await banner.getByRole('button', { name: 'Close banner' }).click();

      await expect.poll(closeClicks).toHaveLength(1);
      await expect.poll(animationsCompleted).toHaveLength(1);
      await expect(banner).toBeHidden();
    }
  );

  regressionTest(
    'stays open when closeClick is prevented',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await banner.evaluate((el) =>
        el.addEventListener('closeClick', (event) => event.preventDefault())
      );

      const closeClicks = await recordEvents(banner, 'closeClick');
      await banner.getByRole('button', { name: 'Close banner' }).click();
      await expect.poll(closeClicks).toHaveLength(1);

      await expect(banner).toBeVisible();
      await expect(banner).not.toHaveClass(/\bclosed\b/);
    }
  );

  regressionTest(
    'emits closeClick once for repeated clicks during the fade',
    async ({ mount, page }) => {
      // Reduced motion (the ct default) would skip the fade.
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');

      const closeClicks = await recordEvents(banner, 'closeClick');
      const completed = await recordEvents(banner, 'closeAnimationCompleted');
      await banner.getByRole('button', { name: 'Close banner' }).dblclick();

      await expect(banner).toBeHidden();
      expect(await closeClicks()).toHaveLength(1);
      expect(await completed()).toHaveLength(1);
    }
  );

  regressionTest(
    'is hidden with the hidden attribute',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" hidden></ix-system-banner>`
      );

      await expect(page.locator('ix-system-banner')).toBeHidden();
    }
  );

  regressionTest(
    'still closes when the fade is interrupted',
    async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      const completed = await recordEvents(banner, 'closeAnimationCompleted');

      // Same task as the click, so the fade is still running when cancelled.
      const cancelled = await banner.evaluate((el) => {
        el.shadowRoot!.querySelector<HTMLButtonElement>(
          '.close-button'
        )!.click();
        const animations = el.getAnimations();
        animations.forEach((animation) => animation.cancel());
        return animations.length;
      });

      expect(cancelled).toBeGreaterThan(0);
      await expect.poll(completed).toHaveLength(1);
      await expect(banner).toBeHidden();
    }
  );

  regressionTest(
    'stays hidden when its properties change after closing',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await banner.getByRole('button', { name: 'Close banner' }).click();
      await expect(banner).toBeHidden();

      // Frameworks pass a new action object on every re-render.
      await banner.evaluate((el: HTMLIxSystemBannerElement) => {
        el.message = 'Connection lost';
        el.variant = 'critical';
        el.action = { id: 'details', label: 'Details' };
      });

      await expect(banner).toHaveClass(/\bclosed\b/);
      await expect(banner).toBeHidden();
    }
  );

  regressionTest(
    'falls back to information for unknown variants',
    async ({ mount, page }) => {
      const warnings = recordWarnings(page);
      await mountBanner(
        mount,
        page,
        `<ix-system-banner variant="info" message="Message" has-icon></ix-system-banner>`
      );
      const region = page.locator('ix-system-banner').getByRole('status');

      await expect(
        region.getByRole('img', { name: 'Information' })
      ).toBeVisible();
      expect(warnings.join()).toContain('"info"');
    }
  );

  regressionTest(
    'switches to an alert when the variant escalates',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message"></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await expect(banner.getByRole('status')).toBeVisible();

      await banner.evaluate((el: HTMLIxSystemBannerElement) => {
        el.variant = 'critical';
      });

      await expect(banner.getByRole('alert')).toBeVisible();
      await expect(banner.getByRole('status')).toHaveCount(0);
    }
  );

  regressionTest(
    'tabs through the action, then the close button',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<button>Before</button>
        <ix-system-banner message="Message" dismissible></ix-system-banner>
        <button>After</button>`
      );
      const banner = page.locator('ix-system-banner');
      await setAction(page, details);

      await page.getByRole('button', { name: 'Before' }).focus();
      await page.keyboard.press('Tab');
      await expect(
        banner.getByRole('button', { name: 'Details' })
      ).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(
        banner.getByRole('button', { name: 'Close banner' })
      ).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
    }
  );

  regressionTest(
    'activates the action and close with Enter and Space',
    async ({ mount, page }) => {
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');
      await setAction(page, details);

      const actionClicks = await recordEvents(banner, 'actionClick');
      await banner.getByRole('button', { name: 'Details' }).focus();
      await page.keyboard.press('Enter');
      await expect.poll(actionClicks).toEqual([details]);

      const closeClicks = await recordEvents(banner, 'closeClick');
      await banner.getByRole('button', { name: 'Close banner' }).focus();
      await page.keyboard.press('Space');
      await expect.poll(closeClicks).toHaveLength(1);
      await expect(banner).toBeHidden();
    }
  );

  regressionTest(
    'hides immediately with reduced motion',
    async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mountBanner(
        mount,
        page,
        `<ix-system-banner message="Message" dismissible></ix-system-banner>`
      );
      const banner = page.locator('ix-system-banner');

      await banner.getByRole('button', { name: 'Close banner' }).click();

      await expect(banner).toBeHidden();
    }
  );
});
