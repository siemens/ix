/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import type { Components } from '@siemens/ix/components';
import { h } from '@stencil/core';
import type { ArgTypes, Meta, StoryObj } from '@storybook/web-components-vite';
import { makeArgTypes } from '@utils/generic-render';
import { stencil } from '@utils/stencil-render';

type Element = Components.IxOverflow;
type PlaygroundArgs = Partial<Element> & {
  containerSize: number;
  menuStyle: 'count' | 'icon' | 'none';
  itemId: string;
  itemPriority: number;
  itemPinned: boolean;
};

type OverflowAction = {
  id: string;
  label: string;
  priority?: number;
  pinned?: boolean;
};

const actions: OverflowAction[] = [
  { id: 'save', label: 'Save', pinned: true },
  { id: 'edit', label: 'Edit', priority: 1 },
  { id: 'duplicate', label: 'Duplicate', priority: 1 },
  { id: 'archive', label: 'Archive', priority: 1 },
  { id: 'share', label: 'Share', priority: 1 },
];

function syncOverflowMenu(event: CustomEvent, iconOnly = false) {
  const overflow = event.currentTarget as HTMLElement;
  const detail = event.detail as {
    hiddenCount: number;
    hiddenItems: HTMLElement[];
  };
  const menu = overflow.querySelector(
    '[slot="overflow-menu"]'
  ) as HTMLElement & {
    label?: string;
    ariaLabelDropdownButton?: string;
  };
  if (!menu) {
    return;
  }

  const unit = detail.hiddenCount === 1 ? 'item' : 'items';
  const label = `+${detail.hiddenCount} ${unit}`;
  menu.label = iconOnly ? undefined : label;
  menu.ariaLabelDropdownButton = `${label}, more actions`;
  menu.replaceChildren(
    ...detail.hiddenItems.map((hiddenItem) => {
      const item = document.createElement('ix-dropdown-item');
      const action = actions.find(
        ({ id }) => id === (hiddenItem.getAttribute('item-id') || hiddenItem.id)
      );
      item.label =
        action?.label ||
        hiddenItem.textContent?.trim() ||
        hiddenItem.getAttribute('item-id') ||
        'Action';
      return item;
    })
  );
}

function renderPlayground(args: PlaygroundArgs) {
  const orientation = args.orientation ?? 'horizontal';
  const iconOnly = args.menuStyle === 'icon';
  return (
    <div
      style={{
        width:
          orientation === 'vertical'
            ? '12rem'
            : `${args.containerSize ?? 320}px`,
        height:
          orientation === 'vertical'
            ? `${args.containerSize ?? 320}px`
            : undefined,
        maxWidth: '100%',
        resize: orientation === 'vertical' ? 'vertical' : 'horizontal',
        overflow: 'auto',
      }}
    >
      <ix-overflow
        aria-label="Document actions"
        orientation={orientation}
        overflowDirection={args.overflowDirection ?? 'end'}
        minimumVisible={args.minimumVisible ?? 0}
        style={orientation === 'vertical' ? { height: '100%' } : undefined}
        onOverflowChange={(event: CustomEvent) =>
          syncOverflowMenu(event, iconOnly)
        }
      >
        {actions.map((action) => {
          const editable = action.id === 'edit';
          return (
            <ix-overflow-item
              id={action.id}
              item-id={editable ? args.itemId.trim() || undefined : action.id}
              priority={editable ? args.itemPriority : action.priority}
              pinned={editable ? args.itemPinned : action.pinned}
            >
              <ix-button>{action.label}</ix-button>
            </ix-overflow-item>
          );
        })}
        {args.menuStyle !== 'none' && (
          <ix-dropdown-button
            slot="overflow-menu"
            variant="secondary"
            label={iconOnly ? undefined : '+0 items'}
            icon={iconOnly ? 'more-menu' : undefined}
            ariaLabelDropdownButton="+0 items, more actions"
          ></ix-dropdown-button>
        )}
      </ix-overflow>
    </div>
  );
}

const meta = {
  title: 'Example/Overflow',
  tags: [],
  argTypes: {
    ...makeArgTypes<Partial<ArgTypes<Element>>>('ix-overflow'),
    containerSize: {
      name: 'Container size (px)',
      control: { type: 'range', min: 120, max: 520, step: 20 },
    },
    menuStyle: {
      description:
        'Choose none to show overflow without a menu; hidden actions will not be accessible.',
      control: { type: 'inline-radio' },
      options: ['count', 'icon', 'none'],
    },
    itemId: {
      name: 'Edit item ID',
      description:
        'Set the item-id returned in visibleIds/hiddenIds. Clear it to test fallback to the element id.',
      control: { type: 'text' },
    },
    itemPriority: {
      name: 'Edit item priority',
      description:
        'Higher-priority items stay visible longer. Other items have priority 1.',
      control: { type: 'number', min: 0, max: 3, step: 1 },
    },
    itemPinned: {
      name: 'Edit item pinned',
      description: 'Pinned items stay visible regardless of priority.',
      control: { type: 'boolean' },
    },
    overflowDirection: {
      description:
        'When actions have the same priority, choose which end hides first. The Playground uses equal priorities to make this visible.',
      control: { type: 'select' },
      options: ['end', 'start'],
    },
  },
  parameters: {
    a11y: {
      test: 'error',
    },
  },
} satisfies Meta<PlaygroundArgs>;

export default meta;
type Story = StoryObj<PlaygroundArgs>;

export const Playground: Story = {
  render: (args) => stencil(renderPlayground)(args),
  args: {
    orientation: 'horizontal',
    overflowDirection: 'end',
    minimumVisible: 0,
    containerSize: 320,
    menuStyle: 'count',
    itemId: 'edit',
    itemPriority: 1,
    itemPinned: false,
  },
};

export const CustomContent: Story = {
  render: () =>
    stencil(() => (
      <div
        style={{
          width: '26rem',
          maxWidth: '100%',
          resize: 'horizontal',
          overflow: 'auto',
        }}
      >
        <ix-overflow
          aria-label="Active filters"
          onOverflowChange={(event: CustomEvent) => {
            const overflow = event.currentTarget as HTMLElement;
            const menu = overflow.querySelector(
              '[slot="overflow-menu"]'
            ) as HTMLElement & {
              ariaLabelDropdownButton?: string;
            };
            const detail = event.detail as {
              hiddenCount: number;
              hiddenItems: HTMLElement[];
            };
            if (menu) {
              menu.ariaLabelDropdownButton = `+${detail.hiddenCount} filters, more actions`;
              menu.replaceChildren(
                ...detail.hiddenItems.map((hiddenItem) => {
                  const item = document.createElement('ix-dropdown-item');
                  item.label = hiddenItem.textContent?.trim() || 'Filter';
                  return item;
                })
              );
            }
          }}
        >
          <span>Filters:</span>
          {[
            'Status: Open',
            'Owner: Alex',
            'Priority: High',
            'Label: Urgent',
          ].map((label, index) => (
            <ix-overflow-item item-id={`filter-${index}`}>
              <ix-chip>{label}</ix-chip>
            </ix-overflow-item>
          ))}
          <ix-dropdown-button
            slot="overflow-menu"
            variant="secondary"
            ariaLabelDropdownButton="+0 filters, more actions"
          ></ix-dropdown-button>
        </ix-overflow>
      </div>
    ))({}),
};
