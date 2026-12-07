/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { ElementHandle, expect, Locator, Page } from '@playwright/test';
import { iconGlobe, iconRocket } from '@siemens/ix-icons/icons';
import {
  expectCollectedAfterRemoval,
  regressionTest,
  viewPorts,
} from '@utils/test';

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(`
    <ix-application>
      <ix-menu show-settings>
        <ix-menu-item>Home</ix-menu-item>
        <ix-menu-settings></ix-menu-settings>
      </ix-menu>
    </ix-application>
  `);

  await expect(
    page.getByRole('button', { name: 'Close Settings' })
  ).toBeVisible();
  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');
  await expect(element).toHaveAttribute('hydrated');
  await expect(element).toHaveClass(/breakpoint-lg/);
});

regressionTest(
  'accessibility after expanding and collapsing the menu',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-item>Home</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);
    const menu = page.locator('ix-menu');
    await expect(menu).toHaveAttribute('hydrated');
    const toggleHost = menu.locator('ix-menu-expand-icon ix-icon-button');
    const toggle = toggleHost.getByRole('button');

    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect((await makeAxeBuilder().analyze()).violations).toEqual([]);

    for (const expanded of [true, false, true, false]) {
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
      expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
      await expect(toggleHost).not.toHaveAttribute('aria-expanded');
      await expect(toggleHost).not.toHaveAttribute('aria-label');
    }
  }
);

regressionTest(
  'should open settings when showSettings is initially true',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu show-settings>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const settings = page.locator('ix-menu-settings');
    await expect(menu).toHaveAttribute('hydrated');
    await expect(settings).toHaveJSProperty('show', true);
    await expect(
      settings.getByRole('button', { name: 'Close Settings' })
    ).toBeVisible();
  }
);

regressionTest(
  'should react to showSettings changes after closing the overlay',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const settings = page.locator('ix-menu-settings');
    const closeButton = settings.getByRole('button', {
      name: 'Close Settings',
    });
    await expect(menu).toHaveAttribute('hydrated');

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showSettings = true;
    });
    await expect(settings).toHaveJSProperty('show', true);
    await expect(closeButton).toBeVisible();

    await closeButton.click();
    await expect(menu).toHaveJSProperty('showSettings', false);
    await expect(settings).toHaveJSProperty('show', false);

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showSettings = true;
    });
    await expect(closeButton).toBeVisible();
    await expect(menu.getByRole('dialog', { name: 'Settings' })).toHaveCSS(
      'opacity',
      '1'
    );

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showSettings = false;
    });
    await expect(settings).toHaveJSProperty('show', false);
    await expect(closeButton).not.toBeVisible();
  }
);

regressionTest(
  'should replace the about overlay when showSettings becomes true',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-about></ix-menu-about>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const settings = page.locator('ix-menu-settings');
    await expect(menu).toHaveAttribute('hydrated');
    await menu.evaluate((element: HTMLIxMenuElement) =>
      element.toggleAbout(true)
    );
    await expect(about).toBeVisible();

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showSettings = true;
    });
    await expect(menu).toHaveJSProperty('showAbout', false);
    await expect(about).toHaveJSProperty('show', false);
    await expect(settings).toHaveJSProperty('show', true);
    await expect(about).not.toBeVisible();
    await expect(settings).toBeVisible();
  }
);

regressionTest(
  'should keep settings open when showSettings changes during close',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu show-settings>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const closeButton = page.getByRole('button', { name: 'Close Settings' });
    await expect(menu).toHaveAttribute('hydrated');
    await closeButton.click();
    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showSettings = false;
      element.showSettings = true;
    });

    await expect(menu.getByRole('dialog', { name: 'Settings' })).toHaveCSS(
      'opacity',
      '1'
    );
    await expect(closeButton).toBeVisible();
    await expect(menu).toHaveJSProperty('showSettings', true);
  }
);

