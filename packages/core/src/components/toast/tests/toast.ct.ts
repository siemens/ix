/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, type JSHandle, type Locator } from '@playwright/test';
import {
  iconAlarm,
  iconError,
  iconInfo,
  iconSuccess,
  iconWarning,
  iconWarningOctagon,
  iconWarningRhomb,
} from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';
import { toast } from '../toast-utils';
import type { ToastType } from '../toast.types';
import type { ShowToastResult } from '../toast-container.types';
import type { ToastUpdateConfig } from '../toast-utils';

declare global {
  interface Window {
    toast: typeof toast;
  }
}

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount('');

  await page.evaluate(async () => {
    await window.toast({
      title: 'Info',
      message: 'This is a toast message',
      autoClose: false,
    });
  });

  const toast = page.getByRole('alert');
  await expect(toast).toHaveAttribute('hydrated');
  await expect(toast).toBeVisible();
  await expect(
    toast.getByRole('button', { name: 'Close toast' })
  ).toBeVisible();
  await expect(toast.locator('.toast-icon')).toHaveAttribute(
    'aria-hidden',
    'true'
  );

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

const toastTypes: { type: ToastType; icon: string }[] = [
  { type: 'success', icon: iconSuccess },
  { type: 'information', icon: iconInfo },
  { type: 'warning', icon: iconWarning },
  { type: 'error', icon: iconError },
  { type: 'danger', icon: iconAlarm },
  { type: 'caution', icon: iconWarningRhomb },
  { type: 'critical', icon: iconWarningOctagon },
];

regressionTest('renders', async ({ mount, page }) => {
  await mount('');

  await page.evaluate(() => {
    window.toast({
      message: 'This is a toast message',
    });
  });

  const toast = page.locator('ix-toast');
  await expect(toast).toHaveAttribute('hydrated');
  await expect(toast).toBeVisible();
});

regressionTest(
  'renders an accessible base toast with a neutral information icon and no status strip',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount('');
    await page.evaluate(async () => {
      await window.toast({
        type: 'base',
        title: 'Base toast',
        message: 'This is a base notification',
        autoClose: false,
      });
    });

    const toast = page.getByRole('alert');
    await expect(toast).toHaveAttribute('hydrated');
    await expect(toast).toHaveAttribute('type', 'base');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('This is a base notification');
    const icon = toast.getByTestId('toast-icon');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveJSProperty('name', iconInfo);
    await expect(icon).toHaveClass(/status-icon/);
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    await expect(icon).toHaveCSS(
      'color',
      await toast
        .locator('.toast-message')
        .evaluate((element) => getComputedStyle(element).color)
    );
    expect(
      await toast.evaluate(
        (element) => getComputedStyle(element, '::before').content
      )
    ).toBe('none');
    expect(await toast.boundingBox()).toMatchObject({ width: 320, height: 70 });

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);

    await toast.getByRole('button', { name: 'Close toast' }).click();
    await expect(toast).toHaveCount(0);
  }
);

