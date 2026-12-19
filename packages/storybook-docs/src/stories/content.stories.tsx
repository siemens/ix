/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import type { Components } from '@siemens/ix/components';
import { h } from '@stencil/core';
import type { ArgTypes, Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { stencil } from '@utils/stencil-render';
import { makeArgTypes } from './utils/generic-render';

type Element = Components.IxContent;

const meta = {
  title: 'Example/Content',
  tags: [],
  render: stencil((args) => (
    <ix-content {...args}>
      <ix-content-header
        headerTitle="Asset overview"
        slot="header"
      ></ix-content-header>
      <p>Application content</p>
    </ix-content>
  )),
  argTypes: makeArgTypes<Partial<ArgTypes<Element>>>('ix-content'),
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {};

export const Scrollbar: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The scrollbar sits on the edge of the content area. The header action and the right-aligned action share that edge, including when the page is long enough to scroll. Where the scrollbar takes no space, an 8px strip stays reserved.',
      },
    },
  },
  render: () => html`
    <div style="height: 420px">
      <ix-content>
        <ix-content-header slot="header" header-title="Asset overview">
          <ix-button variant="primary">Header action</ix-button>
        </ix-content-header>
        <div style="display: flex; justify-content: flex-end">
          <ix-button>Right-aligned action</ix-button>
        </div>
        <p>Page content</p>
        <div style="height: 800px"></div>
      </ix-content>
    </div>
  `,
};
