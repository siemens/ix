/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Locator, Page } from '@playwright/test';
import { Mount, regressionTest, viewPorts } from '@utils/test';

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(`
    <ix-application>
      <ix-application-header name="My application"></ix-application-header>
      <ix-menu>
        <ix-menu-item>Home</ix-menu-item>
      </ix-menu>
      <ix-content>
        <button type="button">Page action</button>
      </ix-content>
    </ix-application>
  `);

  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await skipLink.focus();
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-application>Page content</ix-application>`);

  const application = page.locator('ix-application');
  await expect(application).toHaveAttribute('hydrated');
  await expect(application).toBeVisible();
});

regressionTest(
  'renders a semantic skip-link list for available destinations',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        Page content
        <div slot="bottom">Footer content</div>
      </ix-application>
    `);

    const list = page.getByRole('list');
    await expect(list).toHaveCount(1);
    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(
      list.getByRole('link', { name: 'Skip to main content' })
    ).toHaveAttribute('href', '#ix-application-main-content');
    await expect(
      list.getByRole('link', { name: 'Skip to footer' })
    ).toHaveAttribute('href', '#ix-application-footer');
    await expect(page.getByRole('contentinfo')).toBeVisible();
  }
);

regressionTest(
  'places Main before Footer in the application focus order',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <button slot="application-header">Header action</button>
        <button>Content action</button>
        <button slot="bottom">Footer action</button>
      </ix-application>
    `);

    await expect(page.locator('ix-application')).toHaveAttribute('hydrated');
    await expect(
      page.getByRole('link', { name: 'Skip to footer' })
    ).toHaveCount(1);
    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('link', { name: 'Skip to main content' })
    ).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('link', { name: 'Skip to footer' })
    ).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Header action' })
    ).toBeFocused();
  }
);

regressionTest(
  'adds and removes the Footer destination with bottom-slot content',
  async ({ mount, page }) => {
    await mount(`<ix-application>Page content</ix-application>`);

    const application = page.locator('ix-application');
    const footerLink = page.getByRole('link', { name: 'Skip to footer' });
    const footer = application.locator('footer');

    await expect(footerLink).toHaveCount(0);
    await expect(footer).toHaveAttribute('hidden', '');

    await application.evaluate((element) => {
      const footerContent = document.createElement('span');
      footerContent.slot = 'bottom';
      footerContent.textContent = 'Footer content';
      element.append(footerContent);
    });

    await expect(footerLink).toBeVisible();
    await expect(footer).not.toHaveAttribute('hidden', '');

    await application.evaluate((element) => {
      element.querySelector('[slot="bottom"]')?.remove();
    });

    await expect(footerLink).toHaveCount(0);
    await expect(footer).toHaveAttribute('hidden', '');
  }
);

regressionTest(
  'shows the skip link at logical top-start only while focused',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await mount(`
      <ix-application>
        Page content
        <div slot="bottom">Footer content</div>
      </ix-application>
    `);

    const mainLink = page.getByRole('link', { name: 'Skip to main content' });
    const footerLink = page.getByRole('link', { name: 'Skip to footer' });
    await expect(mainLink).not.toBeInViewport();
    await expect(footerLink).not.toBeInViewport();

    await mainLink.focus();

    await expect(mainLink).toBeInViewport();
    await expect(footerLink).not.toBeInViewport();
    await expect(mainLink).toHaveCSS('outline-width', '2px');
    const outlineInset = await mainLink.evaluate((element) => {
      const style = getComputedStyle(element);
      return (
        Number.parseFloat(style.outlineWidth) +
        Number.parseFloat(style.outlineOffset)
      );
    });
    const ltrBox = await mainLink.boundingBox();
    expect(ltrBox?.x).toBe(outlineInset);
    expect(ltrBox?.y).toBe(outlineInset);

    await page.keyboard.press('Tab');
    await expect(mainLink).not.toBeInViewport();
    await expect(footerLink).toBeInViewport();
    const footerBox = await footerLink.boundingBox();
    expect(footerBox?.x).toBe(ltrBox?.x);
    expect(footerBox?.y).toBe(ltrBox?.y);

    await page.locator('ix-application').evaluate((element) => {
      element.style.setProperty('--ix-safe-area-inset-top', '16px');
      element.style.setProperty('--ix-safe-area-inset-left', '16px');
      element.style.setProperty('--ix-safe-area-inset-right', '16px');
      element.setAttribute('dir', 'rtl');
    });
    await footerLink.focus();

    const rtlBox = await footerLink.boundingBox();
    expect(rtlBox?.y).toBe(16 + outlineInset);
    expect(800 - (rtlBox?.x ?? 0) - (rtlBox?.width ?? 0)).toBe(
      16 + outlineInset
    );
  }
);

regressionTest(
  'focuses the Footer without changing Main scroll position',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await mount(`
      <ix-application>
        <div style="height: 1200px">Page content</div>
        <button slot="bottom">Footer action</button>
      </ix-application>
    `);

    const application = page.locator('ix-application');
    const main = application.getByRole('main');
    const footer = application.getByRole('contentinfo');
    const footerLink = page.getByRole('link', { name: 'Skip to footer' });

    await main.evaluate((element) => (element.scrollTop = 300));
    await expect
      .poll(() => main.evaluate((element) => element.scrollTop))
      .toBe(300);

    await footerLink.focus();
    await footerLink.press('Enter');

    await expect(footer).toBeFocused();
    await expect(footer).toHaveCSS('outline-width', '2px');
    await expect(footer).toHaveCSS('outline-offset', '-2px');
    expect(await main.evaluate((element) => element.scrollTop)).toBe(300);

    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Footer action' })
    ).toBeFocused();
  }
);

regressionTest(
  'focuses and resets the internal main region by default',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await mount(`
      <ix-application>
        <div style="height: 1200px">Page content</div>
      </ix-application>
    `);

    const main = page.locator('ix-application main');
    await main.evaluate((element) => (element.style.scrollBehavior = 'smooth'));
    await main.evaluate((element) => (element.scrollTop = 300));
    await expect
      .poll(() => main.evaluate((element) => element.scrollTop))
      .toBe(300);

    const link = page.getByRole('link', { name: 'Skip to main content' });
    await link.focus();
    await link.press('Enter');

    await expect(main).toBeFocused();
    await expect(main).toHaveCSS('outline-width', '2px');
    await expect(main).toHaveCSS('outline-offset', '-2px');
    expect(await main.evaluate((element) => element.scrollTop)).toBe(0);
  }
);

regressionTest(
  'focuses and scrolls to a target configured by ID',
  async ({ mount, page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await mount(`
      <ix-application skip-link-main-target="page-title">
        <div style="height: 900px"></div>
        <h1 id="page-title" tabindex="-1">Page title</h1>
      </ix-application>
    `);

    const link = page.getByRole('link', { name: 'Skip to main content' });
    const target = page.getByRole('heading', { name: 'Page title' });
    const main = page.locator('ix-application main');

    await link.focus();
    await link.press('Enter');

    await expect(target).toBeFocused();
    await expect
      .poll(() => main.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
  }
);

regressionTest(
  'focuses a target configured as element',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <button>Target</button>
      </ix-application>
    `);

    const target = page.getByRole('button', { name: 'Target' });
    await page
      .locator('ix-application')
      .evaluate((element: HTMLIxApplicationElement) => {
        element.skipLinkMainTarget = element.querySelector('button')!;
      });

    const link = page.getByRole('link', { name: 'Skip to main content' });
    await link.focus();
    await link.press('Enter');

    await expect(target).toBeFocused();
  }
);

