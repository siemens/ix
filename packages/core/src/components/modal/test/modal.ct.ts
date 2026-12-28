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
  await expect(page.locator('ix-modal')).toHaveAttribute('hydrated', '');
  const panel = modalPanel(page);
  await expect(panel).toBeVisible({ timeout: 5000 });
  await expect(panel).toHaveClass(/modal-open-settled/, { timeout: 5000 });
}

regressionTest(
  'uses host aria-label as dialog accessible name',
  async ({ mount, page }) => {
    await mount(`
      <ix-modal aria-label="Save changes">
        <ix-modal-header>Save</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Save changes' })
    ).toBeVisible();

    const modal = page.locator('ix-modal');
    await expect(modal).not.toHaveAttribute('aria-label');

    await modal.evaluate((element) => {
      element.setAttribute('aria-label', 'Updated label');
    });
    await expect(
      page.getByRole('dialog', { name: 'Updated label' })
    ).toBeVisible();

    await modal.evaluate((element) => {
      element.removeAttribute('aria-label');
    });
    await expect(
      page.getByRole('dialog', { name: 'Save', exact: true })
    ).toBeVisible();
  }
);

regressionTest(
  'uses host aria-labelledby as dialog accessible name',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="title-b">Delete item</h2>
      <ix-modal aria-labelledby="title-b">
        <ix-modal-header>Delete</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Delete item' })
    ).toBeVisible();
  }
);

regressionTest(
  'preserves the resolved referenced name after an unrelated render',
  async ({ mount, page }) => {
    await mount(`
      <span id="nested-title">Incorrect nested name</span>
      <h2 id="referenced-title" aria-labelledby="nested-title">
        Referenced title
      </h2>
      <ix-modal aria-label="Host label" aria-labelledby="referenced-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Referenced title' })
    ).toBeVisible();

    await page.locator('ix-modal').evaluate((modal) => {
      modal.setAttribute('size', '480');
    });

    await expect(modalPanel(page)).toHaveClass(/modal-size-480/);
    await expect(
      page.getByRole('dialog', { name: 'Referenced title' })
    ).toBeVisible();
  }
);

regressionTest(
  'preserves aria-labelledby precedence when aria-label changes',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="precedence-title">Referenced title</h2>
      <ix-modal aria-labelledby="precedence-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);
    await expect(
      page.getByRole('dialog', { name: 'Referenced title' })
    ).toBeVisible();

    await page.locator('ix-modal').evaluate((modal) => {
      modal.setAttribute('aria-label', 'Lower precedence label');
    });

    await expect(
      page.getByRole('dialog', { name: 'Referenced title' })
    ).toBeVisible();
    await expect(
      page.getByRole('dialog', { name: 'Lower precedence label' })
    ).toHaveCount(0);
  }
);

