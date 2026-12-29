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
  iconAlarmFilled,
  iconCircleFilled,
  iconClose,
  iconErrorFilled,
  iconInfoFilled,
  iconOctagonFilled,
  iconRhombFilled,
  iconSquareFilled,
  iconSuccessFilled,
  iconTriangleFilled,
  iconWarningFilled,
  iconWarningOctagonFilled,
  iconWarningRhombFilled,
} from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';
import type { InlineNotificationAction } from '../inline-notification.types';

const icons = {
  iconAlarmFilled,
  iconCircleFilled,
  iconClose,
  iconErrorFilled,
  iconInfoFilled,
  iconOctagonFilled,
  iconRhombFilled,
  iconSquareFilled,
  iconSuccessFilled,
  iconTriangleFilled,
  iconWarningFilled,
  iconWarningOctagonFilled,
  iconWarningRhombFilled,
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

const twoActions = [
  { id: 'retry', label: 'Retry' },
  { id: 'details', label: 'Details' },
];

// Actions are an array property, so they are set from script.
async function setActions(page: Page, actions: InlineNotificationAction[]) {
  const notification = page.locator('ix-inline-notification');
  await notification.evaluate((el: HTMLIxInlineNotificationElement, value) => {
    el.actions = value;
  }, actions);
  await expect(notification.getByText(actions[0].label)).toBeVisible();
}

async function rect(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box as NonNullable<typeof box>;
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

regressionTest.describe('ix-inline-notification', () => {
  regressionTest('renders', async ({ mount, page }) => {
    await mount(
      `<ix-inline-notification heading="Title" message="Message"></ix-inline-notification>`,
      { icons }
    );
    const notification = page.locator('ix-inline-notification');

    await expect(notification).toHaveAttribute('hydrated');
    await expect(notification).toHaveAttribute('variant', 'information');
    await expect(notification).toHaveAttribute('size', 'small');
    // Hidden separator keeps heading and message apart for screen readers.
    await expect(notification.getByRole('status')).toContainText(
      'Title. Message'
    );
    await expect(
      notification.getByRole('button', { name: 'Close notification' })
    ).toHaveCount(0);
  });

  for (const { variant, label, role } of variants) {
    regressionTest(
      `${variant} exposes ${role} role and status label`,
      async ({ mount, page }) => {
        await mount(
          `<ix-inline-notification variant="${variant}" message="Message"></ix-inline-notification>`,
          { icons }
        );
        const region = page.locator('ix-inline-notification').getByRole(role);

        await expect(region).toBeVisible();
        await expect(region.getByRole('img', { name: label })).toBeVisible();
      }
    );
  }

  regressionTest(
    'slotted content replaces message',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Fallback"><b>Rich</b> message</ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      await expect(notification.getByText('Rich')).toBeVisible();
      await expect(notification.getByText('Fallback')).toBeHidden();
    }
  );

  regressionTest(
    'shows message when only whitespace is slotted',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message">
        </ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      await expect(notification).toHaveAttribute('hydrated');
      await expect(notification.getByText('Message')).toBeVisible();
    }
  );

  regressionTest(
    'updates the message fallback when slotted text changes in place',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Fallback"> </ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');
      await expect(notification.getByText('Fallback')).toBeVisible();

      // Frameworks update interpolated text in place, without slotchange.
      const setText = (text: string) =>
        notification.evaluate((el, value) => {
          (el.firstChild as Text).data = value;
        }, text);

      await setText('Live');
      await expect(notification.getByText('Live')).toBeVisible();
      await expect(notification.getByText('Fallback')).toBeHidden();

      await setText(' ');
      await expect(notification.getByText('Fallback')).toBeVisible();
    }
  );

  regressionTest(
    'shows the message next to the title only when both fit on one line',
    async ({ mount, page }) => {
      await mount(
        `<div style="width: 30rem">
          <ix-inline-notification class="short" heading="Title" message="Message"></ix-inline-notification>
          <ix-inline-notification class="long" heading="Title" message="This message is too long to fit on the same line as the title in this narrow notification"></ix-inline-notification>
        </div>`,
        { icons }
      );
      for (const notification of await page
        .locator('ix-inline-notification')
        .all()) {
        await expect(notification).toHaveAttribute('hydrated');
      }
      const box = async (cls: string, text: string) => {
        const rect = await page
          .locator(`ix-inline-notification.${cls}`)
          .getByText(text, { exact: true })
          .boundingBox();
        expect(rect).not.toBeNull();
        return rect as NonNullable<typeof rect>;
      };

      const shortHeading = await box('short', 'Title');
      const shortMessage = await box('short', 'Message');
      expect(shortMessage.y).toBe(shortHeading.y);
      expect(shortMessage.x).toBeGreaterThan(shortHeading.x);

      const longHeading = await box('long', 'Title');
      const longMessage = await box(
        'long',
        'This message is too long to fit on the same line as the title in this narrow notification'
      );
      expect(longMessage.y).toBeGreaterThanOrEqual(
        longHeading.y + longHeading.height
      );
      expect(longMessage.x).toBe(longHeading.x);
    }
  );

  regressionTest(
    'centers actions on wrapped text and keeps close on the first line',
    async ({ mount, page }) => {
      await mount(
        `<div style="width: 30rem">
          <ix-inline-notification heading="Title" message="This message is too long to fit on the same line as the title in this narrow notification" dismissible></ix-inline-notification>
        </div>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');
      await setActions(page, [{ id: 'retry', label: 'Retry' }]);

      const center = (box: { y: number; height: number }) =>
        box.y + box.height / 2;
      const host = await rect(notification);
      const action = await rect(
        notification.getByRole('button', { name: 'Retry' })
      );
      const close = await rect(
        notification.getByRole('button', { name: 'Close notification' })
      );
      const heading = await rect(
        notification.getByText('Title', { exact: true })
      );

      expect(Math.abs(center(action) - center(host))).toBeLessThanOrEqual(1);
      expect(Math.abs(center(close) - center(heading))).toBeLessThanOrEqual(1);
    }
  );

  regressionTest(
    'moves small actions below the text when space is tight',
    async ({ mount, page }) => {
      const message = 'This message is too long to fit on the same line';
      await mount(
        `<div class="container" style="width: 40rem">
          <ix-inline-notification heading="Title" message="${message}" dismissible></ix-inline-notification>
        </div>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');
      await setActions(page, [
        { id: 'details', label: 'View details' },
        { id: 'restart', label: 'Restart device' },
      ]);

      const text = notification.getByText(message);
      const action = notification.getByRole('button', { name: 'View details' });

      expect((await rect(action)).x).toBeGreaterThan((await rect(text)).x);
      expect((await rect(action)).y).toBeLessThan(
        (await rect(text)).y + (await rect(text)).height
      );

      await page.locator('.container').evaluate((el: HTMLElement) => {
        el.style.width = '20rem';
      });

      const textBox = await rect(text);
      const actionBox = await rect(action);
      const host = await rect(notification);
      const heading = await rect(
        notification.getByText('Title', { exact: true })
      );
      const close = await rect(
        notification.getByRole('button', { name: 'Close notification' })
      );
      expect(actionBox.y).toBeGreaterThanOrEqual(textBox.y + textBox.height);
      expect(actionBox.x).toBeCloseTo(textBox.x, 0);
      expect(textBox.width).toBeGreaterThan(200);
      expect(close.x + close.width).toBeLessThanOrEqual(host.x + host.width);
      expect(close.y).toBeLessThan(heading.y + heading.height);
    }
  );

  for (const size of ['small', 'large'] as const) {
    regressionTest(
      `wraps long action labels inside a narrow ${size} notification`,
      async ({ mount, page }) => {
        await mount(
          `<div style="width: 20rem">
            <ix-inline-notification size="${size}" heading="Title" message="Message" dismissible></ix-inline-notification>
          </div>`,
          { icons }
        );
        const notification = page.locator('ix-inline-notification');
        await expect(notification).toHaveAttribute('hydrated');
        await setActions(page, [
          {
            id: 'unbroken',
            label: 'DownloadTheCompleteDiagnosticsReportForThisDeviceNow',
          },
          {
            id: 'words',
            label: 'Download the complete diagnostics report now',
            href: '#',
          },
        ]);

        const host = await rect(notification);
        for (const control of [
          notification.getByRole('button', { name: 'DownloadThe' }),
          notification.getByRole('link', { name: 'Download the' }),
          notification.getByRole('button', { name: 'Close notification' }),
        ]) {
          const box = await rect(control);
          expect(box.x + box.width).toBeLessThanOrEqual(host.x + host.width);
        }
      }
    );
  }

  regressionTest('overrides accessible labels', async ({ mount, page }) => {
    await mount(
      `<ix-inline-notification
        variant="warning"
        message="Message"
        dismissible
        aria-label-icon="Achtung"
        aria-label-close-button="Schließen"
      ></ix-inline-notification>`,
      { icons }
    );
    const notification = page.locator('ix-inline-notification');

    await expect(
      notification.getByRole('img', { name: 'Achtung' })
    ).toBeVisible();
    await expect(
      notification.getByRole('button', { name: 'Schließen' })
    ).toBeVisible();
  });

  regressionTest(
    'renders at most 2 actions in both sizes',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message"></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await setActions(page, [...twoActions, { id: 'more', label: 'More' }]);

      await expect(notification.getByRole('button')).toHaveText([
        'Retry',
        'Details',
      ]);

      await notification.evaluate((el: HTMLIxInlineNotificationElement) => {
        el.size = 'large';
      });

      await expect(notification.getByRole('button')).toHaveText([
        'Retry',
        'Details',
      ]);
    }
  );

  regressionTest(
    'emits actionClick with the action',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification size="large" message="Message"></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await setActions(page, twoActions);

      const actionClicks = await recordEvents(notification, 'actionClick');
      await notification.getByRole('button', { name: 'Details' }).click();

      await expect
        .poll(actionClicks)
        .toEqual([{ id: 'details', label: 'Details' }]);
    }
  );

  regressionTest(
    'renders href actions as links and lets actionClick cancel navigation',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message"></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await setActions(page, [
        { id: 'docs', label: 'Docs', href: '#docs', target: '_blank' },
      ]);
      const link = notification.getByRole('link', { name: 'Docs' });

      await expect(link).toHaveAttribute('href', '#docs');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');

      await notification.evaluate((el) =>
        el.addEventListener('actionClick', (event) => event.preventDefault())
      );
      const pagesBefore = page.context().pages().length;
      await link.click();

      expect(page.context().pages()).toHaveLength(pagesBefore);
    }
  );

  regressionTest(
    'closes after closeClick and hides when the animation completes',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      const closeClicks = await recordEvents(notification, 'closeClick');
      const animationsCompleted = await recordEvents(
        notification,
        'closeAnimationCompleted'
      );
      await notification
        .getByRole('button', { name: 'Close notification' })
        .click();

      await expect.poll(closeClicks).toHaveLength(1);
      await expect.poll(animationsCompleted).toHaveLength(1);
      await expect(notification).toBeHidden();
    }
  );

  regressionTest(
    'is out of the layout when closeAnimationCompleted fires',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');
      await notification.evaluate((el) => {
        el.addEventListener('closeAnimationCompleted', () =>
          el.setAttribute(
            'data-display-on-complete',
            getComputedStyle(el).display
          )
        );
      });

      await notification
        .getByRole('button', { name: 'Close notification' })
        .click();

      await expect(notification).toHaveAttribute(
        'data-display-on-complete',
        'none'
      );
    }
  );

  regressionTest(
    'emits closeClick once for repeated clicks during the fade',
    async ({ mount, page }) => {
      // The fade has no duration with reduced motion.
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');

      const closeClicks = await recordEvents(notification, 'closeClick');
      const animationsCompleted = await recordEvents(
        notification,
        'closeAnimationCompleted'
      );
      await notification
        .getByRole('button', { name: 'Close notification' })
        .dblclick();

      await expect(notification).toBeHidden();
      expect(await closeClicks()).toHaveLength(1);
      expect(await animationsCompleted()).toHaveLength(1);
    }
  );

  regressionTest(
    'still closes when the fade is interrupted',
    async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');
      const animationsCompleted = await recordEvents(
        notification,
        'closeAnimationCompleted'
      );

      await notification
        .getByRole('button', { name: 'Close notification' })
        .click();
      const cancelled = await notification.evaluate((el) => {
        const animations = el.getAnimations();
        animations.forEach((animation) => animation.cancel());
        return animations.length;
      });
      expect(cancelled).toBeGreaterThan(0);

      await expect.poll(animationsCompleted).toHaveLength(1);
      await expect(notification).toBeHidden();
    }
  );

  regressionTest(
    'emits closeAnimationCompleted when removed during the fade',
    async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await expect(notification).toHaveAttribute('hydrated');
      await recordEvents(notification, 'closeAnimationCompleted');

      await notification
        .getByRole('button', { name: 'Close notification' })
        .click();
      // Keeps a handle, since the detached host is no longer locatable.
      const host = await notification.elementHandle();
      if (!host) throw new Error('notification not found');
      await host.evaluate((el) => el.remove());

      await expect
        .poll(() =>
          host.evaluate(
            (el) =>
              (el as HTMLElement & { __events: Record<string, unknown[]> })
                .__events.closeAnimationCompleted.length
          )
        )
        .toBe(1);
    }
  );

  regressionTest(
    'stays open when closeClick is prevented',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await notification.evaluate((el) =>
        el.addEventListener('closeClick', (event) => event.preventDefault())
      );

      const closeClicks = await recordEvents(notification, 'closeClick');
      await notification
        .getByRole('button', { name: 'Close notification' })
        .click();
      await expect.poll(closeClicks).toHaveLength(1);

      await expect(notification).toBeVisible();
      await expect(notification).not.toHaveClass(/\bclosed\b/);
    }
  );

  regressionTest(
    'tabs through actions, then the close button',
    async ({ mount, page }) => {
      await mount(
        `<button>Before</button>
        <ix-inline-notification size="large" heading="Title" message="Message" dismissible></ix-inline-notification>
        <button>After</button>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await setActions(page, twoActions);

      await page.getByRole('button', { name: 'Before' }).focus();
      await page.keyboard.press('Tab');
      await expect(
        notification.getByRole('button', { name: 'Retry' })
      ).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(
        notification.getByRole('button', { name: 'Details' })
      ).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(
        notification.getByRole('button', { name: 'Close notification' })
      ).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
    }
  );

  regressionTest(
    'activates actions and close with Enter and Space',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');
      await setActions(page, [twoActions[0]]);

      const actionClicks = await recordEvents(notification, 'actionClick');
      await notification.getByRole('button', { name: 'Retry' }).focus();
      await page.keyboard.press('Enter');
      await expect.poll(actionClicks).toEqual([twoActions[0]]);

      const closeClicks = await recordEvents(notification, 'closeClick');
      await notification
        .getByRole('button', { name: 'Close notification' })
        .focus();
      await page.keyboard.press('Space');
      await expect.poll(closeClicks).toHaveLength(1);
      await expect(notification).toBeHidden();
    }
  );

  regressionTest(
    'hides immediately with reduced motion',
    async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mount(
        `<ix-inline-notification message="Message" dismissible></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      await notification
        .getByRole('button', { name: 'Close notification' })
        .click();

      await expect(notification).toBeHidden();
    }
  );

  regressionTest(
    'hides the empty message next to a heading',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification size="large" heading="Saved"></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      await expect(notification.getByText('Saved')).toBeVisible();
      // No accessible role; hidden so it adds no flex gap.
      await expect(notification.locator('.message')).toBeHidden();
      await expect(notification.locator('.separator')).toHaveCount(0);
    }
  );

  regressionTest(
    'shows slotted text instead of the message on first render',
    async ({ mount, page }) => {
      await mount(
        `<ix-inline-notification message="Property">Slotted</ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      await expect(notification.getByText('Slotted')).toBeVisible();
      await expect(notification.getByText('Property')).toHaveCount(0);
    }
  );

  regressionTest(
    'falls back to information for an unsupported variant',
    async ({ mount, page }) => {
      const warnings: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'warning') warnings.push(message.text());
      });
      await mount(
        `<ix-inline-notification variant="info" message="Message"></ix-inline-notification>`,
        { icons }
      );
      const notification = page.locator('ix-inline-notification');

      await expect(
        notification.getByRole('img', { name: 'Information' })
      ).toBeVisible();
      await expect(notification.getByRole('status')).toBeVisible();
      expect(warnings.some((text) => text.includes('"info"'))).toBe(true);
    }
  );

  regressionTest(
    'recreates the live region when the role changes',
    async ({ mount, page }) => {
      await mount(`<ix-inline-notification>Slotted</ix-inline-notification>`, {
        icons,
      });
      const notification = page.locator('ix-inline-notification');
      await expect(notification.getByRole('status')).toBeVisible();
      await notification
        .getByRole('status')
        .evaluate((el) => el.setAttribute('data-old', ''));

      await notification.evaluate((el: HTMLIxInlineNotificationElement) => {
        el.variant = 'error';
      });

      const alert = notification.getByRole('alert');
      await expect(alert).toBeVisible();
      // A new node is announced; a role flip on the old one often isn't.
      await expect(alert).not.toHaveAttribute('data-old');
      await expect(notification.getByText('Slotted')).toBeVisible();
    }
  );

  regressionTest('skips actions without a label', async ({ mount, page }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning') warnings.push(message.text());
    });
    await mount(
      `<ix-inline-notification message="Message"></ix-inline-notification>`,
      { icons }
    );
    const notification = page.locator('ix-inline-notification');
    await setActions(page, [
      { id: 'retry', label: 'Retry' },
      { id: 'empty', label: ' ' },
    ]);

    await expect(notification.getByRole('button')).toHaveText(['Retry']);
    expect(warnings.some((text) => text.includes('without a label'))).toBe(
      true
    );
  });

  regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
    await mount(
      ['small', 'large']
        .flatMap((size) =>
          variants.map(
            ({ variant }) =>
              `<ix-inline-notification size="${size}" variant="${variant}" heading="Title" message="Message" dismissible></ix-inline-notification>`
          )
        )
        .join(''),
      { icons }
    );
    await page
      .locator('ix-inline-notification')
      .evaluateAll((elements: HTMLIxInlineNotificationElement[], actions) => {
        elements.forEach((el) => (el.actions = actions));
      }, twoActions);
    await expect(
      page.locator('ix-inline-notification .action').first()
    ).toBeVisible();

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);
  });
});
