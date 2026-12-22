/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Page } from '@playwright/test';
import { regressionTest } from '@utils/test';
import {
  dismissModal as dismissModalFromIx,
  showModal as showModalFromIx,
  type ModalInstance,
} from './../../utils/modal';
import {
  iconAlarm,
  iconError,
  iconInfo,
  iconQuestion,
  iconSuccess,
  iconWarning,
  iconWarningOctagon,
  iconWarningRhomb,
} from '@siemens/ix-icons/icons';

declare global {
  var dismissModal: typeof dismissModalFromIx;
  var showModal: typeof showModalFromIx;
  var showMessage: any;
  var __counter: number;
  var __nbBgClick: boolean | undefined;
  var __loggedErrors: unknown[][];
}

async function setupModalEnvironment(page: Page) {
  await page.evaluate(() => {
    return new Promise<void>((resolve) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.innerHTML = `
        import * as ix from 'http://127.0.0.1:8080/www/build/index.esm.js';
        globalThis.showModal = ix.showModal;
        globalThis.dismissModal = ix.dismissModal;

        globalThis.showMessage = ix.showMessage;
      `;
      document.getElementById('mount')?.appendChild(script);
      resolve();
    });
  });

  await page.waitForFunction(
    () =>
      typeof globalThis.showModal === 'function' &&
      typeof globalThis.dismissModal === 'function' &&
      globalThis.showMessage != null,
    { timeout: 15_000 }
  );
}

// Native `<dialog>` inside the modal (single dialog per test in this file).
function modalPanel(page: Page) {
  return page.getByRole('dialog');
}

async function waitForModalDialogOpen(page: Page) {
  const panel = modalPanel(page);
  await expect(panel).toBeVisible({ timeout: 5000 });
  await expect(panel).toHaveClass(/modal-open-settled/, { timeout: 5000 });
}

async function createToggleExample(page: Page) {
  await page.evaluate(() => {
    function createModalExample() {
      const el = document.createElement('DIV');
      el.style.display = 'contents';
      el.innerHTML = `<ix-toggle id="toggle" aria-label="Toggle"></ix-toggle>`;
      return el;
    }

    setTimeout(() => {
      globalThis.showModal({
        content: createModalExample(),
        closeOnBackdropClick: true,
      });
    }, 2000);
  });
}

async function createSelectOverflowExample(page: Page) {
  await page.evaluate(() => {
    const modal = document.createElement('ix-modal');
    modal.setAttribute('size', '360');

    const content = document.createElement('ix-modal-content');
    content.innerHTML = '<div style="height: 192px;"></div>';

    const select = document.createElement('ix-select');
    select.setAttribute('id', 'overflow-select');
    select.style.width = '100%';

    for (let i = 1; i <= 20; i++) {
      const item = document.createElement('ix-select-item');
      item.setAttribute('value', `${i}`);
      item.setAttribute('label', `Item ${i}`);
      select.appendChild(item);
    }

    content.appendChild(select);

    modal.appendChild(content);

    globalThis.showModal({
      content: modal,
      closeOnBackdropClick: true,
      animation: false,
    });
  });
}

regressionTest('closes on Escape key down', async ({ mount, page }) => {
  await mount(``);
  await setupModalEnvironment(page);

  await page.evaluate(() => {
    const elm = document.createElement('ix-modal');
    elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
    globalThis.showModal({
      content: elm,
    });
  });
  const dialog = modalPanel(page);
  await waitForModalDialogOpen(page);
  await page.locator('ix-modal-content').click();
  await page.keyboard.down('Escape');

  await expect(dialog).not.toBeVisible();
});

