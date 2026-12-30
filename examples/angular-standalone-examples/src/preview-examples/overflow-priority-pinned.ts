/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import { Component } from '@angular/core';
import type { IxOverflowCustomEvent, OverflowChangeEvent } from '@siemens/ix';
import {
  IxButton,
  IxDropdownButton,
  IxDropdownItem,
  IxOverflow,
  IxOverflowItem,
} from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [
    IxButton,
    IxDropdownButton,
    IxDropdownItem,
    IxOverflow,
    IxOverflowItem,
  ],
  template: `
    <div
      style="width: 340px; max-width: 100%; resize: horizontal; overflow: auto"
    >
      <ix-overflow
        aria-label="Document actions"
        (overflowChange)="onOverflowChange($event)"
      >
        @for (action of actions; track action.id) {
        <ix-overflow-item
          [itemId]="action.id"
          [priority]="action.priority"
          [pinned]="action.pinned"
        >
          <ix-button>{{ action.label }}</ix-button>
        </ix-overflow-item>
        }
        <ix-dropdown-button
          slot="overflow-menu"
          variant="secondary"
          [label]="menuLabel"
          [ariaLabelDropdownButton]="menuLabel + ', more actions'"
        >
          @for (action of actions; track action.id) { @if
          (hiddenIds.includes(action.id)) {
          <ix-dropdown-item [label]="action.label"></ix-dropdown-item>
          } }
        </ix-dropdown-button>
      </ix-overflow>
    </div>
  `,
})
export default class OverflowPriorityPinned {
  readonly actions = [
    { id: 'save', label: 'Save', pinned: true },
    { id: 'edit', label: 'Edit' },
    { id: 'duplicate', label: 'Duplicate', priority: 2 },
    { id: 'archive', label: 'Archive', priority: 1 },
    { id: 'share', label: 'Share' },
  ];
  hiddenIds: string[] = [];

  get menuLabel() {
    const unit = this.hiddenIds.length === 1 ? 'item' : 'items';
    return `+${this.hiddenIds.length} ${unit}`;
  }

  onOverflowChange(event: IxOverflowCustomEvent<OverflowChangeEvent>) {
    this.hiddenIds = event.detail.hiddenIds;
  }
}