const unfocusableTargetCases = [
  {
    name: 'missing',
    markup: `
      <ix-application skip-link-main-target="target">
        Page content
      </ix-application>
    `,
  },
  {
    name: 'non-focusable',
    markup: `
      <ix-application skip-link-main-target="target">
        <div id="target">Target</div>
      </ix-application>
    `,
  },
];

for (const { name, markup } of unfocusableTargetCases) {
  regressionTest(
    `falls back to the main region for a ${name} target`,
    async ({ mount, page }) => {
      await mount(markup);

      const link = page.getByRole('link', { name: 'Skip to main content' });
      await link.focus();
      await link.press('Enter');

      await expect(page.locator('ix-application main')).toBeFocused();
    }
  );
}

regressionTest(
  'uses localized link text and target reference',
  async ({ mount, page }) => {
    await mount(`
      <ix-application
        i18n-skip-to-main="Zum Inhalt springen"
        i18n-skip-to-footer="Zur Fußzeile springen"
        skip-link-main-target="content"
      >
        <div id="content" tabindex="-1">Inhalt</div>
        <div slot="bottom">Fußzeile</div>
      </ix-application>
    `);

    await expect(
      page.getByRole('link', { name: 'Zum Inhalt springen' })
    ).toHaveAttribute('href', '#content');
    await expect(
      page.getByRole('link', { name: 'Zur Fußzeile springen' })
    ).toHaveAttribute('href', '#ix-application-footer');
  }
);