regressionTest(
  'should open settings when showSettings becomes true while about is closing',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-about></ix-menu-about>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const settings = page.locator('ix-menu-settings');
    const closeAboutButton = page.getByRole('button', {
      name: 'Close About',
    });
    const closeSettingsButton = settings.getByRole('button', {
      name: 'Close Settings',
    });

    await expect(menu).toHaveAttribute('hydrated');
    await menu.evaluate((element: HTMLIxMenuElement) =>
      element.toggleAbout(true)
    );
    await expect(about).toBeVisible();

    await closeAboutButton.click();
    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showSettings = true;
    });

    await expect(menu.getByRole('dialog', { name: 'Settings' })).toHaveCSS(
      'opacity',
      '1'
    );
    await expect(closeSettingsButton).toBeVisible();
    await expect(menu).toHaveJSProperty('showSettings', true);
    await expect(settings).toHaveJSProperty('show', true);
    await expect(menu).toHaveJSProperty('showAbout', false);
    await expect(about).toHaveJSProperty('show', false);
  }
);

regressionTest(
  'should complete pending overlay close when disconnected and not reopen overlay on reattach',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu show-settings>
          <ix-menu-settings></ix-menu-settings>
        </ix-menu>
      </ix-application>
    `);

    const application = page.locator('ix-application');
    const menu = page.locator('ix-menu');
    const settings = page.locator('ix-menu-settings');
    const closeButton = page.getByRole('button', { name: 'Close Settings' });

    await expect(menu).toHaveAttribute('hydrated');
    await expect(closeButton).toBeVisible();
    await expect(menu).toHaveJSProperty('showSettings', true);
    await expect(settings).toHaveJSProperty('show', true);

    const menuHandle = await menu.evaluateHandle(
      async (element: HTMLIxMenuElement) => {
        await element.toggleSettings(false);
        element.remove();
        return element;
      }
    );

    await application.evaluate((app, el) => app.append(el), menuHandle);

    await expect(menu).toHaveJSProperty('showSettings', false);
    await expect(settings).toHaveJSProperty('show', false);
    await expect(closeButton).not.toBeVisible();
  }
);

regressionTest(
  'should open about when showAbout is initially true',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu show-about>
      <ix-menu-about></ix-menu-about>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    await expect(menu).toHaveAttribute('hydrated');
    await expect(about).toHaveJSProperty('show', true);
    await expect(
      about.getByRole('button', { name: 'Close About' })
    ).toBeVisible();
  }
);

regressionTest(
  'should react to showAbout changes after closing the overlay',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-about></ix-menu-about>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const closeButton = about.getByRole('button', {
      name: 'Close About',
    });
    await expect(menu).toHaveAttribute('hydrated');

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showAbout = true;
    });
    await expect(about).toHaveJSProperty('show', true);
    await expect(closeButton).toBeVisible();

    await closeButton.click();
    await expect(menu).toHaveJSProperty('showAbout', false);
    await expect(about).toHaveJSProperty('show', false);

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showAbout = true;
    });
    await expect(closeButton).toBeVisible();
    await expect(
      menu.getByRole('dialog', { name: 'About & legal information' })
    ).toHaveCSS('opacity', '1');

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showAbout = false;
    });
    await expect(about).toHaveJSProperty('show', false);
    await expect(closeButton).not.toBeVisible();
  }
);

regressionTest(
  'should replace the settings overlay when showAbout becomes true',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-about></ix-menu-about>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const settings = page.locator('ix-menu-settings');
    await expect(menu).toHaveAttribute('hydrated');
    await menu.evaluate((element: HTMLIxMenuElement) =>
      element.toggleSettings(true)
    );
    await expect(settings).toBeVisible();

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showAbout = true;
    });
    await expect(menu).toHaveJSProperty('showSettings', false);
    await expect(settings).toHaveJSProperty('show', false);
    await expect(about).toHaveJSProperty('show', true);
    await expect(settings).not.toBeVisible();
    await expect(about).toBeVisible();
  }
);

regressionTest(
  'should keep about open when showAbout changes during close',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu show-about>
      <ix-menu-about></ix-menu-about>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const closeButton = about.getByRole('button', { name: 'Close About' });
    await expect(menu).toHaveAttribute('hydrated');
    await closeButton.click();
    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showAbout = false;
      element.showAbout = true;
    });

    await expect(
      menu.getByRole('dialog', { name: 'About & legal information' })
    ).toHaveCSS('opacity', '1');
    await expect(closeButton).toBeVisible();
    await expect(menu).toHaveJSProperty('showAbout', true);
    await expect(about).toHaveJSProperty('show', true);
  }
);

regressionTest(
  'should open about when showAbout becomes true while settings is closing',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-about></ix-menu-about>
      <ix-menu-settings></ix-menu-settings>
    </ix-menu>
  `);

    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const settings = page.locator('ix-menu-settings');
    const closeSettingsButton = settings.getByRole('button', {
      name: 'Close Settings',
    });
    const closeAboutButton = about.getByRole('button', {
      name: 'Close About',
    });

    await expect(menu).toHaveAttribute('hydrated');
    await menu.evaluate((element: HTMLIxMenuElement) =>
      element.toggleSettings(true)
    );
    await expect(settings).toBeVisible();

    await closeSettingsButton.click();
    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.showAbout = true;
    });

    await expect(
      menu.getByRole('dialog', { name: 'About & legal information' })
    ).toHaveCSS('opacity', '1');
    await expect(closeAboutButton).toBeVisible();
    await expect(menu).toHaveJSProperty('showAbout', true);
    await expect(about).toHaveJSProperty('show', true);
    await expect(menu).toHaveJSProperty('showSettings', false);
    await expect(settings).toHaveJSProperty('show', false);
  }
);

