/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { showToast } from '../toast';

afterEach(() => {
  document.querySelector('ix-toast-container')?.remove();
  document.body.replaceChildren();
});

function createCallerMessage(text: string) {
  const host = document.createElement('div');
  const message = document.createElement('strong');
  message.textContent = text;
  host.appendChild(message);
  document.body.appendChild(host);
  return { host, message };
}

function getToast() {
  const toast = document.querySelector('ix-toast');
  expect(toast).not.toBeNull();
  return toast as HTMLIxToastElement;
}

describe('showToast', () => {
  it('shows a clone of an element message', async () => {
    const { host, message } = createCallerMessage('Installing');

    await showToast({ message });

    const toast = getToast();
    expect(message.parentElement).toBe(host);
    expect(toast.contains(message)).toBe(false);
    expect(toast.querySelector('strong')?.textContent).toBe('Installing');
  });

  it('updates with a clone of an element message', async () => {
    const { host, message } = createCallerMessage('Installed');
    const instance = await showToast({ message: 'Installing' });

    await instance.update({ message });

    const toast = getToast();
    expect(message.parentElement).toBe(host);
    expect(toast.contains(message)).toBe(false);
    expect(toast.querySelector('strong')?.textContent).toBe('Installed');
  });
});