regressionTest.describe('closeOnBackdropClick = true', () => {
  regressionTest(
    'should close modal on backdrop click',
    async ({ mount, page }) => {
      await mount(`
      <ix-button>Some background noise</ix-button>
    `);

      await setupModalEnvironment(page);
      await createToggleExample(page);

      const toggle = page.locator('#toggle');
      await expect(toggle).toBeVisible();
      await waitForModalDialogOpen(page);

      await page.mouse.click(20, 20);

      await expect(modalPanel(page)).not.toBeVisible();
    }
  );

  regressionTest(
    'should not close modal when mouse is held down inside modal and released outside modal',
    async ({ mount, page }) => {
      await mount(`<ix-button>Some background noise</ix-button>`);

      await setupModalEnvironment(page);
      await createToggleExample(page);

      const modalDialog = modalPanel(page);
      const toggle = page.locator('#toggle');
      await expect(toggle).toBeVisible();
      await waitForModalDialogOpen(page);

      // Get bounding box of the modal to find a point inside it
      const box = await modalDialog.boundingBox();
      if (!box) throw new Error('Modal bounding box not found');

      const insideX = box.x + box.width / 2;
      const insideY = box.y + box.height / 2;

      // Simulate mouse down inside modal
      await page.mouse.move(insideX, insideY);
      await page.mouse.down();

      // Simulate mouse up outside modal
      await page.mouse.move(20, 20);
      await page.mouse.up();

      // Modal should still be visible
      await expect(modalDialog).toBeVisible();
    }
  );

  regressionTest(
    'should not close modal when mouse is held down ouside modal and released inside modal',
    async ({ mount, page }) => {
      await mount(`<ix-button>Some background noise</ix-button>`);

      await setupModalEnvironment(page);
      await createToggleExample(page);

      const modalDialog = modalPanel(page);
      await waitForModalDialogOpen(page);

      // Get bounding box of the modal to find a point inside it
      const box = await modalDialog.boundingBox();
      if (!box) throw new Error('Modal bounding box not found');

      const insideX = box.x + box.width / 2;
      const insideY = box.y + box.height / 2;

      // Simulate mouse down outside modal
      await page.mouse.move(20, 20);
      await page.mouse.down();

      // Simulate mouse up inside modal
      await page.mouse.move(insideX, insideY);
      await page.mouse.up();

      // Modal should still be visible
      await expect(modalDialog).toBeVisible();
    }
  );

  regressionTest(
    'should stay open after interacting with input elements',
    async ({ mount, page }) => {
      await mount(`
      <ix-button>Some background noise</ix-button>
    `);

      await setupModalEnvironment(page);
      await createToggleExample(page);

      const toggle = page.locator('#toggle');
      await expect(toggle).toBeVisible();
      await waitForModalDialogOpen(page);

      await toggle.focus();
      await toggle.press('Space');

      await expect(modalPanel(page)).toBeVisible();
    }
  );

  regressionTest(
    'should stay open when selecting ix-select dropdown item outside modal bounds',
    async ({ mount, page }) => {
      await mount(`<ix-button>Some background noise</ix-button>`);

      await setupModalEnvironment(page);
      await createSelectOverflowExample(page);

      const modalDialog = modalPanel(page);
      await waitForModalDialogOpen(page);

      await page.locator('[data-select-dropdown]').click();

      const dropdownItem = page.locator(
        '#overflow-select ix-select-item[value="2"]'
      );
      await expect(dropdownItem).toBeVisible();

      const modalBox = await modalDialog.boundingBox();
      const itemBox = await dropdownItem.boundingBox();

      if (!modalBox || !itemBox) {
        throw new Error('Could not resolve bounds for modal or dropdown item');
      }

      expect(itemBox.y + itemBox.height / 2).toBeGreaterThan(
        modalBox.y + modalBox.height
      );

      await dropdownItem.click();

      await expect(modalDialog).toBeVisible();
    }
  );
});