regressionTest(
  'can disable the built-in skip-link list',
  async ({ mount, page }) => {
    await mount(`
      <ix-application disable-skip-links>
        <button slot="application-header">Header action</button>
        <button>Content action</button>
        <button slot="bottom">Footer action</button>
      </ix-application>
    `);

    await expect(
      page.getByRole('link', { name: 'Skip to main content' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Skip to footer' })
    ).toHaveCount(0);

    await expect(page.locator('ix-application')).toHaveAttribute('hydrated');
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Header action' })
    ).toBeFocused();
  }
);

regressionTest(
  'does not update browser history or the URL fragment',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        Page content
        <div slot="bottom">Footer content</div>
      </ix-application>
    `);

    const initialUrl = page.url();
    const initialHistoryLength = await page.evaluate(() => history.length);
    const links = [
      page.getByRole('link', { name: 'Skip to main content' }),
      page.getByRole('link', { name: 'Skip to footer' }),
    ];

    for (const link of links) {
      await link.focus();
      await link.press('Enter');
      expect(page.url()).toBe(initialUrl);
      expect(await page.evaluate(() => history.length)).toBe(
        initialHistoryLength
      );
    }
  }
);

regressionTest(
  'uses forced breakpoint on initial render',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`<ix-application force-breakpoint="md"></ix-application>`);

    const application = page.locator('ix-application');
    await expect(application).toHaveClass(/breakpoint-md/);
  }
);

regressionTest(
  'keeps forced breakpoint when breakpoints prop changes',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`<ix-application force-breakpoint="md"></ix-application>`);

    const application = page.locator('ix-application');

    await application.evaluate((element: HTMLIxApplicationElement) => {
      element.breakpoints = ['sm'];
    });

    await expect(application).toHaveClass(/breakpoint-md/);
  }
);

regressionTest(
  'updates forced breakpoint when force-breakpoint changes at runtime',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`<ix-application force-breakpoint="md"></ix-application>`);

    const application = page.locator('ix-application');
    await expect(application).toHaveClass(/breakpoint-md/);

    await application.evaluate((element: HTMLIxApplicationElement) => {
      element.setAttribute('force-breakpoint', 'sm');
    });

    await expect(application).toHaveClass(/breakpoint-sm/);

    await application.evaluate((element: HTMLIxApplicationElement) => {
      element.breakpoints = ['md', 'lg'];
    });

    await expect(application).toHaveClass(/breakpoint-sm/);
  }
);

regressionTest(
  're-enables responsive detection when force breakpoint is removed',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`<ix-application force-breakpoint="md"></ix-application>`);

    const application = page.locator('ix-application');
    await expect(application).toHaveClass(/breakpoint-md/);

    await application.evaluate((element: HTMLIxApplicationElement) => {
      element.removeAttribute('force-breakpoint');
    });

    await expect(application).toHaveClass(/breakpoint-lg/);
  }
);

regressionTest.describe('banner slot', () => {
  const app = (style = '') => `
    <ix-application style="height: 20rem; ${style}">
      <ix-system-banner slot="banner" message="Banner" dismissible></ix-system-banner>
      <ix-application-header name="My application"></ix-application-header>
      <ix-content>Page content</ix-content>
    </ix-application>
  `;

  const mountApp = async (mount: Mount, page: Page, html: string) => {
    await mount(html);
    await expect(page.locator('ix-application')).toHaveAttribute('hydrated');
    await expect(page.locator('ix-system-banner').last()).toHaveAttribute(
      'hydrated'
    );
    await expect(page.locator('ix-application-header')).toHaveAttribute(
      'hydrated'
    );
  };

  regressionTest(
    'shows the banner above the header and restores the layout when closed',
    async ({ mount, page }) => {
      await mountApp(mount, page, app());
      const application = page.locator('ix-application');
      const banner = page.locator('ix-system-banner');
      const header = page.locator('ix-application-header');
      await expect(application).toHaveClass(/banner-visible/);

      const rect = (locator: Locator) =>
        locator.evaluate((el) => el.getBoundingClientRect().toJSON());
      const bannerRect = await rect(banner);
      expect(bannerRect.height).toBeGreaterThan(0);
      expect((await rect(header)).top).toBeGreaterThanOrEqual(
        bannerRect.bottom
      );

      await banner.getByRole('button', { name: 'Close banner' }).click();

      await expect(banner).toBeHidden();
      await expect(application).not.toHaveClass(/banner-visible/);
      const applicationTop = (await rect(application)).top;
      await expect
        .poll(async () => (await rect(header)).top)
        .toBe(applicationTop);
    }
  );

  regressionTest(
    'moves focus to the main content when the banner closes',
    async ({ mount, page }) => {
      await mountApp(mount, page, app());
      const banner = page.locator('ix-system-banner');

      await banner.getByRole('button', { name: 'Close banner' }).focus();
      await page.keyboard.press('Enter');

      await expect(banner).toBeHidden();
      await expect(page.locator('ix-application main')).toBeFocused();
    }
  );

  regressionTest(
    'moves focus to the main content when the banner closes with focus on its action',
    async ({ mount, page }) => {
      await mountApp(mount, page, app());
      const banner = page.locator('ix-system-banner');
      await banner.evaluate((el: HTMLIxSystemBannerElement) => {
        el.action = { id: 'details', label: 'Details' };
      });
      await banner.getByRole('button', { name: 'Details' }).focus();

      // Script click keeps focus on the action, like a mouse click in Safari.
      await banner
        .getByRole('button', { name: 'Close banner' })
        .evaluate((button: HTMLButtonElement) => button.click());

      await expect(banner).toBeHidden();
      await expect(page.locator('ix-application main')).toBeFocused();
    }
  );

  regressionTest(
    'moves focus to the main content when a wrapped banner closes',
    async ({ mount, page }) => {
      await mountApp(
        mount,
        page,
        `
        <ix-application style="height: 20rem">
          <div slot="banner">
            <ix-system-banner message="Banner" dismissible></ix-system-banner>
          </div>
          <ix-application-header name="My application"></ix-application-header>
          <ix-content>Page content</ix-content>
        </ix-application>
      `
      );
      const banner = page.locator('ix-system-banner');

      await banner.getByRole('button', { name: 'Close banner' }).focus();
      await page.keyboard.press('Enter');

      await expect(banner).toBeHidden();
      await expect(page.locator('ix-application main')).toBeFocused();
    }
  );

  regressionTest(
    'moves focus to the main content when a listener removes the banner',
    async ({ mount, page }) => {
      await mountApp(mount, page, app());
      const banner = page.locator('ix-system-banner');
      await banner.evaluate((el) =>
        el.addEventListener('closeAnimationCompleted', () => el.remove())
      );

      await banner.getByRole('button', { name: 'Close banner' }).focus();
      await page.keyboard.press('Enter');

      await expect(banner).toHaveCount(0);
      await expect(page.locator('ix-application main')).toBeFocused();
    }
  );

  regressionTest(
    'keeps the layout without banner when the banner is hidden',
    async ({ mount, page }) => {
      await mountApp(
        mount,
        page,
        `
        <ix-application style="height: 20rem">
          <ix-system-banner slot="banner" message="Banner" hidden></ix-system-banner>
          <ix-application-header name="My application"></ix-application-header>
          <ix-content>Page content</ix-content>
        </ix-application>
      `
      );

      await expect(page.locator('ix-system-banner')).toBeHidden();
      await expect(page.locator('ix-application')).not.toHaveClass(
        /banner-visible/
      );
    }
  );

  regressionTest(
    'moves the top safe area from the header to the banner and applies side insets',
    async ({ mount, page }) => {
      await mountApp(
        mount,
        page,
        app(
          '--ix-safe-area-inset-top: 20px; --ix-safe-area-inset-left: 12px; --ix-safe-area-inset-right: 16px'
        )
      );
      const application = page.locator('ix-application');
      const banner = page.locator('ix-system-banner');
      const header = page.locator('ix-application-header');
      await expect(application).toHaveClass(/banner-visible/);

      await expect(banner).toHaveCSS('padding-top', '20px');
      await expect(header).toHaveCSS('padding-top', '0px');
      await expect(banner).toHaveCSS('padding-left', '12px');
      await expect(banner).toHaveCSS('padding-right', '16px');

      await banner.getByRole('button', { name: 'Close banner' }).click();

      await expect(application).not.toHaveClass(/banner-visible/);
      await expect(header).toHaveCSS('padding-top', '20px');
    }
  );

  regressionTest(
    'restores the header safe area when a wrapped banner closes',
    async ({ mount, page }) => {
      await mountApp(
        mount,
        page,
        `
        <ix-application style="height: 20rem; --ix-safe-area-inset-top: 20px">
          <div slot="banner">
            <ix-system-banner message="Banner" dismissible></ix-system-banner>
          </div>
          <ix-application-header name="My application"></ix-application-header>
          <ix-content>Page content</ix-content>
        </ix-application>
      `
      );
      const application = page.locator('ix-application');
      const wrapper = page.locator('div[slot="banner"]');
      const banner = page.locator('ix-system-banner');
      const header = page.locator('ix-application-header');
      await expect(application).toHaveClass(/banner-visible/);

      // The banner pads itself, so the inset gets the banner color.
      await expect(banner).toHaveCSS('padding-top', '20px');
      await expect(wrapper).toHaveCSS('padding-top', '0px');
      await expect(header).toHaveCSS('padding-top', '0px');

      await banner.getByRole('button', { name: 'Close banner' }).click();

      await expect(application).not.toHaveClass(/banner-visible/);
      await expect(header).toHaveCSS('padding-top', '20px');
      const rect = (locator: Locator) =>
        locator.evaluate((el) => el.getBoundingClientRect().toJSON());
      const applicationTop = (await rect(application)).top;
      await expect
        .poll(async () => (await rect(header)).top)
        .toBe(applicationTop);
    }
  );

  regressionTest(
    'applies the top safe area only to the first visible banner of a stack',
    async ({ mount, page }) => {
      await mountApp(
        mount,
        page,
        `
        <ix-application style="height: 20rem; --ix-safe-area-inset-top: 20px">
          <ix-system-banner slot="banner" message="First" dismissible></ix-system-banner>
          <ix-system-banner slot="banner" message="Second"></ix-system-banner>
          <ix-system-banner slot="banner" message="Third"></ix-system-banner>
          <ix-application-header name="My application"></ix-application-header>
          <ix-content>Page content</ix-content>
        </ix-application>
      `
      );
      const [first, second, third] = [0, 1, 2].map((index) =>
        page.locator('ix-system-banner').nth(index)
      );

      await expect(first).toHaveCSS('padding-top', '20px');
      await expect(second).toHaveCSS('padding-top', '0px');
      await expect(third).toHaveCSS('padding-top', '0px');

      await first.getByRole('button', { name: 'Close banner' }).click();

      await expect(first).toBeHidden();
      await expect(second).toHaveCSS('padding-top', '20px');
      await expect(third).toHaveCSS('padding-top', '0px');
    }
  );

  regressionTest(
    'keeps the top safe area for a modal inside the header',
    async ({ mount, page }) => {
      await mountApp(
        mount,
        page,
        `
        <ix-application style="height: 20rem; --ix-safe-area-inset-top: 20px">
          <ix-system-banner slot="banner" message="Banner"></ix-system-banner>
          <ix-application-header name="My application">
            <ix-modal size="full-screen">
              <ix-modal-content>Modal content</ix-modal-content>
            </ix-modal>
          </ix-application-header>
          <ix-content>Page content</ix-content>
        </ix-application>
      `
      );
      await expect(page.locator('ix-application')).toHaveClass(
        /banner-visible/
      );
      await expect(page.locator('ix-application-header')).toHaveCSS(
        'padding-top',
        '0px'
      );

      await page
        .locator('ix-modal')
        .evaluate((modal: HTMLIxModalElement) => modal.showModal());

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      // 16px dialog padding + 20px inset
      await expect(dialog).toHaveCSS('padding-top', '36px');
    }
  );
});
