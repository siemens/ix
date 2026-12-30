/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import type { Components } from '@siemens/ix/components';
import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { stencil } from '@utils/stencil-render';

type Element = Components.IxOverflow;

const meta = {
  title: 'Example/Overflow/Accessibility',
  tags: [],
  parameters: {
    a11y: {
      test: 'error',
    },
  },
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

const actions = ['Save', 'Edit', 'Duplicate', 'Archive'];

export const NamedGroupWithMenu: Story = {
  render: () =>
    stencil(() => (
      <ix-overflow aria-label="Document actions">
        {actions.map((label) => (
          <ix-overflow-item item-id={label.toLowerCase()}>
            <ix-button>{label}</ix-button>
          </ix-overflow-item>
        ))}
        <ix-dropdown-button
          slot="overflow-menu"
          label="+0 items"
          ariaLabelDropdownButton="+0 items, more document actions"
        >
          {actions.map((label) => (
            <ix-dropdown-item label={label}></ix-dropdown-item>
          ))}
        </ix-dropdown-button>
      </ix-overflow>
    ))({}),
};

export const CollapsedMenuClosed: Story = {
  render: () =>
    stencil(() => (
      <div style={{ width: '18rem', maxWidth: '100%' }}>
        <ix-overflow aria-label="Document actions">
          {actions.map((label) => (
            <ix-overflow-item item-id={label.toLowerCase()}>
              <ix-button>{label}</ix-button>
            </ix-overflow-item>
          ))}
          <ix-dropdown-button
            slot="overflow-menu"
            label="+2 items"
            ariaLabelDropdownButton="+2 items, more document actions"
          >
            <ix-dropdown-item label="Duplicate"></ix-dropdown-item>
            <ix-dropdown-item label="Archive"></ix-dropdown-item>
          </ix-dropdown-button>
        </ix-overflow>
      </div>
    ))({}),
};
