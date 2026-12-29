/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import type { Components } from '@siemens/ix/components';
import { h } from '@stencil/core';
import type { ArgTypes, Meta, StoryObj } from '@storybook/web-components-vite';
import { stencil } from '@utils/stencil-render';
import { makeArgTypes } from './utils/generic-render';

type Element = Components.IxTooltip;

const meta = {
  title: 'Example/Tooltip',
  tags: [],
  render: stencil((args) => (
    <div style={{ padding: '4rem' }}>
      <ix-button id="tooltip-trigger">Asset details</ix-button>
      <ix-tooltip {...args}>Additional asset information</ix-tooltip>
    </div>
  )),
  argTypes: makeArgTypes<Partial<ArgTypes<Element>>>('ix-tooltip'),
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {
  args: {
    for: '#tooltip-trigger',
  },
};

const statusDescription = 'View the current operating state.';
const historyDescription = 'View recent maintenance events.';

export const ResetDelay: Story = {
  argTypes: {
    for: { control: false },
  },
  args: {
    showDelay: 800,
    resetDelay: 500,
  },
  render: stencil((args) => (
    <div style={{ padding: '4rem' }}>
      <p>While one tooltip is open, hover over or focus the other button.</p>
      <div style={{ display: 'flex', gap: '4rem' }}>
        <ix-button id="asset-status" aria-description={statusDescription}>
          Status
        </ix-button>
        <ix-tooltip {...args} for="#asset-status">
          {statusDescription}
        </ix-tooltip>
        <ix-button id="asset-history" aria-description={historyDescription}>
          History
        </ix-button>
        <ix-tooltip {...args} for="#asset-history">
          {historyDescription}
        </ix-tooltip>
      </div>
    </div>
  )),
};
