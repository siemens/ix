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

export const ResetDelay: Story = {
  args: {
    showDelay: 800,
    resetDelay: 500,
  },
  render: stencil((args) => (
    <div style={{ padding: '4rem' }}>
      <p>After one tooltip closes, hover or focus the other button.</p>
      <div style={{ display: 'flex', gap: '4rem' }}>
        <ix-button id="asset-status" aria-describedby="status-tip">
          Status
        </ix-button>
        <ix-tooltip {...args} id="status-tip" for="#asset-status">
          View the current operating state
        </ix-tooltip>
        <ix-button id="asset-history" aria-describedby="history-tip">
          History
        </ix-button>
        <ix-tooltip {...args} id="history-tip" for="#asset-history">
          View recent maintenance events
        </ix-tooltip>
      </div>
    </div>
  )),
};
