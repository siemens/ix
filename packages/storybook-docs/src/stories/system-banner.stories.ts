/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { SystemBannerAction } from '@siemens/ix';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { action } from 'storybook/actions';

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
  message: string;
  action?: SystemBannerAction;
  dismissible: boolean;
  hasIcon: boolean;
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

const banner = (args: Element) => html`
  <ix-system-banner
    slot="banner"
    variant=${args.variant}
    message=${args.message}
    ?dismissible=${args.dismissible}
    ?has-icon=${args.hasIcon}
    .action=${args.action}
    @actionClick=${action('actionClick')}
    @closeClick=${action('closeClick')}
    @closeAnimationCompleted=${action('closeAnimationCompleted')}
  ></ix-system-banner>
`;

const meta = {
  title: 'Example/SystemBanner',
  tags: [],
  render: (args) => banner(args),
  argTypes: {
    variant: {
      control: { type: 'select' },
      options: variants,
    },
    // Editable as JSON: id, label, href and target.
    action: {
      control: { type: 'object' },
    },
    dismissible: {
      control: { type: 'boolean' },
    },
    hasIcon: {
      control: { type: 'boolean' },
    },
  },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/r2nqdNNXXZtPmWuVjIlM1Q/iX-Components?node-id=150034-89244&m=dev',
    },
    a11y: {
      test: 'error',
    },
  },
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {
  args: {
    variant: 'information',
    message: 'Message',
    dismissible: true,
    hasIcon: false,
  },
};

export const WithAction: Story = {
  args: {
    variant: 'warning',
    message: 'Your license expires in 14 days.',
    action: {
      id: 'renew',
      label: 'Renew license',
      href: 'https://ix.siemens.io',
      target: '_blank',
    },
    dismissible: true,
    hasIcon: false,
  },
};

export const WithIcon: Story = {
  args: {
    variant: 'caution',
    message: 'Scheduled maintenance on Saturday from 22:00 to 23:00 UTC.',
    dismissible: true,
    hasIcon: true,
  },
};

export const InApplication: Story = {
  args: {
    variant: 'warning',
    message:
      'Scheduled maintenance on Saturday from 22:00 to 23:00 UTC. Some services may be unavailable.',
    action: { id: 'details', label: 'Details' },
    dismissible: true,
    hasIcon: false,
  },
  render: (args) => html`
    <div style="height: 20rem">
      <ix-application style="width: 100%; height: 100%">
        ${banner(args)}
        <ix-application-header name="My Application"></ix-application-header>
        <ix-menu>
          <ix-menu-item>Item 1</ix-menu-item>
        </ix-menu>
        <ix-content>Content</ix-content>
      </ix-application>
    </div>
  `,
};