regressionTest.describe('isNonBlocking', () => {
  regressionTest(
    'showModal config should set non-blocking mode',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      await expect(page.locator('ix-modal')).toHaveClass(/non-blocking/);
      await expect(modalPanel(page)).toHaveAttribute('aria-modal', 'false');
    }
  );

  regressionTest(
    'non-blocking modal should not close on backdrop click',
    async ({ mount, page }) => {
      await mount(`<ix-button>Background</ix-button>`);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          closeOnBackdropClick: true,
          animation: false,
        });
      });

      const dialog = modalPanel(page);
      await waitForModalDialogOpen(page);

      await page.mouse.click(20, 20);
      await expect(dialog).toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal should allow clicking content behind the dialog',
    async ({ mount, page }) => {
      await mount(`<ix-button id="bg">Behind</ix-button>`);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        document.getElementById('bg')?.addEventListener('click', () => {
          globalThis.__nbBgClick = true;
        });
      });

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      await page.locator('#bg').click();
      expect(await page.evaluate(() => globalThis.__nbBgClick)).toBe(true);
      await expect(modalPanel(page)).toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal should close when header close button is pressed',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      const dialog = modalPanel(page);
      await waitForModalDialogOpen(page);
      await page.locator('ix-icon-button').click();
      await expect(dialog).not.toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal should close when dismissModal is called',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      const dialog = modalPanel(page);
      await waitForModalDialogOpen(page);

      await page.evaluate(() => {
        const modal = document.querySelector('ix-modal');
        if (modal) {
          globalThis.dismissModal(modal);
        }
      });

      await expect(dialog).not.toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal should move initial focus inside the panel',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
      <ix-modal-footer>
        <ix-button autofocus>OK</ix-button>
      </ix-modal-footer>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      await expect(page.getByRole('button', { name: 'OK' })).toBeFocused({
        timeout: 5000,
      });
    }
  );

  regressionTest(
    'non-blocking modal should allow moving focus outside the dialog',
    async ({ mount, page }) => {
      await mount(`<ix-button id="behind">Behind</ix-button>`);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      await page.evaluate(() => {
        document.getElementById('behind')?.focus();
      });
      await expect(page.locator('#behind')).toBeFocused();
      await expect(modalPanel(page)).toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal should close on Escape when focus is inside',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      await page.locator('ix-modal ix-icon-button.modal-close').focus();
      await page.keyboard.press('Escape');
      await expect(modalPanel(page)).not.toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal should not close on Escape when beforeDismiss returns false',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.beforeDismiss = () => false;
        elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          isNonBlocking: true,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      await page.locator('ix-modal ix-icon-button.modal-close').focus();
      await page.keyboard.press('Escape');
      await expect(modalPanel(page)).toBeVisible();
    }
  );

  regressionTest(
    'non-blocking modal accessibility',
    async ({ mount, page, makeAxeBuilder }) => {
      await mount(`<main></main>`);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.isNonBlocking = true;
        elm.setAttribute('aria-labelledby', 'nb-axe-title');
        elm.innerHTML = `
      <ix-modal-header id="nb-axe-title">Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
        globalThis.showModal({
          content: elm,
          animation: false,
        });
      });

      await waitForModalDialogOpen(page);
      const accessibilityScanResults = await makeAxeBuilder().analyze();
      expect(accessibilityScanResults.violations).toEqual([]);
    }
  );
});

regressionTest('emits one event on close', async ({ mount, page }) => {
  await mount(``);

  await setupModalEnvironment(page);
  await page.evaluate(() => {
    const elm = document.createElement('ix-modal');
    elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;

    globalThis
      .showModal({
        content: elm,
        // Disable animation to get the direct animation end callback
        animation: false,
      })
      .then((instance: ModalInstance<unknown>) => {
        instance.onDismiss.on(() => {
          const counter = globalThis.__counter;
          if (counter) {
            globalThis.__counter = counter + 1;
          } else {
            globalThis.__counter = 1;
          }
        });
      });
  });
  const dialog = modalPanel(page);
  await waitForModalDialogOpen(page);
  const iconButton = page.locator('ix-icon-button');

  await iconButton.click();
  await expect(dialog).not.toBeVisible();

  expect(await page.evaluate(() => globalThis.__counter)).toBe(1);
});

regressionTest('button receives focus on load', async ({ mount, page }) => {
  await mount('');
  await setupModalEnvironment(page);

  await page.evaluate(() => {
    const elm = document.createElement('ix-modal');
    elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-footer>
        <ix-button autofocus>OK</ix-button>
      </ix-modal-footer>
    `;
    globalThis.showModal({
      content: elm,
    });
    const okButton = elm.querySelector('ix-button');
    okButton?.addEventListener('click', () => {
      globalThis.dismissModal(elm);
    });
  });

  const dialog = modalPanel(page);
  await waitForModalDialogOpen(page);
  await expect(page.getByRole('button', { name: 'OK' })).toBeFocused({
    timeout: 5000,
  });

  await page.keyboard.press('Enter');

  await expect(dialog).not.toBeVisible();
});

regressionTest(
  'ix-input autofocus receives focus on load',
  async ({ mount, page }) => {
    await mount('');
    await setupModalEnvironment(page);

    await page.evaluate(() => {
      const elm = document.createElement('ix-modal');
      elm.innerHTML = `
      <ix-modal-header>Title</ix-modal-header>
      <ix-modal-content>
        <ix-input autofocus label="Name"></ix-input>
      </ix-modal-content>
    `;
      globalThis.showModal({
        content: elm,
        animation: false,
      });
    });

    await waitForModalDialogOpen(page);
    await expect(page.locator('ix-input').locator('input')).toBeFocused({
      timeout: 5000,
    });
  }
);

