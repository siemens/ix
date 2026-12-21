/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { Components } from '@siemens/ix/components';
import type { ArgTypes, Meta, StoryObj } from '@storybook/web-components-vite';
import { genericRender, makeArgTypes } from './utils/generic-render';

type Element = Components.IxSplitLayout;

const sections = ['Navigation', 'Content', 'Details'];

const meta = {
  title: 'Example/Split Layout',
  tags: [],
  render: (args) =>
    genericRender('ix-split-layout', args, [], (element) => {
      element.style.height = '20rem';
      sections.forEach((name) => {
        const section = document.createElement('div');
        section.style.padding = '1rem';
        const heading = document.createElement('ix-typography');
        heading.setAttribute('format', 'h4');
        heading.textContent = name;
        section.appendChild(heading);
        element.appendChild(section);
      });
      return element;
    }),
  argTypes: makeArgTypes<Partial<ArgTypes<Element>>>('ix-split-layout', {
    orientation: {
      control: { type: 'select' },
      options: ['horizontal', 'vertical'],
    },
    variant: {
      control: { type: 'select' },
      options: ['thumb', 'line'],
    },
  }),
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {
  args: {
    orientation: 'horizontal',
    variant: 'thumb',
  },
};

export const Vertical: Story = {
  args: {
    orientation: 'vertical',
    variant: 'thumb',
  },
};

export const Line: Story = {
  args: {
    orientation: 'horizontal',
    variant: 'line',
  },
};

export const Panes: Story = {
  args: {
    orientation: 'horizontal',
    variant: 'thumb',
  },
  render: (args) =>
    genericRender('ix-split-layout', args, [], (element) => {
      element.style.height = '20rem';
      element.innerHTML = `
        <ix-split-layout-pane size="25%" min-size="10rem" collapsible>
          <div style="padding: 1rem"><ix-typography format="h4">Navigation</ix-typography></div>
        </ix-split-layout-pane>
        <ix-split-layout-pane>
          <div style="padding: 1rem"><ix-typography format="h4">Content</ix-typography></div>
        </ix-split-layout-pane>
        <ix-split-layout-pane size="15rem" max-size="25rem" disable-scrolling>
          <div style="padding: 1rem"><ix-typography format="h4">Details</ix-typography></div>
        </ix-split-layout-pane>
      `;
      return element;
    }),
};