regressionTest(
  'supports custom icons and hideIcon for base toasts without adding a status strip',
  async ({ mount, page }) => {
    await mount(
      `<ix-toast type="base" toast-title="Base toast" prevent-auto-close>
        Custom icon notification
      </ix-toast>`,
      { icons: { iconSuccess } }
    );

    const toast = page.getByRole('alert');
    await expect(toast).toHaveAttribute('hydrated');
    await expect(toast.getByTestId('toast-icon')).toHaveJSProperty(
      'name',
      iconInfo
    );

    await toast.evaluate((element: HTMLIxToastElement, customIcon) => {
      element.icon = customIcon;
      element.iconColor = '--si-sys-color-border-success';
      element.style.setProperty('--ix-toast--status-color', 'rgb(1, 2, 3)');
    }, iconSuccess);

    const icon = toast.getByTestId('toast-icon');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveJSProperty('name', iconSuccess);
    await expect(icon).toHaveJSProperty(
      'color',
      '--si-sys-color-border-success'
    );
    await expect(toast.locator('.toast-icon')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    expect(
      await toast.evaluate(
        (element) => getComputedStyle(element, '::before').content
      )
    ).toBe('none');

    await toast.evaluate((element: HTMLIxToastElement) => {
      element.hideIcon = true;
    });
    await expect(toast.locator('.toast-icon')).toHaveCount(0);

    await toast.evaluate((element: HTMLIxToastElement) => {
      element.hideIcon = false;
    });
    await expect(icon).toBeVisible();

    await toast.evaluate((element: HTMLIxToastElement) => {
      element.icon = undefined;
    });
    await expect(icon).toHaveJSProperty('name', iconInfo);
    await expect(icon).toHaveClass(/status-icon/);
    await expect(icon).toHaveCSS('color', 'rgb(1, 2, 3)');
  }
);

regressionTest(
  'updates the icon color and status strip when switching to and from base',
  async ({ mount, page }) => {
    await mount(`
      <ix-toast toast-title="Toast headline" prevent-auto-close>
        Lorem ipsum dolor sit amet
      </ix-toast>
    `);

    const toast = page.getByRole('alert');
    await expect(toast).toHaveAttribute('hydrated');
    await expect(toast.getByTestId('toast-icon')).toHaveJSProperty(
      'name',
      iconInfo
    );

    for (const type of ['base', 'warning', 'base', 'information'] as const) {
      await toast.evaluate((element: HTMLIxToastElement, type) => {
        element.type = type;
      }, type);
      await expect(toast).toHaveAttribute('type', type);
      const icon = toast.getByTestId('toast-icon');
      await expect(icon).toBeVisible();
      await expect(icon).toHaveJSProperty(
        'name',
        type === 'warning' ? iconWarning : iconInfo
      );
      await expect(icon).toHaveClass(/status-icon/);
      expect(
        await toast.evaluate(
          (element) => getComputedStyle(element, '::before').content
        )
      ).toBe(type === 'base' ? 'none' : '""');
      if (type === 'base') {
        await expect(icon).toHaveCSS(
          'color',
          await toast
            .locator('.toast-message')
            .evaluate((element) => getComputedStyle(element).color)
        );
      } else {
        expect(
          await toast.evaluate(
            (element) => getComputedStyle(element, '::before').backgroundColor
          )
        ).toBe(
          await icon.evaluate((element) => getComputedStyle(element).color)
        );
      }
    }
  }
);

regressionTest(
  'clips the timer bar to the rounded toast corners',
  async ({ mount, page }) => {
    await mount(`
      <ix-toast toast-title="Toast headline" auto-close-delay="100000">
        Lorem ipsum dolor sit amet
      </ix-toast>
    `);

    const toast = page.getByRole('alert');
    await expect(toast).toHaveAttribute('hydrated');
    const bar = toast.locator('.toast-progress-bar');
    await bar.evaluate((element) => {
      element.style.animation = 'none';
      element.style.transform = 'scaleX(1)';
    });

    for (const radius of [null, '12px']) {
      if (radius) {
        await toast.evaluate((element, value) => {
          element.style.setProperty('--ix-toast--border-radius', value);
        }, radius);
      }

      const hits = await bar.evaluate((element) => {
        const root = element.getRootNode();
        if (!(root instanceof ShadowRoot)) {
          throw new Error('The timer bar must be inside the toast shadow root');
        }
        const { left, right, bottom, width, height } =
          element.getBoundingClientRect();
        return {
          bottomLeft:
            root.elementFromPoint(left + 0.5, bottom - 0.5) === element,
          bottomRight:
            root.elementFromPoint(right - 0.5, bottom - 0.5) === element,
          center:
            root.elementFromPoint(left + width / 2, bottom - height / 2) ===
            element,
        };
      });
      expect(hits).toEqual({
        bottomLeft: false,
        bottomRight: false,
        center: true,
      });
    }

    await bar.evaluate((element) => {
      element.style.transform = 'scaleX(0.5)';
    });
    const toastWidth = await toast.evaluate(
      (element) => element.getBoundingClientRect().width
    );
    const barWidth = await bar.evaluate(
      (element) => element.getBoundingClientRect().width
    );
    expect(barWidth).toBe(toastWidth / 2);
  }
);

for (const { type } of toastTypes) {
  regressionTest(
    `aligns the ${type} toast with the design`,
    async ({ mount, page }) => {
      await mount(`
        <ix-toast type="${type}" toast-title="Toast headline" auto-close-delay="100000">
          Lorem ipsum dolor sit amet
        </ix-toast>
      `);

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await toast.evaluate((element: HTMLIxToastElement) => element.pause());

      const title = toast.locator('ix-typography');
      const message = toast.locator('.toast-message');
      const icon = toast.getByTestId('toast-icon');
      await expect(title).toHaveCSS('margin', '0px');
      await expect(toast.locator('.toast-action')).toHaveCSS(
        'margin-top',
        '0px'
      );

      const bounds = await toast.boundingBox();
      expect(bounds).toMatchObject({ width: 320, height: 70 });
      const titleBounds = await title.boundingBox();
      const messageBounds = await message.boundingBox();
      const iconBounds = await icon.boundingBox();
      expect(titleBounds).not.toBeNull();
      expect(messageBounds).not.toBeNull();
      expect(iconBounds).not.toBeNull();
      expect(titleBounds).toMatchObject({
        x: messageBounds?.x,
        y: iconBounds?.y,
      });
      expect(messageBounds?.y).toBe(
        await title.evaluate(
          (element) => element.getBoundingClientRect().bottom
        )
      );

      const strip = await toast.evaluate((element) => {
        const style = getComputedStyle(element, '::before');
        return {
          content: style.content,
          position: style.position,
          width: style.width,
          height: style.height,
          left: style.left,
          pointerEvents: style.pointerEvents,
          zIndex: style.zIndex,
          color: style.backgroundColor,
        };
      });
      expect(strip).toMatchObject({
        content: '""',
        position: 'absolute',
        width: '4px',
        height: '70px',
        left: '0px',
        pointerEvents: 'none',
        zIndex: '1',
        color: await icon.evaluate(
          (element) => getComputedStyle(element).color
        ),
      });
    }
  );
}

regressionTest(
  'uses the shared status color for default icons and the strip',
  async ({ mount, page }) => {
    await mount(`
      <ix-toast toast-title="Toast headline" prevent-auto-close>
        Lorem ipsum dolor sit amet
      </ix-toast>
    `);

    const toast = page.getByRole('alert');
    const icon = toast.getByTestId('toast-icon');
    await expect(toast).toHaveAttribute('hydrated');
    const initialColor = await icon.evaluate(
      (element) => getComputedStyle(element).color
    );

    await toast.evaluate((element) => {
      element.style.setProperty(
        '--ix-toast--status-color',
        'var(--si-sys-color-border-caution)'
      );
    });

    const overriddenColor = await icon.evaluate(
      (element) => getComputedStyle(element).color
    );
    expect(overriddenColor).not.toBe(initialColor);
    expect(
      await toast.evaluate(
        (element) => getComputedStyle(element, '::before').backgroundColor
      )
    ).toBe(overriddenColor);
  }
);

regressionTest(
  'preserves custom icon colors independently of the status strip',
  async ({ mount, page }) => {
    await mount('');
    await page.evaluate(async (customIcon) => {
      await window.toast({
        title: 'Toast headline',
        message: 'Lorem ipsum dolor sit amet',
        type: 'warning',
        icon: customIcon,
        iconColor: '--si-sys-color-border-success',
        autoClose: false,
      });
    }, iconInfo);

    const toast = page.getByRole('alert');
    const icon = toast.getByTestId('toast-icon');
    await expect(toast).toHaveAttribute('hydrated');
    await expect(icon).toHaveJSProperty('name', iconInfo);
    await expect(icon).toHaveJSProperty(
      'color',
      '--si-sys-color-border-success'
    );
    const customColor = await icon.evaluate(
      (element) => getComputedStyle(element).color
    );
    expect(
      await toast.evaluate(
        (element) => getComputedStyle(element, '::before').backgroundColor
      )
    ).not.toBe(customColor);

    await toast.evaluate((element) => {
      element.style.setProperty(
        '--ix-toast--status-color',
        'var(--si-sys-color-border-critical)'
      );
    });
    await expect(icon).toHaveCSS('color', customColor);
  }
);

regressionTest(
  'updates the status strip when the type changes and keeps it when the icon is hidden',
  async ({ mount, page }) => {
    await mount(`
      <ix-toast toast-title="Toast headline" prevent-auto-close>
        Lorem ipsum dolor sit amet
      </ix-toast>
    `);

    const toast = page.getByRole('alert');
    await expect(toast).toHaveAttribute('hydrated');
    const informationColor = await toast.evaluate(
      (element) => getComputedStyle(element, '::before').backgroundColor
    );

    await toast.evaluate((element: HTMLIxToastElement) => {
      element.type = 'warning';
    });
    await expect(toast).toHaveAttribute('type', 'warning');
    const warningColor = await toast
      .getByTestId('toast-icon')
      .evaluate((element) => getComputedStyle(element).color);
    expect(warningColor).not.toBe(informationColor);
    expect(
      await toast.evaluate(
        (element) => getComputedStyle(element, '::before').backgroundColor
      )
    ).toBe(warningColor);

    await toast.evaluate((element: HTMLIxToastElement) => {
      element.hideIcon = true;
    });
    await expect(toast.getByTestId('toast-icon')).toHaveCount(0);
    expect(
      await toast.evaluate(
        (element) => getComputedStyle(element, '::before').backgroundColor
      )
    ).toBe(warningColor);
  }
);

regressionTest(
  'updates action spacing when slotted actions are added and removed',
  async ({ mount, page }) => {
    await mount(`
      <ix-toast toast-title="Toast headline" prevent-auto-close>
        Lorem ipsum dolor sit amet
      </ix-toast>
    `);

    const toast = page.getByRole('alert');
    const action = toast.locator('.toast-action');
    await expect(toast).toHaveAttribute('hydrated');
    await expect(action).toHaveCSS('margin-top', '0px');
    expect(await toast.boundingBox()).toMatchObject({ height: 70 });

    await toast.evaluate((element) => {
      const button = document.createElement('button');
      button.slot = 'action';
      button.textContent = 'Undo';
      element.appendChild(button);
    });

    await expect(toast.getByRole('button', { name: 'Undo' })).toBeVisible();
    await expect(action).toHaveCSS('margin-top', '8px');

    await toast.getByRole('button', { name: 'Undo' }).evaluate((button) => {
      button.remove();
    });

    await expect(action).toHaveCSS('margin-top', '0px');
    expect(await toast.boundingBox()).toMatchObject({ height: 70 });
  }
);

for (const hideIcon of [false, true]) {
  regressionTest(
    `keeps wrapped content aligned with hideIcon=${hideIcon}`,
    async ({ mount, page }) => {
      await mount(`
        <ix-toast toast-title="ThisIsAVeryLongToastHeadlineWithoutAnySpacesThatShouldWrap"
          prevent-auto-close ${hideIcon ? 'hide-icon' : ''}>
          ThisIsAVeryLongToastMessageWithoutAnySpacesThatShouldWrap
        </ix-toast>
      `);

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await expect(toast.getByTestId('toast-icon')).toHaveCount(
        hideIcon ? 0 : 1
      );
      const title = toast.locator('ix-typography');
      const message = toast.locator('.toast-message');
      const titleBounds = await title.boundingBox();
      const messageBounds = await message.boundingBox();
      expect(titleBounds).toMatchObject({ x: messageBounds?.x });
      expect(
        await toast.evaluate((element) => element.clientHeight)
      ).toBeGreaterThan(70);
      for (const content of [title, message]) {
        expect(
          await content.evaluate(
            (element) => element.scrollWidth <= element.clientWidth
          )
        ).toBe(true);
      }
    }
  );
}

regressionTest('respects compact density', async ({ mount, page }) => {
  await mount(`
    <ix-toast toast-title="Toast headline" prevent-auto-close>
      Lorem ipsum dolor sit amet
    </ix-toast>
  `);
  await page.evaluate(() => {
    document.body.setAttribute('data-ix-density', 'compact');
  });

  const toast = page.getByRole('alert');
  await expect(toast).toHaveAttribute('hydrated');
  await expect(toast).toHaveCSS('max-width', '240px');
  expect(await toast.boundingBox()).toMatchObject({ width: 240, height: 52 });
  const titleBounds = await toast.locator('ix-typography').boundingBox();
  const messageBounds = await toast.locator('.toast-message').boundingBox();
  expect(titleBounds).toMatchObject({ x: messageBounds?.x });
});

regressionTest(
  'removes the toast after the fade-out animation ended',
  async ({ mount, page }) => {
    await mount('');

    const events = await page.evaluate(
      () =>
        new Promise<string[]>((resolve) => {
          const events: string[] = [];

          window
            .toast({ message: 'Auto close', autoCloseDelay: 200 })
            .then(() => {
              const element = document.querySelector('ix-toast')!;

              element.addEventListener('animationend', (event) => {
                if (event.animationName === 'toast-fade-out') {
                  events.push('animationend');
                }
              });

              new MutationObserver((_, observer) => {
                if (!element.isConnected) {
                  events.push('removed');
                  observer.disconnect();
                  resolve(events);
                }
              }).observe(document.body, { childList: true, subtree: true });
            });
        })
    );

    expect(events).toEqual(['animationend', 'removed']);
  }
);

regressionTest(
  'sets live-region attributes for screen reader announcements',
  async ({ mount, page }) => {
    await mount('');

    await page.evaluate(() => {
      window.toast({
        title: 'Info',
        message: 'Toast announcement',
      });
    });

    const toast = page.locator('ix-toast');
    await expect(toast).toHaveAttribute('hydrated');
    await expect(toast).toHaveAttribute('role', 'alert');
    await expect(toast).toHaveAttribute('aria-live', 'polite');
    await expect(toast).toHaveAttribute('aria-atomic', 'true');
    await expect(toast).toContainText('Info');
    await expect(toast).toContainText('Toast announcement');
  }
);

regressionTest(
  'should be visible through overlays',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-application-header></ix-application-header>
        <ix-menu>
          <ix-menu-settings>
          </ix-menu-settings>
        </ix-menu>
      </ix-application>
    `);

    const settingsButton = page.getByRole('menuitem', { name: 'Settings' });
    await settingsButton.click();

    // Wait for the menu to be visible
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      window.toast({
        message: 'This is a toast message',
      });
    });

    const toast = page.locator('ix-toast');
    const closeToast = toast.locator('ix-icon-button');
    await expect(toast).toHaveAttribute('hydrated');

    await closeToast.click();
    await expect(toast).not.toBeVisible();
  }
);

regressionTest(
  'verify functionality of pause and resume api',
  async ({ mount, page }) => {
    await mount('');
    const toastHandle = await page.evaluateHandle(() => {
      return window.toast({
        message: 'Pause/Resume test',
        autoCloseDelay: 1000,
      });
    });

    const toast = page.locator('ix-toast');
    await expect(toast).toBeVisible();

    await page.evaluate((handle) => {
      handle.pause();
    }, toastHandle);

    // Wait for the toast to be paused and check persistence
    await page.waitForTimeout(1500);
    await expect(toast).toBeVisible();

    await page.evaluate((handle) => {
      handle.resume();
    }, toastHandle);

    // Wait for the toast to be resumed and check disappearance
    await page.waitForTimeout(1500);
    await expect(toast).not.toBeVisible();
  }
);

regressionTest('verify isPaused method', async ({ mount, page }) => {
  await mount('');
  const toastHandle = await page.evaluateHandle(() => {
    return window.toast({
      message: 'isPaused test',
      autoCloseDelay: 2000,
    });
  });

  // Should not be paused initially
  let paused = await page.evaluate(async (handle) => {
    return await handle.isPaused();
  }, toastHandle);
  expect(paused).toBe(false);

  // Pause and check
  await page.evaluate((handle) => handle.pause(), toastHandle);
  paused = await page.evaluate(async (handle) => {
    return await handle.isPaused();
  }, toastHandle);
  expect(paused).toBe(true);

  // Resume and check
  await page.evaluate((handle) => handle.resume(), toastHandle);
  paused = await page.evaluate(async (handle) => {
    return await handle.isPaused();
  }, toastHandle);
  expect(paused).toBe(false);
});

regressionTest(
  'defaults to information type and reflects type to attribute',
  async ({ mount, page }) => {
    await mount('');
    await page.evaluate(() => {
      window.toast({ message: 'Default type toast', autoClose: false });
    });
    const toastEl = page.locator('ix-toast').first();
    await expect(toastEl).toHaveAttribute('hydrated');
    await expect(toastEl).toHaveAttribute('type', 'information');

    for (const { type } of toastTypes) {
      await page.evaluate((t) => {
        window.toast({ message: `${t} toast`, type: t, autoClose: false });
      }, type);
      const lastToast = page.locator('ix-toast').last();
      await expect(lastToast).toHaveAttribute('hydrated');
      await expect(lastToast).toHaveAttribute('type', type);
    }
  }
);

for (const { type, icon } of toastTypes) {
  regressionTest(
    `renders ${type} type with its status icon`,
    async ({ mount, page }) => {
      await mount('');
      await page.evaluate((t) => {
        window.toast({ message: `${t} toast`, type: t, autoClose: false });
      }, type);

      const toastEl = page.locator('ix-toast').last();
      await expect(toastEl).toHaveAttribute('hydrated');
      await expect(toastEl.getByTestId('toast-icon')).toHaveJSProperty(
        'name',
        icon
      );
      await expect(toastEl.getByTestId('toast-icon')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
    }
  );
}

regressionTest(
  'exposes renamed and new toast helpers',
  async ({ mount, page }) => {
    await mount('');

    await page.evaluate(async () => {
      await window.toast.base({
        type: 'warning',
        message: 'base',
        autoClose: false,
      });
    });
    const baseToast = page.getByRole('alert').last();
    await expect(baseToast).toHaveAttribute('hydrated');
    await expect(baseToast).toHaveAttribute('type', 'base');
    await expect(baseToast.getByTestId('toast-icon')).toHaveJSProperty(
      'name',
      iconInfo
    );
    await expect(baseToast.getByTestId('toast-icon')).toHaveClass(
      /status-icon/
    );

    await page.evaluate(async () => {
      await window.toast.information({
        message: 'information',
        autoClose: false,
      });
    });
    await expect(page.locator('ix-toast').last()).toHaveAttribute(
      'type',
      'information'
    );

    await page.evaluate(async () => {
      await window.toast.danger({ message: 'danger', autoClose: false });
    });
    await expect(page.locator('ix-toast').last()).toHaveAttribute(
      'type',
      'danger'
    );

    await page.evaluate(async () => {
      await window.toast.caution({ message: 'caution', autoClose: false });
    });
    await expect(page.locator('ix-toast').last()).toHaveAttribute(
      'type',
      'caution'
    );

    await page.evaluate(async () => {
      await window.toast.critical({ message: 'critical', autoClose: false });
    });
    await expect(page.locator('ix-toast').last()).toHaveAttribute(
      'type',
      'critical'
    );
  }
);

type CountdownMarker = HTMLElement & { countdownMarker?: boolean };

/**
 * Marks the current progress bar, so a later read can tell whether the
 * countdown was restarted (a restart replaces the progress bar).
 */
async function markCountdown(toast: Locator) {
  await toast
    .locator('.toast-progress-bar')
    .evaluate((bar: CountdownMarker) => {
      bar.countdownMarker = true;
    });
}

async function readCountdown(toast: Locator) {
  return toast
    .locator('.toast-progress-bar')
    .evaluate((bar: CountdownMarker) => {
      const [animation] = bar.getAnimations();
      return {
        restarted: !bar.countdownMarker,
        duration: animation?.effect?.getTiming().duration,
        currentTime: Number(animation?.currentTime ?? 0),
        playState: animation?.playState,
      };
    });
}

/**
 * Waits until the progress bar was replaced and its new animation is running.
 */
async function waitForRestartedCountdown(toast: Locator) {
  await expect
    .poll(async () => {
      const countdown = await readCountdown(toast);
      return countdown.restarted && countdown.playState !== undefined;
    })
    .toBe(true);
  return readCountdown(toast);
}

async function waitForCountdownProgress(toast: Locator, elapsed = 200) {
  await expect
    .poll(async () => (await readCountdown(toast)).currentTime)
    .toBeGreaterThan(elapsed);
}

function updateToast(
  page: import('@playwright/test').Page,
  result: JSHandle<ShowToastResult>,
  config: ToastUpdateConfig
) {
  return page.evaluate(({ result, config }) => result.update(config), {
    result,
    config,
  });
}

regressionTest.describe('update', () => {
  regressionTest(
    'changes title, message and type of the open toast in place',
    async ({ mount, page, makeAxeBuilder }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({
          title: 'Installing',
          message: 'Step 1 of 5',
          autoClose: false,
        })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      const element = await toast.elementHandle();

      await updateToast(page, result, {
        title: 'Installed',
        message: 'Ready to use',
        type: 'success',
      });

      await expect(toast).toHaveCount(1);
      expect(
        await page.evaluate(
          (element) => document.querySelector('ix-toast') === element,
          element
        )
      ).toBe(true);
      await expect(toast.locator('.toast-title')).toHaveText('Installed');
      await expect(toast).toContainText('Ready to use');
      await expect(toast).not.toContainText('Step 1 of 5');
      await expect(toast).toHaveAttribute('type', 'success');
      await expect(toast.getByTestId('toast-icon')).toHaveJSProperty(
        'name',
        iconSuccess
      );
      await expect(toast).toHaveAttribute('aria-live', 'polite');
      await expect(toast).toHaveAttribute('aria-atomic', 'true');

      const results = await makeAxeBuilder().analyze();
      expect(results.violations).toEqual([]);
    }
  );

  regressionTest(
    'changes only the settings that are passed and resets explicitly undefined ones',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({
          title: 'Connection lost',
          message: 'Reconnecting',
          type: 'warning',
          autoClose: false,
        })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');

      await updateToast(page, result, { message: 'Still reconnecting' });
      await expect(toast).toContainText('Still reconnecting');
      await expect(toast.locator('.toast-title')).toHaveText('Connection lost');
      await expect(toast).toHaveAttribute('type', 'warning');

      await page.evaluate(
        ({ result }) => result.update({ title: undefined, type: undefined }),
        { result }
      );
      await expect(toast.locator('.toast-title')).toHaveCount(0);
      await expect(toast).toHaveAttribute('type', 'information');
      await expect(toast).toContainText('Still reconnecting');
    }
  );

  regressionTest(
    'keeps the action when the message changes',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() => {
        const action = document.createElement('ix-button');
        action.textContent = 'Retry';
        return window.toast({
          message: 'Connection lost',
          action,
          autoClose: false,
        });
      });

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      const retry = toast.getByRole('button', { name: 'Retry' });
      await expect(retry).toBeVisible();

      await updateToast(page, result, { message: 'Still reconnecting' });
      await expect(toast).toContainText('Still reconnecting');
      await expect(toast).not.toContainText('Connection lost');
      await expect(retry).toBeVisible();

      await page.evaluate(
        ({ result }) => {
          const message = document.createElement('strong');
          message.textContent = 'Rich message';
          return result.update({ message });
        },
        { result }
      );
      await expect(toast.locator('strong')).toHaveText('Rich message');
      await expect(toast).not.toContainText('Still reconnecting');
      await expect(retry).toBeVisible();

      await updateToast(page, result, { message: 'Plain again' });
      await expect(toast.locator('strong')).toHaveCount(0);
      await expect(toast).toContainText('Plain again');
      await expect(retry).toBeVisible();

      await updateToast(page, result, { message: undefined });
      await expect(toast.locator('.toast-message')).toHaveText('');
      await expect(retry).toBeVisible();
    }
  );

  regressionTest(
    'changes icon, icon color and hideIcon',
    async ({ mount, page }) => {
      await mount('', { icons: { iconSuccess } });
      const result = await page.evaluateHandle(
        (icon) =>
          window.toast({
            message: 'Custom icon',
            type: 'warning',
            icon,
            autoClose: false,
          }),
        iconSuccess
      );

      const toast = page.getByRole('alert');
      const icon = toast.getByTestId('toast-icon');
      await expect(icon).toHaveJSProperty('name', iconSuccess);

      await updateToast(page, result, {
        iconColor: '--si-sys-color-border-success',
      });
      await expect(icon).toHaveJSProperty(
        'color',
        '--si-sys-color-border-success'
      );

      await updateToast(page, result, { icon: undefined });
      await expect(icon).toHaveJSProperty('name', iconWarning);

      await updateToast(page, result, { hideIcon: true });
      await expect(toast.locator('.toast-icon')).toHaveCount(0);

      await updateToast(page, result, { hideIcon: undefined });
      await expect(icon).toBeVisible();
    }
  );

  regressionTest(
    'leaves the countdown untouched when only content changes',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Saving', autoCloseDelay: 10000 })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await markCountdown(toast);
      await waitForCountdownProgress(toast);
      const before = await readCountdown(toast);

      await updateToast(page, result, {
        title: 'Saved',
        message: 'All changes saved',
        type: 'success',
      });
      await expect(toast).toContainText('All changes saved');

      const after = await readCountdown(toast);
      expect(after.restarted).toBe(false);
      expect(after.duration).toBe(10000);
      expect(after.currentTime).toBeGreaterThanOrEqual(before.currentTime);
    }
  );

  regressionTest(
    'restarts a running countdown when autoClose is passed',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Saving', autoCloseDelay: 10000 })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await markCountdown(toast);
      await waitForCountdownProgress(toast);

      await updateToast(page, result, { autoClose: true });

      const after = await waitForRestartedCountdown(toast);
      expect(after.duration).toBe(10000);
    }
  );

  regressionTest(
    'restarts a running countdown when the same autoCloseDelay is passed',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Saving', autoCloseDelay: 10000 })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await markCountdown(toast);
      await waitForCountdownProgress(toast);

      await updateToast(page, result, { autoCloseDelay: 10000 });

      const after = await waitForRestartedCountdown(toast);
      expect(after.duration).toBe(10000);
    }
  );

  regressionTest(
    'restarts a running countdown with a new autoCloseDelay',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Saving', autoCloseDelay: 10000 })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await markCountdown(toast);

      await updateToast(page, result, { autoCloseDelay: 20000 });

      const after = await waitForRestartedCountdown(toast);
      expect(after.duration).toBe(20000);
    }
  );

  regressionTest(
    'stops the countdown with autoClose false and closes after autoClose true',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({
          title: 'Installing',
          message: 'Step 1 of 2',
          autoCloseDelay: 10000,
        })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await expect(toast.locator('.toast-progress-bar')).toHaveCount(1);

      await updateToast(page, result, { autoClose: false });
      await expect(toast.locator('.toast-progress-bar')).toHaveCount(0);
      await expect(toast).toBeVisible();

      await updateToast(page, result, { message: 'Step 2 of 2' });
      await expect(toast.locator('.toast-progress-bar')).toHaveCount(0);

      await updateToast(page, result, {
        title: 'Installed',
        message: 'Ready to use',
        type: 'success',
        autoClose: true,
        autoCloseDelay: 300,
      });
      await expect(toast).toHaveCount(0);
    }
  );

  regressionTest(
    'stores autoCloseDelay without starting a countdown while autoClose is off',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Waiting', autoClose: false })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');

      await updateToast(page, result, { autoCloseDelay: 15000 });
      await expect(toast.locator('.toast-progress-bar')).toHaveCount(0);

      await updateToast(page, result, { autoClose: true });
      await expect(toast.locator('.toast-progress-bar')).toHaveCount(1);
      expect((await readCountdown(toast)).duration).toBe(15000);
    }
  );

  regressionTest(
    'keeps a paused toast paused when the countdown restarts',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Paused', autoCloseDelay: 10000 })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');
      await page.evaluate(({ result }) => result.pause(), { result });
      await markCountdown(toast);

      await updateToast(page, result, { autoClose: true });

      const after = await waitForRestartedCountdown(toast);
      expect(after.playState).toBe('paused');
      expect(
        await page.evaluate(({ result }) => result.isPaused(), { result })
      ).toBe(true);
    }
  );

  regressionTest(
    'does nothing after the toast is closed',
    async ({ mount, page }) => {
      await mount('');
      const result = await page.evaluateHandle(() =>
        window.toast({ message: 'Closing', autoClose: false })
      );

      const toast = page.getByRole('alert');
      await expect(toast).toHaveAttribute('hydrated');

      const closeCount = await page.evaluate(
        async ({ result }) => {
          let count = 0;
          result.onClose.on(() => count++);
          result.close();
          await result.update({ message: 'Too late', autoClose: true });
          return count;
        },
        { result }
      );

      expect(closeCount).toBe(1);
      await expect(page.locator('ix-toast')).toHaveCount(0);
    }
  );
});

regressionTest(
  'restarts the countdown when autoCloseDelay changes on ix-toast',
  async ({ mount, page }) => {
    await mount(`<ix-toast auto-close-delay="10000">Markup toast</ix-toast>`);

    const toast = page.getByRole('alert');
    await expect(toast).toHaveAttribute('hydrated');
    await markCountdown(toast);
    await waitForCountdownProgress(toast, 1000);
    const closed = toast.evaluate(
      (element) =>
        new Promise<boolean>((resolve) =>
          element.addEventListener('closeToast', () => resolve(true), {
            once: true,
          })
        )
    );

    // Shorter than the time already elapsed: without a restart, the toast
    // would close immediately.
    await toast.evaluate((element: HTMLIxToastElement) => {
      element.autoCloseDelay = 800;
    });

    const after = await waitForRestartedCountdown(toast);
    expect(after.duration).toBe(800);
    expect(await closed).toBe(true);
  }
);

regressionTest(
  'emits onClose once when closed during the auto-close fade-out',
  async ({ mount, page }) => {
    await mount('');

    // Create the toast and watch for the fade-out in one browser callback, so
    // the short countdown can't start the fade-out before the observer exists.
    const closeCount = await page.evaluate(async () => {
      const result = await window.toast({
        message: 'Fading',
        autoCloseDelay: 300,
      });
      let count = 0;
      result.onClose.on(() => count++);
      const toast = document.querySelector('ix-toast')!;

      await new Promise<void>((resolve) => {
        const isFading = () => toast.classList.contains('toast-fade-out');
        if (isFading()) {
          resolve();
          return;
        }
        const observer = new MutationObserver(() => {
          if (isFading()) {
            observer.disconnect();
            resolve();
          }
        });
        observer.observe(toast, {
          attributes: true,
          attributeFilter: ['class'],
        });
      });

      // The toast still emits `closeToast` from its fade-out fallback after
      // `close()` removed it.
      const lateCloseEvent = new Promise((resolve) =>
        toast.addEventListener('closeToast', resolve, { once: true })
      );
      result.close();
      await lateCloseEvent;
      return count;
    });

    expect(closeCount).toBe(1);
    await expect(page.locator('ix-toast')).toHaveCount(0);
  }
);
