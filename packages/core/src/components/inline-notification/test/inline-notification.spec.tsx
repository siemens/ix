/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { h, render } from '@stencil/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InlineNotificationAction } from '../inline-notification.types';

describe('ix-inline-notification', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('warns when more than 2 actions are passed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <ix-inline-notification
        message="Message"
        actions={[
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
          { id: 'c', label: 'C' },
        ]}
      ></ix-inline-notification>
    );

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('supports at most 2 actions')
    );
  });

  it('warns about duplicate action ids', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <ix-inline-notification
        size="large"
        message="Message"
        actions={[
          { id: 'a', label: 'A' },
          { id: 'a', label: 'B' },
        ]}
      ></ix-inline-notification>
    );

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('action ids must be unique')
    );
  });

  it('warns and renders no actions when actions is not an array', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { root } = await render(
      <ix-inline-notification
        message="Message"
        actions={
          '[{"id":"a","label":"A"}]' as unknown as InlineNotificationAction[]
        }
      ></ix-inline-notification>
    );

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('actions must be an array'),
      expect.anything()
    );
    expect(root.shadowRoot!.querySelector('.actions')).toBeNull();
  });

  it('does not warn for 2 actions in the small size', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <ix-inline-notification
        message="Message"
        actions={[
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
        ]}
      ></ix-inline-notification>
    );

    expect(warn).not.toHaveBeenCalled();
  });
});
