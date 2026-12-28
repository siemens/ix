/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import {
  iconBulb,
  iconCogwheel,
  iconDocument,
  iconSearch,
} from '@siemens/ix-icons/icons';
import type { Components } from '@siemens/ix/components';
import { h, type VNode } from '@stencil/core';
import type { ArgTypes, Meta, StoryObj } from '@storybook/web-components-vite';
import { stencil } from '@utils/stencil-render';
import { makeArgTypes } from './utils/generic-render';

type Element = Components.IxChatActivityTrace;
type TraceItemElement = Components.IxChatTraceItem;

function createDetailedItem(
  args: Partial<TraceItemElement> = {
    label: 'Searched maintenance logs',
    icon: iconSearch,
  }
) {
  return (
    <ix-chat-trace-item {...args}>
      <div>
        <ix-typography format="h6">Asset</ix-typography>
        <ix-pill variant="neutral" outline>
          Compressor C-12
        </ix-pill>
      </div>
      <div>
        <ix-typography format="h6">Output</ix-typography>
        <p>Found 3 vibration alarms in the last 7 days.</p>
      </div>
    </ix-chat-trace-item>
  );
}

function renderInMessage(
  args: Partial<Element>,
  items: VNode[],
  content?: VNode
) {
  return (
    <ix-chat-ai-message>
      <ix-chat-activity-trace slot="trace" {...args}>
        {items}
      </ix-chat-activity-trace>
      {content}
    </ix-chat-ai-message>
  );
}

const answer = (
  <p>
    The compressor vibration is within the expected range. Schedule the next
    inspection during the Friday service window.
  </p>
);

const meta = {
  title: 'Example/Chat Activity Trace',
  tags: [],
  args: {
    label: 'Analyzed compressor data',
    expanded: true,
  },
  render: stencil((args) =>
    renderInMessage(
      args,
      [
        createDetailedItem(),
        <ix-chat-trace-item
          label="Read vibration-trend.csv"
          icon={iconDocument}
          state="running"
        ></ix-chat-trace-item>,
        <ix-chat-trace-item
          label="Read service-schedule.xlsx"
          icon={iconDocument}
          state="error"
        ></ix-chat-trace-item>,
        <ix-chat-trace-item
          label="Stopped checking spare parts"
          icon={iconCogwheel}
          state="completed"
        ></ix-chat-trace-item>,
      ],
      answer
    )
  ),
  argTypes: makeArgTypes<Partial<ArgTypes<Element>>>('ix-chat-activity-trace'),
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {};

/**
 * While the AI works and nothing specific is running, show one running Trace item
 * with a generic label instead of a loading indicator.
 */
export const Waiting: Story = {
  args: { label: undefined, expanded: false },
  render: stencil((args) =>
    renderInMessage(args, [
      <ix-chat-trace-item
        label="Thinking…"
        icon={iconBulb}
        state="running"
      ></ix-chat-trace-item>,
    ])
  ),
};

/**
 * Without `label` the Trace items are shown flat while the response is running.
 */
export const Running: Story = {
  args: { label: undefined, expanded: false },
  render: stencil((args) =>
    renderInMessage(args, [
      createDetailedItem(),
      <ix-chat-trace-item
        label="Reading vibration-trend.csv"
        icon={iconDocument}
        state="running"
      ></ix-chat-trace-item>,
    ])
  ),
};

/**
 * When the response is complete, set `label` and collapse the Activity trace.
 */
export const Completed: Story = {
  args: { label: 'Analyzed compressor data', expanded: false },
  render: stencil((args) =>
    renderInMessage(
      args,
      [
        createDetailedItem(),
        <ix-chat-trace-item
          label="Read vibration-trend.csv"
          icon={iconDocument}
        ></ix-chat-trace-item>,
      ],
      answer
    )
  ),
};

/**
 * Use the `label` slot for custom label content, e.g. metadata such as the duration.
 */
export const CustomSummary: Story = {
  args: { label: undefined, expanded: false },
  render: stencil((args) => (
    <ix-chat-ai-message>
      <ix-chat-activity-trace slot="trace" {...args}>
        <span slot="label">Analyzed compressor data · 2 steps · 12 s</span>
        {createDetailedItem()}
        <ix-chat-trace-item
          label="Read vibration-trend.csv"
          icon={iconDocument}
        ></ix-chat-trace-item>
      </ix-chat-activity-trace>
      {answer}
    </ix-chat-ai-message>
  )),
};

/**
 * For nested steps (execution trace), place an `ix-chat-activity-trace` without label
 * in the detail of a Trace item.
 */
export const Nested: Story = {
  args: { label: undefined, expanded: false },
  render: stencil((args) =>
    renderInMessage(args, [
      <ix-chat-trace-item label="Explored 2 files" icon={iconSearch} expanded>
        <ix-chat-activity-trace>
          <ix-chat-trace-item
            label="Read vibration-trend.csv"
            icon={iconDocument}
          ></ix-chat-trace-item>
          <ix-chat-trace-item
            label="Read alarm-history.csv"
            icon={iconDocument}
          ></ix-chat-trace-item>
        </ix-chat-activity-trace>
      </ix-chat-trace-item>,
      <ix-chat-trace-item
        label="Stopped checking spare parts"
        icon={iconCogwheel}
        state="completed"
      ></ix-chat-trace-item>,
    ])
  ),
};

/**
 * The controls of this story apply to the first Trace item
 * (`ix-chat-trace-item`), the rest of the Activity trace stays fixed.
 */
export const TraceItem: StoryObj<TraceItemElement> = {
  args: {
    label: 'Searched maintenance logs',
    icon: 'search',
    state: 'completed',
    expanded: true,
  },
  argTypes:
    makeArgTypes<Partial<ArgTypes<TraceItemElement>>>('ix-chat-trace-item'),
  render: stencil((args) =>
    renderInMessage(
      { label: 'Analyzed compressor data', expanded: true },
      [
        createDetailedItem(args),
        <ix-chat-trace-item
          label="Read vibration-trend.csv"
          icon={iconDocument}
        ></ix-chat-trace-item>,
      ],
      answer
    )
  ),
};
