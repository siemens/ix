/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

const meta = {
  title: 'Example/VisuallyHidden',
  tags: [],
  args: {},
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * `.ix-visually-hidden-focusable` stays hidden until it receives focus, which
 * is what makes a "skip to main content" link possible. Place the link as the
 * first focusable element on the page.
 *
 * Click the text below, then press `Tab` to reveal the skip link.
 */
export const Focusable: Story = {
  render: () => html`<div>
    <a class="ix-visually-hidden-focusable" href="#main-content">
      Skip to main content
    </a>
    <p>Click here, then press <kbd>Tab</kbd> to reveal the skip link above.</p>
    <main id="main-content" tabindex="-1">Main content</main>
  </div>`,
};
