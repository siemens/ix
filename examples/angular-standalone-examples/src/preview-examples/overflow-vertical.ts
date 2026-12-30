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
      style="width: 120px; height: 130px; max-height: 100%; resize: vertical; overflow: auto"
    >
      <ix-overflow
        aria-label="View actions"
        orientation="vertical"
        style="height: 100%"
        (overflowChange)="onOverflowChange($event)"
      >
        @for (action of actions; track action.id) {
        <ix-overflow-item [itemId]="action.id">
          <ix-button>{{ action.label }}</ix-button>
        </ix-overflow-item>
        }
        <ix-dropdown-button
          slot="overflow-menu"
          variant="secondary"
          placement="right-start"
          [label]="menuLabel"
          [ariaLabelDropdownButton]="menuLabel + ', more view actions'"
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
export default class OverflowVertical {
  readonly actions = [
    { id: 'zoom-in', label: 'Zoom in' },
    { id: 'zoom-out', label: 'Zoom out' },
    { id: 'fit', label: 'Fit to view' },
    { id: 'reset', label: 'Reset view' },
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
