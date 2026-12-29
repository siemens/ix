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

type Variant =
  | 'information'
  | 'success'
  | 'caution'
  | 'warning'
  | 'error'
  | 'danger'
  | 'critical';

type Element = {
  variant: Variant;
  size: 'small' | 'large';
  heading: string;
  message: string;
  actionCount: number;
  dismissible: boolean;
};

const variants: Variant[] = [
  'information',
  'success',
  'caution',
  'warning',
  'error',
  'danger',
  'critical',
];

const actions = [
  { id: 'action-1', label: 'Action 1' },
  { id: 'action-2', label: 'Action 2' },
];

const meta = {
  title: 'Example/InlineNotification',
  tags: [],
  render: (args) => html`
    <ix-inline-notification
      variant=${args.variant}
      size=${args.size}
      heading=${args.heading}
      message=${args.message}
      ?dismissible=${args.dismissible}
      .actions=${actions.slice(0, args.actionCount)}
    ></ix-inline-notification>
  `,
  argTypes: {
    variant: {
      control: { type: 'select' },
      options: variants,
    },
    size: {
      control: { type: 'radio' },
      options: ['small', 'large'],
    },
    actionCount: {
      control: { type: 'range', min: 0, max: 2, step: 1 },
    },
    dismissible: {
      control: { type: 'boolean' },
    },
  },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/r2nqdNNXXZtPmWuVjIlM1Q/iX-Components?node-id=149997-24175&m=dev',
    },
    a11y: {
      test: 'error',
    },
  },
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Small: Story = {
  args: {
    variant: 'information',
    size: 'small',
    heading: 'Title',
    message: 'Message',
    actionCount: 1,
    dismissible: true,
  },
};

export const Large: Story = {
  args: {
    variant: 'warning',
    size: 'large',
    heading: 'Title',
    message: 'Message',
    actionCount: 2,
    dismissible: true,
  },
};