regressionTest(
  'ix-modal-header autofocus receives focus on load',
  async ({ mount, page }) => {
    await mount('');
    await setupModalEnvironment(page);

    await page.evaluate(() => {
      const elm = document.createElement('ix-modal');
      elm.innerHTML = `
      <ix-modal-header autofocus>Title</ix-modal-header>
      <ix-modal-content>Content</ix-modal-content>
    `;
      globalThis.showModal({
        content: elm,
        animation: false,
      });
    });

    await waitForModalDialogOpen(page);
    await expect(page.getByRole('button', { name: 'Close modal' })).toBeFocused(
      { timeout: 5000 }
    );
  }
);

regressionTest.describe('message utils', () => {
  [
    ['information', iconInfo],
    ['warning', iconWarning],
    ['error', iconError],
    ['success', iconSuccess],
    ['question', iconQuestion],
    ['caution', iconWarningRhomb],
    ['critical', iconWarningOctagon],
    ['danger', iconAlarm],
  ].forEach(([name, svgData]) => {
    regressionTest(`${name} message`, async ({ mount, page }) => {
      await mount(``);
      await page.evaluate(
        async ([svg]) => {
          const icon = document.createElement('ix-icon');
          icon.setAttribute('name', svg);
          icon.style.position = 'absolute';
          icon.style.top = '0px';
          icon.style.left = '0px';
          icon.setAttribute('data-testid', 'test-icon');
          document.body.appendChild(icon);
          await icon.componentOnReady();
        },
        [svgData]
      );

      await setupModalEnvironment(page);
      await page.evaluate(
        ([functionName]) => {
          globalThis.showMessage[functionName]('title', 'message', 'okay');
        },
        [name]
      );

      const dialog = page.locator('ix-modal-header');
      await expect(dialog).toBeVisible();

      const icon = dialog.locator('ix-icon').first();
      await expect(icon).toBeVisible();

      await expect(page.getByTestId('test-icon')).toBeVisible();

      const expectedIconText = await page
        .getByTestId('test-icon')
        .locator('.svg-container')
        .innerHTML();

      const messageIconText = await icon.locator('.svg-container').innerHTML();
      expect(messageIconText).toEqual(expectedIconText);
    });
  });
});

regressionTest(
  'centered modal should remain centered after reopening',
  async ({ mount, page }) => {
    await mount(``);
    await setupModalEnvironment(page);

    const positionTolerance = 5;
    const dialog = modalPanel(page);

    const openCenteredModal = () =>
      page.evaluate(() => {
        const elm = document.createElement('ix-modal');
        elm.innerHTML = `<div>hi</div>`;
        globalThis.showModal({
          content: elm,
          centered: true,
        });
      });

    const dismissCurrentModal = () =>
      page.evaluate(() => {
        const modal = document.querySelector('ix-modal');
        if (modal) {
          globalThis.dismissModal(modal);
        }
      });

    const getModalCenterX = async () => {
      const box = await dialog.boundingBox();
      if (!box) {
        throw new Error('Modal dialog bounding box not found');
      }
      return box.x + box.width / 2;
    };

    await openCenteredModal();
    await expect(dialog).toBeVisible();
    const initialCenterX = await getModalCenterX();

    await dismissCurrentModal();
    await expect(dialog).not.toBeVisible();

    await openCenteredModal();
    await expect(dialog).toBeVisible();
    const reopenCenterX = await getModalCenterX();

    expect(Math.abs(reopenCenterX - initialCenterX)).toBeLessThanOrEqual(
      positionTolerance
    );
  }
);

