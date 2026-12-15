/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import type { Components } from '@siemens/ix/components';
import { h } from '@stencil/core';
import type { ArgTypes, Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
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

/**
 * Header stays in place while the body scrolls.
 * The first field starts focused so its outline is visible along the top and side edges.
 * Scroll to the last field to check the outline along the bottom edge.
 */
export const Scrolling: Story = {
  render: stencil(() => (
    <ix-content style={{ height: '20rem' }}>
      <ix-content-header headerTitle="Forms" slot="header"></ix-content-header>
      <ix-input label="First" style={{ width: '100%' }}></ix-input>
      <div style={{ height: '24rem' }}>
        <p>Scroll to reach the last field.</p>
      </div>
      <ix-input label="Last" style={{ width: '100%' }}></ix-input>
    </ix-content>
  )),
  play: async ({ canvasElement }) => {
    await customElements.whenDefined('ix-input');
    const field = canvasElement.querySelector('ix-input');
    if (!field) {
      throw new Error('Expected an ix-input');
    }

    await waitFor(() => expect(field).toHaveAttribute('hydrated'));
    const textbox = field.shadowRoot?.querySelector('input');
    if (!textbox) {
      throw new Error('Expected the input textbox');
    }
    textbox.focus();
  },
};