regressionTest(
  'should complete pending about overlay close when disconnected and not reopen overlay on reattach',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu show-about>
          <ix-menu-about></ix-menu-about>
        </ix-menu>
      </ix-application>
    `);

    const application = page.locator('ix-application');
    const menu = page.locator('ix-menu');
    const about = page.locator('ix-menu-about');
    const closeButton = about.getByRole('button', { name: 'Close About' });

    await expect(menu).toHaveAttribute('hydrated');
    await expect(closeButton).toBeVisible();
    await expect(menu).toHaveJSProperty('showAbout', true);
    await expect(about).toHaveJSProperty('show', true);

    const menuHandle = await menu.evaluateHandle(
      async (element: HTMLIxMenuElement) => {
        await element.toggleAbout(false);
        element.remove();
        return element;
      }
    );

    await application.evaluate((app, el) => app.append(el), menuHandle);

    await expect(menu).toHaveJSProperty('showAbout', false);
    await expect(about).toHaveJSProperty('show', false);
    await expect(closeButton).not.toBeVisible();
  }
);

regressionTest(
  'should be open when start-expanded ist set',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-item>Item</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['lg'])
      );
    const menu = page.locator('ix-menu');

    await expect(menu).toHaveClass(/expanded/);
  }
);

regressionTest(
  'should be closed when start-expanded ist NOT set',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-item>Item</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['lg'])
      );
    const menu = page.locator('ix-menu');

    await expect(menu).not.toHaveClass(/expanded/);
  }
);

regressionTest(
  'should be closed after menu click when NOT pinned',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu>
          <ix-menu-item>Item</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
      );
    const menu = page.locator('ix-menu');
    const menuButton = menu.locator('ix-menu-expand-icon');
    await menuButton.click();

    await expect(menu).toHaveClass(/expanded/);
    await page.locator('ix-menu-item').click();
    await expect(menu).not.toHaveClass(/expanded/);
  }
);

regressionTest(
  'should stay open after menu click when pinned',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu pinned>
          <ix-menu-item>Item</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);
    await page
      .locator('ix-application')
      .evaluate(
        (menu: HTMLIxApplicationElement) => (menu.breakpoints = ['md'])
      );
    const menu = page.locator('ix-menu');
    const menuButton = menu.locator('ix-menu-expand-icon');
    await menuButton.click();

    await expect(menu).toHaveClass(/expanded/);
    await page.locator('ix-menu-item').click();
    await expect(menu).toHaveClass(/expanded/);
  }
);

regressionTest('should not open settings', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await element.evaluate((e) => {
    e.addEventListener('openSettings', (event) => event.preventDefault());
  });

  await clickSettingsButton(element, page);
  let settings = page.locator('ix-menu-settings');
  await expect(settings).not.toBeVisible();
});

regressionTest('should not open about', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await element.evaluate((e) => {
    e.addEventListener('openAbout', (event) => event.preventDefault());
  });

  const aboutButton = element.locator('ix-menu-item#aboutAndLegal');
  await aboutButton.click();

  let about = page.locator('ix-menu-about');
  await expect(about).not.toBeVisible();
});

regressionTest('should open and close settings', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await clickSettingsButton(element, page);
  let settings = page.locator('ix-menu-settings');
  await expect(settings).toBeVisible();

  const closeButton = settings.getByRole('button', { name: 'Close Settings' });
  await closeButton.click();
  await expect(settings).not.toBeVisible();

  // Click same button twice
  await clickSettingsButton(element, page);
  await clickSettingsButton(element, page);
  await expect(settings).not.toBeVisible();
});

regressionTest(
  'should return focus to menu container when settings is closed with keyboard',
  async ({ mount, page }) => {
    await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);

    const menu = page.locator('ix-menu');
    const settingsButton = menu.locator('ix-menu-item#settings');
    const menuNavigation = menu.locator('.menu-navigation');
    const settings = page.locator('ix-menu-settings');

    await settingsButton.click();
    await expect(settings).toBeVisible();

    const closeButton = settings.getByRole('button', {
      name: 'Close Settings',
    });
    await closeButton.focus();
    await page.keyboard.press('Enter');

    await expect(settings).not.toBeVisible();
    await expect(menuNavigation).toBeFocused();
  }
);

regressionTest(
  'should return focus to menu container when about is closed with keyboard',
  async ({ mount, page }) => {
    await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);

    const menu = page.locator('ix-menu');
    const aboutButton = menu.locator('ix-menu-item#aboutAndLegal');
    const menuNavigation = menu.locator('.menu-navigation');
    const about = page.locator('ix-menu-about');

    await aboutButton.click();
    await expect(about).toBeVisible();

    const closeButton = about.getByRole('button', { name: 'Close About' });
    await closeButton.focus();
    await page.keyboard.press('Enter');

    await expect(about).not.toBeVisible();
    await expect(menuNavigation).toBeFocused();
  }
);

regressionTest('should close settings by about', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await clickSettingsButton(element, page);
  let about = page.locator('ix-menu-about');
  let settings = page.locator('ix-menu-settings');

  await clickAboutButton(element, page);
  await expect(about).toBeVisible();
  await expect(settings).not.toBeVisible();
});

regressionTest('should open and close about', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await clickAboutButton(element, page);
  let about = page.locator('ix-menu-about');
  await expect(about).toBeVisible();

  const closeButton = about.getByRole('button', { name: 'Close About' });
  await closeButton.click();
  await expect(about).not.toBeVisible();

  // Click same button twice
  await clickAboutButton(element, page);
  await clickAboutButton(element, page);
  await expect(about).not.toBeVisible();
});

regressionTest('should close about by settings', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await clickAboutButton(element, page);
  let about = page.locator('ix-menu-about');
  let settings = page.locator('ix-menu-settings');

  await clickSettingsButton(element, page);
  await expect(about).not.toBeVisible();
  await expect(settings).toBeVisible();
});

regressionTest('should close about by item click', async ({ mount, page }) => {
  await mount(`
      <ix-menu>
        <ix-menu-item>Random</ix-menu-item>
        <ix-menu-about>
        </ix-menu-about>
        <ix-menu-settings>
        </ix-menu-settings>
      </ix-menu>
    `);
  const element = page.locator('ix-menu');

  await clickAboutButton(element, page);
  let about = page.locator('ix-menu-about');
  let settings = page.locator('ix-menu-settings');
  const menuItem = page.locator('ix-menu-item').filter({ hasText: 'Random' });

  await menuItem.click();
  await expect(about).not.toBeVisible();
  await expect(settings).not.toBeVisible();
});

regressionTest(
  'should close menu by bottom icon click',
  async ({ mount, page }) => {
    await mount(`
    <ix-menu>
      <ix-menu-item>Random</ix-menu-item>
      <ix-menu-item slot="bottom">BottomMenuItem</ix-menu-item>
      <ix-menu-about>
      </ix-menu-about>
      <ix-menu-settings>
      </ix-menu-settings>
    </ix-menu>
  `);

    const element = page.locator('ix-menu');

    await page.locator('ix-menu ix-menu-expand-icon').click();
    await page.waitForSelector('ix-menu ix-menu-expand-icon.expanded');

    const innerMenu = element.locator('.menu');
    await expect(innerMenu).toHaveClass(/expanded/);

    const bottomMenu = element.locator('ix-menu-item[slot="bottom"]');
    await bottomMenu.click();

    await expect(innerMenu).not.toHaveClass(/expanded/);
    await expect(element).toBeVisible();
  }
);

regressionTest(
  'should collapse category when menu is programmatically collapsed',
  async ({ mount, page }) => {
    await mount(
      `
    <ix-application force-breakpoint="lg">
      <ix-menu>
        <ix-menu-category label="Top level Category" icon="rocket">
          <ix-menu-item icon="globe">Nested Tab</ix-menu-item>
          <ix-menu-item icon="globe">Nested Tab</ix-menu-item>
        </ix-menu-category>
      </ix-menu>
    </ix-application>
  `,
      {
        icons: {
          iconGlobe,
          iconRocket,
        },
      }
    );

    const menu = page.locator('ix-menu');
    const menuExpandIcon = menu.locator('ix-menu-expand-icon');
    const menuCategory = page.locator('ix-menu-category');

    await menuExpandIcon.click();
    await expect(menu).toHaveClass(/expanded/);

    await menuCategory.click();
    await expect(menuCategory).toHaveClass(/expanded/);

    await menu.evaluate((element: HTMLIxMenuElement) => {
      element.expand = false;
    });

    await expect(menu).not.toHaveClass(/expanded/);
    await expect(menuCategory).not.toHaveClass(/expanded/);
  }
);

async function clickAboutButton(element: Locator, page: Page) {
  const aboutButton = element.locator('ix-menu-item#aboutAndLegal');
  await aboutButton.click();
  await page.waitForTimeout(1000);
}

async function clickSettingsButton(element: Locator, page: Page) {
  const settingsButton = element.locator('ix-menu-item#settings');
  await settingsButton.click();
  await page.waitForTimeout(1000);
}

regressionTest(
  'should navigate with arrow keys when items are wrapped in anchor elements',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <a href="#link1">
            <ix-menu-item aria-label="link1">Link 1</ix-menu-item>
          </a>
          <a href="#link2">
            <ix-menu-item aria-label="link2">Link 2</ix-menu-item>
          </a>
          <a href="#link3">
            <ix-menu-item aria-label="link3">Link 3</ix-menu-item>
          </a>
        </ix-menu>
      </ix-application>
    `);

    await page
      .locator('ix-application')
      .evaluate((app: HTMLIxApplicationElement) => (app.breakpoints = ['lg']));

    const items = page.locator('ix-menu-item');
    await expect(items).toHaveCount(3);

    // Wait for roving tabindex to be initialised (set by rAF in componentDidLoad)
    await expect(items.first().getByRole('menuitem')).toHaveAttribute(
      'aria-setsize',
      '3'
    );

    // Tab through skip link and burger button to reach menu navigation container
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');

    await expect(items.nth(0)).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(items.nth(2)).toBeFocused();

    await page.keyboard.press('ArrowUp');
    await expect(items.nth(1)).toBeFocused();
  }
);