regressionTest(
  'logs the original error when showing the dialog fails',
  async ({ mount, page }) => {
    await mount(``);
    await setupModalEnvironment(page);

    await page.evaluate(async () => {
      globalThis.__loggedErrors = [];

      const originalConsoleError = console.error;
      console.error = (...args: unknown[]) => {
        globalThis.__loggedErrors.push(
          args.map((arg) =>
            arg instanceof Error
              ? { name: arg.name, message: arg.message }
              : arg
          )
        );
        originalConsoleError.apply(console, args);
      };

      const originalShowModal = HTMLDialogElement.prototype.showModal;
      HTMLDialogElement.prototype.showModal = () => {
        throw new Error('underlying dialog failure');
      };

      const modal = document.createElement('ix-modal');
      modal.innerHTML = '<div>content</div>';
      document.body.appendChild(modal);

      try {
        await modal.componentOnReady();
        await modal.showModal();
      } finally {
        HTMLDialogElement.prototype.showModal = originalShowModal;
        console.error = originalConsoleError;
      }
    });

    const logged = await page.evaluate(() => globalThis.__loggedErrors);
    const loggedText = JSON.stringify(logged.flat());

    expect(loggedText).toContain('underlying dialog failure');
    expect(loggedText).not.toContain('HTMLDialogElement not existing');
  }
);

regressionTest.describe('config allowlist', () => {
  regressionTest(
    'showModal ignores non-modal properties from config',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        const config = {
          content: 'Plain text content',
          ariaDescribedby: 'modal-description',
          animation: false,
          backdrop: false,
          innerHTML: '<img id="injected" src="x">',
        };
        (globalThis as any).__modalConfig = config;
        globalThis.showModal(config as any);
      });

      const modal = page.locator('ix-modal');
      await expect(modalPanel(page)).toBeVisible();
      await expect(modal).toHaveText('Plain text content');
      await expect(page.locator('#injected')).toHaveCount(0);
      await expect(modalPanel(page)).toHaveAttribute(
        'aria-describedby',
        'modal-description'
      );

      const state = await modal.evaluate((element: HTMLIxModalElement) => ({
        disableAnimation: element.disableAnimation,
        hideBackdrop: element.hideBackdrop,
        configKeys: Object.keys((globalThis as any).__modalConfig),
      }));

      expect(state).toEqual({
        disableAnimation: true,
        hideBackdrop: true,
        configKeys: [
          'content',
          'ariaDescribedby',
          'animation',
          'backdrop',
          'innerHTML',
        ],
      });
    }
  );

  regressionTest(
    'showMessage ignores non-header properties from config',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);

      await page.evaluate(() => {
        globalThis.showMessage({
          messageTitle: 'Message title',
          message: 'Message body',
          actions: [{ id: 'okay', type: 'okay', text: 'Okay' }],
          innerHTML: '<img id="injected" src="x">',
          outerHTML: '<img id="injected-outer" src="x">',
        });
      });

      await expect(modalPanel(page)).toBeVisible();
      await expect(page.locator('ix-modal-header')).toContainText(
        'Message title'
      );
      await expect(page.locator('ix-modal-content')).toHaveText('Message body');
      await expect(page.locator('#injected')).toHaveCount(0);
      await expect(page.locator('#injected-outer')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Okay' })).toBeVisible();
    }
  );
});

regressionTest(
  'removes core-attached modals with the core delegate when a framework delegate is registered',
  async ({ mount, page }) => {
    await mount(``);
    await setupModalEnvironment(page);

    await page.evaluate(() => {
      const script = document.createElement('script');
      script.type = 'module';
      script.innerHTML = `
        import * as ix from 'http://127.0.0.1:8080/www/build/index.esm.js';
        globalThis.__ixDelegate = ix;
      `;
      document.getElementById('mount')?.appendChild(script);
    });
    await page.waitForFunction(() => (globalThis as any).__ixDelegate != null);

    await page.evaluate(async () => {
      const ix = (globalThis as any).__ixDelegate;
      (globalThis as any).__frameworkRemoveCalls = 0;
      ix.registerFrameworkDelegate({
        attachView: async (view: HTMLElement) => {
          document.body.appendChild(view);
          return view;
        },
        removeView: async () => {
          (globalThis as any).__frameworkRemoveCalls++;
        },
      });

      try {
        const instance = await globalThis.showModal({
          content: 'Core attached modal',
        });
        (globalThis as any).__closed = new Promise<void>((resolve) =>
          instance.onClose.on(() => setTimeout(resolve))
        );
        instance.htmlElement.closeModal('done');
        await (globalThis as any).__closed;
      } finally {
        ix.registerFrameworkDelegate(ix.getCoreDelegate());
      }
    });

    await expect(page.locator('ix-modal')).toHaveCount(0);
    expect(
      await page.evaluate(() => (globalThis as any).__frameworkRemoveCalls)
    ).toBe(0);
  }
);

