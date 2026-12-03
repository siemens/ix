/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { render, h } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';

function queryButton(host: HTMLElement) {
  return host.shadowRoot?.querySelector('button');
}

describe('toggle-button a11y', () => {
  it('should not set an aria-label without icon so the text names the button', async () => {
    const { root } = await render(<ix-toggle-button>Dark</ix-toggle-button>);

    const button = queryButton(root as HTMLIxToggleButtonElement);

    expect(button).not.toHaveAttribute('aria-label');
  });

  it('should not derive the aria-label from the icon', async () => {
    const { root } = await render(
      <ix-toggle-button icon="star">Favorites</ix-toggle-button>
    );

    const button = queryButton(root as HTMLIxToggleButtonElement);

    expect(button).not.toHaveAttribute('aria-label');
  });

  it('should derive the aria-label from the icon for icon-only buttons', async () => {
    const { root } = await render(<ix-toggle-button icon="star" />);

    const button = queryButton(root as HTMLIxToggleButtonElement);

    expect(button?.getAttribute('aria-label')).toBe('Star');
  });

  it('should keep an explicit aria-label', async () => {
    const { root } = await render(
      <ix-toggle-button icon="star" aria-label="some label">
        Favorites
      </ix-toggle-button>
    );

    const button = queryButton(root as HTMLIxToggleButtonElement);

    expect(button?.getAttribute('aria-label')).toBe('some label');
  });
});