regressionTest(
  'should navigate to first and last item with Home and End',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-item>Item A</ix-menu-item>
          <ix-menu-item>Item B</ix-menu-item>
          <ix-menu-item>Item C</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);

    const itemB = page.getByRole('menuitem', { name: 'Item B' });
    await expect(
      page.locator('ix-menu-item').filter({ has: itemB })
    ).toHaveAttribute('aria-posinset');
    await itemB.focus();
    await expect(itemB).toBeFocused();

    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: 'Item C' })).toBeFocused();

    await page.keyboard.press('Home');
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused();
  }
);

regressionTest(
  'should keep navigation keys in a text field nested in a menu item',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-item>Item A</ix-menu-item>
          <ix-menu-item><ix-input label="Search"></ix-input></ix-menu-item>
          <ix-menu-item>Item C</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);

    await page
      .locator('ix-application')
      .evaluate((app: HTMLIxApplicationElement) => (app.breakpoints = ['lg']));

    await expect(page.locator('ix-menu-item').first()).toHaveAttribute(
      'aria-posinset'
    );

    const field = page.getByRole('textbox', { name: 'Search' });
    await field.click();
    await page.keyboard.type('ab');

    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      await page.keyboard.press(key);
      await expect(field).toBeFocused();
    }

    // Home moved the caret to the start and End back to the end of the value
    await page.keyboard.type('c');
    await expect(field).toHaveValue('abc');

    const results = await makeAxeBuilder().include('ix-menu-item').analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest(
  'should keep navigation keys in a text field outside of a navigable menu item',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <ix-menu-item>Item A</ix-menu-item>
          <div>
            <ix-menu-item><ix-input label="Search"></ix-input></ix-menu-item>
          </div>
          <ix-menu-item>Item C</ix-menu-item>
        </ix-menu>
      </ix-application>
    `);

    await page
      .locator('ix-application')
      .evaluate((app: HTMLIxApplicationElement) => (app.breakpoints = ['lg']));

    await expect(page.locator('ix-menu-item').first()).toHaveAttribute(
      'aria-posinset'
    );

    const field = page.getByRole('textbox', { name: 'Search' });
    await field.click();
    await page.keyboard.type('ab');

    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      await page.keyboard.press(key);
      await expect(field).toBeFocused();
    }

    await page.keyboard.type('c');
    await expect(field).toHaveValue('abc');
  }
);

regressionTest(
  'should set tabindex=-1 on anchor wrappers around menu items',
  async ({ mount, page }) => {
    await mount(`
      <ix-application>
        <ix-menu start-expanded>
          <a href="#link1" id="anchor1">
            <ix-menu-item>Link 1</ix-menu-item>
          </a>
          <a href="#link2" id="anchor2">
            <ix-menu-item>Link 2</ix-menu-item>
          </a>
        </ix-menu>
      </ix-application>
    `);

    await page
      .locator('ix-application')
      .evaluate((app: HTMLIxApplicationElement) => (app.breakpoints = ['lg']));

    const anchor1 = page.locator('#anchor1');
    const anchor2 = page.locator('#anchor2');

    await expect(anchor1).toHaveAttribute('tabindex', '-1');
    await expect(anchor2).toHaveAttribute('tabindex', '-1');
  }
);

regressionTest(
  'should not warn "Menu already defined" when ix-menu is remounted after being removed',
  async ({ mount, page }) => {
    const consoleWarnings: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning') {
        consoleWarnings.push(msg.text());
      }
    });

    await mount(`<ix-menu><ix-menu-item>Item</ix-menu-item></ix-menu>`);
    await expect(page.locator('ix-menu')).toHaveAttribute('hydrated');

    await page.evaluate(() => {
      document.querySelector('ix-menu')?.remove();
    });

    await page.evaluate(() => {
      const menu = document.createElement('ix-menu');
      document.body.appendChild(menu);
    });

    await expect(page.locator('ix-menu')).toHaveAttribute('hydrated');

    expect(consoleWarnings).not.toContain('Menu already defined');
  }
);

regressionTest.describe('menu-avatar tooltip', () => {
  regressionTest(
    'should show no tooltip when no top(username) property is set',
    async ({ page, mount }) => {
      await mount(`
      <ix-menu>
        <ix-menu-avatar></ix-menu-avatar>
      </ix-menu>
    `);

      const menuAvatar = page.locator('ix-menu-avatar');
      await menuAvatar.hover();

      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).not.toBeAttached();
    }
  );

  regressionTest(
    'should show tooltip text with top(username) or tooltip-text',
    async ({ page, mount }) => {
      await mount(`
        <ix-menu>
          <ix-menu-avatar top="John Doe"></ix-menu-avatar>
        </ix-menu>
      `);

      const menuAvatar = page.locator('ix-menu-avatar');
      const button = menuAvatar.locator('button.avatar');

      await button.hover();

      const tooltip = page.locator('ix-tooltip');
      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).toHaveClass(/visible/);
      await expect(tooltip).toHaveText('John Doe');

      await menuAvatar.evaluate((element) =>
        element.setAttribute('tooltip-text', 'other text')
      );

      await button.hover();

      await expect(tooltip).toHaveAttribute('hydrated');
      await expect(tooltip).toHaveClass(/visible/);
      await expect(tooltip).toHaveText('other text');
    }
  );
});

regressionTest(
  'is garbage collected after it was removed',
  async ({ mount, page }) => {
    const menu = await mount(`<ix-menu></ix-menu>`);
    await expectCollectedAfterRemoval(page, menu);
  }
);

regressionTest(
  'is garbage collected after it was removed from the application',
  async ({ mount, page }) => {
    const application = await mount(`
      <ix-application>
        <ix-menu></ix-menu>
      </ix-application>
    `);
    const menu = (await application.$('ix-menu')) as ElementHandle<HTMLElement>;
    await expectCollectedAfterRemoval(page, menu);
  }
);

regressionTest(
  'follows breakpoint changes after it was reattached',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.lg);
    await mount(`
      <ix-application>
        <ix-menu></ix-menu>
      </ix-application>
    `);
    const application = page.locator('ix-application');
    const menu = page.locator('ix-menu');
    await expect(menu).toHaveClass(/breakpoint-lg/);

    const menuHandle = await menu.evaluateHandle((el) => {
      el.remove();
      return el;
    });
    await page.setViewportSize(viewPorts.md);
    await expect(application).toHaveClass(/breakpoint-md/);
    await application.evaluate((app, el) => app.append(el), menuHandle);

    await expect(menu).toHaveClass(/breakpoint-md/);
  }
);

regressionTest(
  'follows application context changes after it was reattached',
  async ({ mount, page }) => {
    await page.setViewportSize(viewPorts.sm);
    await mount(`
      <ix-application>
        <ix-menu></ix-menu>
      </ix-application>
    `);
    const application = page.locator('ix-application');
    const menu = page.locator('ix-menu');
    await expect(menu).toHaveClass(/breakpoint-sm/);

    await menu.evaluate((el) => el.parentElement?.append(el));
    await application.evaluate((app: HTMLIxApplicationElement) => {
      app.appSwitchConfig = {
        currentAppId: 'app',
        apps: [
          {
            id: 'app',
            name: 'App',
            description: '',
            url: '',
            target: '_self',
            iconSrc: '',
          },
        ],
      };
    });

    await expect(menu.locator('.menu-buttons ix-icon-button')).toBeAttached();
  }
);

regressionTest(
  'follows theme changes after it was reattached',
  async ({ mount, page }) => {
    await page.evaluate(() => {
      document.documentElement.dataset.ixColorSchema = 'light';
    });
    const menu = await mount(`<ix-menu enable-toggle-theme></ix-menu>`);
    await expect(page.locator('ix-menu')).toHaveAttribute('hydrated');

    await menu.evaluate((el) => el.parentElement?.append(el));
    await page.evaluate(() => {
      document.documentElement.dataset.ixColorSchema = 'dark';
    });

    await expect(
      page.locator('ix-menu #toggleTheme').getByRole('menuitemcheckbox')
    ).toBeChecked();
  }
);

regressionTest(
  'should not throw on window resize when the menu is not rendered yet',
  async ({ mount, page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    const menu = await mount(`
      <ix-menu>
        <ix-menu-item>Home</ix-menu-item>
      </ix-menu>
    `);
    await expect(page.locator('ix-menu')).toHaveAttribute('hydrated');

    const consoleErrors = await menu.evaluate((element) => {
      const errors: string[] = [];
      const originalConsoleError = console.error;
      console.error = (...args: unknown[]) => {
        errors.push(args.map((arg) => String(arg)).join(' '));
        originalConsoleError(...args);
      };

      element.shadowRoot!.querySelector('.menu')!.remove();
      window.dispatchEvent(new Event('resize'));

      console.error = originalConsoleError;
      return errors;
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  }
);