regressionTest.describe('accessible name', () => {
  async function open(page: Page, root = 'document') {
    await page.evaluate((rootName) => {
      const scope =
        rootName === 'document'
          ? document
          : document.querySelector('#host')!.shadowRoot!;
      return (
        scope.querySelector('ix-modal') as HTMLIxModalElement
      ).showModal();
    }, root);
    await waitForModalDialogOpen(page);
  }

  async function close(page: Page) {
    // The native `close` event fires after closeModal resolves and would
    // dismiss a modal that was reopened in the meantime
    await page.evaluate(() => {
      const modal = document.querySelector('ix-modal') as HTMLIxModalElement;
      const nativeClose = new Promise((resolve) =>
        modal
          .shadowRoot!.querySelector('dialog')!
          .addEventListener('close', resolve, { once: true })
      );
      return Promise.all([modal.closeModal('done'), nativeClose]);
    });
    await expect(modalPanel(page)).toBeHidden();
  }

  regressionTest('uses host aria-label', async ({ mount, page }) => {
    await mount(
      `<ix-modal aria-label="Save changes"><ix-modal-content>Body</ix-modal-content></ix-modal>`
    );
    await open(page);

    await expect(
      page.getByRole('dialog', { name: 'Save changes' })
    ).toBeVisible();
  });

  regressionTest(
    'resolves host aria-labelledby from the document',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">Delete item</h2>
        <ix-modal aria-labelledby="t"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Delete item' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'joins multiple aria-labelledby references and skips unknown ids',
    async ({ mount, page }) => {
      await mount(`<span id="a">Delete</span><span id="b"> item </span>
        <ix-modal aria-labelledby="a missing b"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Delete item' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'aria-labelledby takes precedence over aria-label',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">From reference</h2>
        <ix-modal aria-label="From label" aria-labelledby="t"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'From reference' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'falls back to aria-label when aria-labelledby does not resolve',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal aria-label="Fallback" aria-labelledby="missing"><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Fallback' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'defaults to the ix-modal-header title',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><ix-modal-header>Header title</ix-modal-header><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Header title' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'aria-label wins over the ix-modal-header title',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal aria-label="Custom"><ix-modal-header>Header title</ix-modal-header></ix-modal>`
      );
      await open(page);

      await expect(page.getByRole('dialog', { name: 'Custom' })).toBeVisible();
    }
  );

  regressionTest(
    'follows header title changes while open',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><ix-modal-header>Before</ix-modal-header></ix-modal>`
      );
      await open(page);
      await page.evaluate(() => {
        document.querySelector('ix-modal-header')!.textContent = 'After';
      });

      await expect(page.getByRole('dialog', { name: 'After' })).toBeVisible();
    }
  );

  regressionTest(
    'follows referenced element text changes while open',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">Before</h2>
        <ix-modal aria-labelledby="t"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);
      await page.evaluate(() => {
        document.querySelector('#t')!.textContent = 'After';
      });

      await expect(page.getByRole('dialog', { name: 'After' })).toBeVisible();
    }
  );

  regressionTest(
    'uses aria-label and img alt of referenced elements',
    async ({ mount, page }) => {
      await mount(`<h2 id="a" aria-label="Delete item"></h2>
        <h2 id="b"><img alt="Logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" /> App</h2>
        <ix-modal aria-labelledby="a b"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Delete item Logo App' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'keeps inline word boundaries and skips hidden descendants',
    async ({ mount, page }) => {
      await mount(`<h2 id="a">Up<strong>date</strong></h2>
        <h2 id="b">Delete<span aria-hidden="true"> obsolete</span></h2>
        <h2 id="c" hidden>Hidden label</h2>
        <ix-modal aria-labelledby="a b c"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Update Delete Hidden label' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'follows visibility changes of label descendants while open',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">Delete<span id="s" hidden> item</span></h2>
        <ix-modal aria-labelledby="t"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);
      await expect(page.getByRole('dialog', { name: 'Delete' })).toBeVisible();

      await page.evaluate(() => {
        document.querySelector('#s')!.removeAttribute('hidden');
      });
      await expect(
        page.getByRole('dialog', { name: 'Delete item' })
      ).toBeVisible();

      await page.evaluate(() => {
        document.querySelector('#s')!.setAttribute('style', 'display: none');
      });
      await expect(
        page.getByRole('dialog', { name: 'Delete', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'follows host aria-label and aria-labelledby changes while open',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">Title</h2>
        <ix-modal aria-label="First"><ix-modal-content>Body</ix-modal-content></ix-modal>`);
      await open(page);
      await expect(
        page.getByRole('dialog', { name: 'First', exact: true })
      ).toBeVisible();

      await page.evaluate(() => {
        document
          .querySelector('ix-modal')!
          .setAttribute('aria-label', 'Second');
      });
      await expect(
        page.getByRole('dialog', { name: 'Second', exact: true })
      ).toBeVisible();

      await page.evaluate(() => {
        document
          .querySelector('ix-modal')!
          .setAttribute('aria-labelledby', 't');
      });
      await expect(
        page.getByRole('dialog', { name: 'Title', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'falls back to the header when the host aria-label is removed',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal aria-label="Label"><ix-modal-header>Header</ix-modal-header><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);
      await expect(
        page.getByRole('dialog', { name: 'Label', exact: true })
      ).toBeVisible();

      await page.evaluate(() => {
        document.querySelector('ix-modal')!.removeAttribute('aria-label');
      });
      await expect(
        page.getByRole('dialog', { name: 'Header', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'follows a header inserted into a wrapper while open',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><div id="wrapper"></div><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);

      await page.evaluate(() => {
        const header = document.createElement('ix-modal-header');
        header.textContent = 'Late header';
        document.querySelector('#wrapper')!.appendChild(header);
      });
      await expect(
        page.getByRole('dialog', { name: 'Late header', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'falls back to the header when the host aria-label is set to an empty string',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal aria-label="Label"><ix-modal-header>Header</ix-modal-header><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);
      await expect(
        page.getByRole('dialog', { name: 'Label', exact: true })
      ).toBeVisible();

      await page.evaluate(() => {
        document.querySelector('ix-modal')!.setAttribute('aria-label', '');
      });
      await expect(
        page.getByRole('dialog', { name: 'Header', exact: true })
      ).toBeVisible();
    }
  );

  regressionTest(
    'has the current name on the dialog when native show is called',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><ix-modal-header>Old</ix-modal-header><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);
      await close(page);

      const nameAtShow = await page.evaluate(async () => {
        const modal = document.querySelector('ix-modal') as HTMLIxModalElement;
        modal.querySelector('ix-modal-header')!.textContent = 'New';
        const dialog = modal.shadowRoot!.querySelector('dialog')!;
        let name: string | null = null;
        const original = dialog.showModal.bind(dialog);
        dialog.showModal = () => {
          name = dialog.getAttribute('aria-label');
          original();
        };
        await modal.showModal();
        return name;
      });

      expect(nameAtShow).toBe('New');
    }
  );

  regressionTest(
    'keeps following header changes after an open modal is moved',
    async ({ mount, page }) => {
      await mount(
        `<div id="a"></div><div id="b"></div>
         <div id="a2"><ix-modal is-non-blocking><ix-modal-header>Before</ix-modal-header><ix-modal-content>Body</ix-modal-content></ix-modal></div>`
      );
      await open(page);
      await page.evaluate(() => {
        document
          .querySelector('#b')!
          .appendChild(document.querySelector('ix-modal')!);
      });
      await page.evaluate(() => {
        document.querySelector('ix-modal-header')!.textContent = 'After';
      });

      await expect(page.getByRole('dialog', { name: 'After' })).toBeVisible();
    }
  );

  regressionTest(
    'resolves ariaLabelledby passed to showModal',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">Configured title</h2>`);
      await setupModalEnvironment(page);
      await page.evaluate(() => {
        globalThis.showModal({
          content: 'Body',
          ariaLabelledby: 't',
          animation: false,
        });
      });
      await waitForModalDialogOpen(page);

      await expect(
        page.getByRole('dialog', { name: 'Configured title' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'resolves aria-labelledby inside a shadow root',
    async ({ mount, page }) => {
      await mount(`<div id="host"></div>`);
      await page.evaluate(() => {
        const root = document
          .querySelector('#host')!
          .attachShadow({ mode: 'open' });
        root.innerHTML = `<h2 id="t">Shadow title</h2><ix-modal aria-labelledby="t"><ix-modal-content>Body</ix-modal-content></ix-modal>`;
      });
      await open(page, 'shadow');

      await expect(
        page.getByRole('dialog', { name: 'Shadow title' })
      ).toBeVisible();
    }
  );

  regressionTest('has no name without any source', async ({ mount, page }) => {
    await mount(
      `<ix-modal><ix-modal-content>Body</ix-modal-content></ix-modal>`
    );
    await open(page);

    await expect(modalPanel(page)).not.toHaveAttribute('aria-label');
  });

  regressionTest(
    'ignores whitespace-only sources and falls through',
    async ({ mount, page }) => {
      await mount(`<h2 id="t">   </h2>
        <ix-modal aria-label="   " aria-labelledby="t"><ix-modal-header>
          Header   title
        </ix-modal-header></ix-modal>`);
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Header title' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'uses text of nested elements in the header',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><ix-modal-header><span>Nested</span> <b>title</b></ix-modal-header></ix-modal>`
      );
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Nested title' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'aria-labelledby may reference the ix-modal-header itself',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal aria-labelledby="h"><ix-modal-header id="h">Self reference</ix-modal-header></ix-modal>`
      );
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Self reference' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'picks up a header added after the modal was opened',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);
      await page.evaluate(() => {
        const header = document.createElement('ix-modal-header');
        header.textContent = 'Late header';
        document.querySelector('ix-modal')!.prepend(header);
      });

      await expect(
        page.getByRole('dialog', { name: 'Late header' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'reflects changes made while closed on the next open',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal disable-animation><ix-modal-header>First</ix-modal-header></ix-modal>`
      );
      await open(page);
      await close(page);

      await page.evaluate(() => {
        document.querySelector('ix-modal-header')!.textContent = 'Second';
      });
      await open(page);

      await expect(page.getByRole('dialog', { name: 'Second' })).toBeVisible();
    }
  );

  regressionTest(
    'does not react to header changes after the modal was closed',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal><ix-modal-header>Open title</ix-modal-header></ix-modal>`
      );
      await open(page);
      await close(page);
      await page.evaluate(() => {
        document.querySelector('ix-modal-header')!.textContent = 'Closed edit';
      });

      const label = await page.evaluate(() =>
        document
          .querySelector('ix-modal')!
          .shadowRoot!.querySelector('dialog')!
          .getAttribute('aria-label')
      );
      expect(label).toBe('Open title');
    }
  );

  regressionTest(
    'does not throw when the modal is removed while open',
    async ({ mount, page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await mount(
        `<ix-modal><ix-modal-header>Title</ix-modal-header></ix-modal>`
      );
      await open(page);
      await page.evaluate(() => document.querySelector('ix-modal')!.remove());
      await page.evaluate(
        () => new Promise<void>((resolve) => queueMicrotask(resolve))
      );

      expect(errors).toEqual([]);
    }
  );

  regressionTest(
    'non-blocking modal is named by aria-label',
    async ({ mount, page }) => {
      await mount(
        `<ix-modal is-non-blocking aria-label="Non blocking"><ix-modal-content>Body</ix-modal-content></ix-modal>`
      );
      await open(page);

      await expect(
        page.getByRole('dialog', { name: 'Non blocking' })
      ).toBeVisible();
    }
  );

  regressionTest(
    'showMessage dialog is named by its title',
    async ({ mount, page }) => {
      await mount(``);
      await setupModalEnvironment(page);
      await page.evaluate(() => {
        globalThis.showMessage.information('Message title', 'Message body');
      });
      await waitForModalDialogOpen(page);

      await expect(
        page.getByRole('dialog', { name: 'Message title' })
      ).toBeVisible();
    }
  );

  const namingStrategies = {
    'aria-labelledby': `<h2 id="t">Delete item</h2>
        <ix-modal aria-labelledby="t"><ix-modal-content>Body</ix-modal-content></ix-modal>`,
    'aria-label': `<ix-modal aria-label="Delete item"><ix-modal-content>Body</ix-modal-content></ix-modal>`,
    'header fallback': `<ix-modal><ix-modal-header>Delete item</ix-modal-header><ix-modal-content>Body</ix-modal-content></ix-modal>`,
  };

  for (const [strategy, markup] of Object.entries(namingStrategies)) {
    regressionTest(
      `has no axe violations with ${strategy}`,
      async ({ mount, page, makeAxeBuilder }) => {
        await mount(markup);
        await open(page);
        await expect(
          page.getByRole('dialog', { name: 'Delete item' })
        ).toBeVisible();

        const results = await makeAxeBuilder().analyze();
        expect(results.violations).toEqual([]);
      }
    );
  }
});