regressionTest(
  'uses modal header text as default dialog name',
  async ({ mount, page }) => {
    await mount(`
      <ix-modal>
        <ix-modal-header>Default title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Default title' })
    ).toBeVisible();
  }
);

regressionTest(
  'uses ModalConfig ariaLabelledby as dialog accessible name',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="config-title">Configured title</h2>
      <main></main>
    `);
    await setupModalEnvironment(page);

    await page.evaluate(() => {
      const modal = document.createElement('ix-modal');
      modal.innerHTML = `
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      `;
      globalThis.showModal({
        content: modal,
        ariaLabelledby: 'config-title',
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
  'resolves aria-labelledby in the modal host root before the document',
  async ({ mount, page }) => {
    await mount(`<h2 id="shadow-title">Document title</h2>`);

    await page.evaluate(() => {
      const host = document.createElement('div');
      const shadowRoot = host.attachShadow({ mode: 'open' });
      shadowRoot.innerHTML = `
        <h2 id="shadow-title">Shadow title</h2>
        <ix-modal aria-labelledby="shadow-title">
          <ix-modal-header>Fallback title</ix-modal-header>
          <ix-modal-content>Content</ix-modal-content>
        </ix-modal>
      `;
      document.body.append(host);
      (shadowRoot.querySelector('ix-modal') as HTMLIxModalElement).showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Shadow title' })
    ).toBeVisible();
  }
);

regressionTest(
  'includes image alternatives and excludes hidden label descendants',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="image-title">
        Delete
        <span aria-hidden="true" aria-label="hidden label">secret</span>
        <img alt="account" />
      </h2>
      <ix-modal aria-labelledby="image-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Delete account' })
    ).toBeVisible();
  }
);

regressionTest(
  'preserves whitespace between inline fragments in referenced labels',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="inline-title">
        Delete <span>account</span> / ac<span>count</span>
      </h2>
      <ix-modal aria-labelledby="inline-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Delete account / account' })
    ).toBeVisible();
  }
);

regressionTest(
  'excludes hidden referenced-label descendants and updates when they become visible',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="visibility-title">
        Delete
        <span id="html-hidden" hidden> obsolete </span>
        <span id="css-hidden" style="display: none"> secret </span>
        account
      </h2>
      <ix-modal aria-labelledby="visibility-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);
    await expect(
      page.getByRole('dialog', { name: 'Delete account' })
    ).toBeVisible();

    await page.locator('#html-hidden').evaluate((element) => {
      element.removeAttribute('hidden');
    });
    await expect(
      page.getByRole('dialog', { name: 'Delete obsolete account' })
    ).toBeVisible();

    await page.locator('#css-hidden').evaluate((element) => {
      (element as HTMLElement).style.display = 'inline';
    });
    await expect(
      page.getByRole('dialog', { name: 'Delete obsolete secret account' })
    ).toBeVisible();
  }
);

regressionTest(
  'includes a directly referenced hidden host label and ignores nested references',
  async ({ mount, page }) => {
    await mount(`
      <span id="nested-hidden-title">Incorrect nested name</span>
      <h2
        id="hidden-title"
        aria-hidden="true"
        aria-labelledby="nested-hidden-title"
      >
        Referenced <span aria-hidden="true">hidden</span> title
      </h2>
      <ix-modal aria-labelledby="hidden-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Referenced hidden title' })
    ).toBeVisible();
  }
);

regressionTest(
  'falls back to the modal header when a referenced label has no text',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="empty-title" aria-hidden="true"></h2>
      <ix-modal aria-labelledby="empty-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Fallback title' })
    ).toBeVisible();
  }
);

regressionTest(
  'preserves line breaks in the default modal header name',
  async ({ mount, page }) => {
    await mount(`
      <ix-modal>
        <ix-modal-header>Initial title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      const modal = document.querySelector('ix-modal') as HTMLIxModalElement;
      const header = modal.querySelector('ix-modal-header')!;
      header.innerText = 'Delete\nitem';
      modal.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Delete item' })
    ).toBeVisible();
  }
);

regressionTest(
  'uses header aria-labelledby and ignores nested references',
  async ({ mount, page }) => {
    await mount(`
      <span id="nested-title">Incorrect nested name</span>
      <h2 id="header-title" aria-labelledby="nested-title">
        Delete <span aria-labelledby="nested-title">account</span>
      </h2>
      <ix-modal>
        <ix-modal-header aria-labelledby="header-title">
          Fallback title
        </ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await expect(
      page.getByRole('dialog', { name: 'Delete account' })
    ).toBeVisible();
  }
);

regressionTest(
  'updates the dialog name when the header reference changes',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="external-header-title">Initial title</h2>
      <ix-modal>
        <ix-modal-header aria-labelledby="external-header-title">
          Fallback title
        </ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);
    await expect(
      page.getByRole('dialog', { name: 'Initial title' })
    ).toBeVisible();

    await page.locator('#external-header-title').evaluate((element) => {
      element.textContent = 'Updated title';
    });

    await expect(
      page.getByRole('dialog', { name: 'Updated title' })
    ).toBeVisible();
    await expect(
      page.getByRole('dialog', { name: 'Initial title' })
    ).toHaveCount(0);
  }
);

regressionTest(
  'updates the dialog name when a missing referenced label is added or renamed',
  async ({ mount, page }) => {
    await mount(`
      <ix-modal aria-labelledby="late-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);
    await expect(
      page.getByRole('dialog', { name: 'Fallback title' })
    ).toBeVisible();

    await page.locator('body').evaluate((body) => {
      const title = document.createElement('h2');
      title.id = 'late-title';
      title.textContent = 'Authoritative title';
      body.append(title);
    });
    await expect(
      page.getByRole('dialog', { name: 'Authoritative title' })
    ).toBeVisible();

    await page.locator('#late-title').evaluate((title) => {
      title.id = 'renamed-title';
    });
    await expect(
      page.getByRole('dialog', { name: 'Fallback title' })
    ).toBeVisible();
  }
);

regressionTest(
  'removes the dialog name when all naming sources are removed',
  async ({ mount, page }) => {
    await mount(`
      <ix-modal>
        <ix-modal-header></ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);

    await page.locator('ix-modal').evaluate((modal) => {
      modal.setAttribute('aria-label', 'Temporary name');
    });
    await expect(modalPanel(page)).toHaveAttribute(
      'aria-label',
      'Temporary name'
    );

    await page.locator('ix-modal').evaluate((modal) => {
      modal.removeAttribute('aria-label');
    });

    await expect(modalPanel(page)).not.toHaveAttribute('aria-label');
  }
);

regressionTest(
  'continues observing accessible names after the modal reconnects',
  async ({ mount, page }) => {
    await mount(`
      <ix-modal>
        <ix-modal-header>Initial title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await expect(page.locator('ix-modal')).toHaveAttribute('hydrated', '');
    await page.evaluate(() => {
      const modal = document.querySelector('ix-modal') as HTMLIxModalElement;
      modal.remove();
      document.body.append(modal);
      return modal.showModal();
    });
    await waitForModalDialogOpen(page);
    await expect(
      page.getByRole('dialog', { name: 'Initial title' })
    ).toBeVisible();

    await page.locator('ix-modal-header').evaluate((header) => {
      header.textContent = 'Updated after reconnect';
    });
    await expect(
      page.getByRole('dialog', { name: 'Updated after reconnect' })
    ).toBeVisible();
  }
);

regressionTest(
  'updates dialog name when referenced label text changes while open',
  async ({ mount, page }) => {
    await mount(`
      <h2 id="dynamic-title">Edit</h2>
      <ix-modal aria-labelledby="dynamic-title">
        <ix-modal-header>Fallback title</ix-modal-header>
        <ix-modal-content>Content</ix-modal-content>
      </ix-modal>
    `);

    await page.evaluate(() => {
      (document.querySelector('ix-modal') as HTMLIxModalElement)?.showModal();
    });
    await waitForModalDialogOpen(page);
    await expect(page.getByRole('dialog', { name: 'Edit' })).toBeVisible();

    await page.locator('#dynamic-title').evaluate((element) => {
      element.textContent = 'Save';
    });

    await expect(page.getByRole('dialog', { name: 'Save' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Edit' })).toHaveCount(0);
  }
);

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
