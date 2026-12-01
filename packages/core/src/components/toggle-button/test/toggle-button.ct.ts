/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from '@playwright/test';
import { iconStar } from '@siemens/ix-icons/icons';
import { regressionTest } from '@utils/test';

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(
    `
    <ix-toggle-button>Dark</ix-toggle-button>
    <ix-toggle-button icon="star">Favorites</ix-toggle-button>
    <ix-toggle-button icon="star"></ix-toggle-button>
  `,
    { icons: { iconStar } }
  );

  const { violations } = await makeAxeBuilder().analyze();
  expect(violations).toEqual([]);
});
