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

type Element = Components.IxApplication;

function renderApplication(args: Partial<Element>, page: unknown) {
  return (
    <ix-application {...args} style={{ height: '32rem' }}>
      <ix-application-header
        name="Industrial Experience"
        slot="application-header"
      ></ix-application-header>
      <ix-menu expand={true} slot="menu">
        <ix-menu-item home icon="home" active>
          Home
        </ix-menu-item>
        <ix-menu-item icon="alarm-bell">Alarms</ix-menu-item>
        <ix-menu-category label="Analysis" icon="piechart">
          <ix-menu-item icon="plant">Plants</ix-menu-item>
          <ix-menu-item icon="network-device">Networks</ix-menu-item>
        </ix-menu-category>
        <ix-menu-about></ix-menu-about>
        <ix-menu-settings></ix-menu-settings>
      </ix-menu>
      {page}
    </ix-application>
  );
}

const meta = {
  title: 'Example/Application',
  tags: [],
  render: stencil((args) =>
    renderApplication(
      args,
      <ix-content>
        <ix-content-header
          headerTitle="Operations overview"
          slot="header"
        ></ix-content-header>
        <p>Monitor operations and manage your industrial applications.</p>
      </ix-content>
    )
  ),
  argTypes: makeArgTypes<Partial<ArgTypes<Element>>>('ix-application'),
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {};

/**
 * Focused fields at the top, side and bottom edges of the content area.
 * The content header stays in place while the page scrolls.
 * The first field starts focused so its outline is visible along the top and side edges.
 * Scroll to the last field to check the outline along the bottom edge.
 */
export const FocusAtContentEdges: Story = {
  name: 'Focus at content edges',
  render: stencil((args) =>
    renderApplication(
      args,
      <ix-content>
        <ix-content-header
          headerTitle="Operations overview"
          slot="header"
        ></ix-content-header>
        <ix-input label="First" style={{ width: '100%' }}></ix-input>
        <div style={{ height: '24rem' }}>
          <p>Scroll to reach the last field.</p>
        </div>
        <ix-input label="Last" style={{ width: '100%' }}></ix-input>
      </ix-content>
    )
  ),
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

export const ScrollingContent: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Collapsed menu with one item, as in an application shell. The page scrolls inside ix-content. The scrollbar sits on the right edge of the window. The header action lines up with the right-aligned page action when the reserved gutter is 8px.',
      },
    },
  },
  render: stencil((args) => (
    <ix-application {...args} style={{ height: '32rem' }}>
      <ix-application-header
        name="Industrial Experience"
        slot="application-header"
      ></ix-application-header>
      <ix-menu slot="menu">
        <ix-menu-item home icon="home" active>
          Home
        </ix-menu-item>
      </ix-menu>
      <ix-content>
        <ix-content-header headerTitle="Asset overview" slot="header">
          <ix-button variant="primary">Header action</ix-button>
        </ix-content-header>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <ix-button>Right-aligned action</ix-button>
        </div>
        <p>Page content</p>
        <div style={{ height: '48rem' }}></div>
      </ix-content>
    </ix-application>
  )),
};

export const AppSwitch: Story = {
  args: {
    appSwitchConfig: {
      currentAppId: 'operations',
      apps: [
        {
          id: 'operations',
          name: 'Operations',
          description: 'Monitor and control your plants',
          iconSrc: '/images/example-app-icon.svg',
          url: 'https://ix.siemens.io',
          target: '_self',
        },
        {
          id: 'maintenance',
          name: 'Maintenance',
          description: 'Plan and track maintenance tasks',
          iconSrc: '/images/example-app-icon-2-3.svg',
          url: 'https://ix.siemens.io',
          target: '_blank',
        },
        {
          id: 'analytics',
          name: 'Analytics',
          description: 'Analyze production data',
          iconSrc: '/images/example-app-icon-3-2.svg',
          url: 'https://ix.siemens.io',
          target: '_blank',
        },
      ],
    },
  },
};
