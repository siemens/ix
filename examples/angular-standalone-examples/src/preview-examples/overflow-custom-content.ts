/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import { Component } from '@angular/core';
import type { IxOverflowCustomEvent, OverflowChangeEvent } from '@siemens/ix';
import {
  IxChip,
  IxDropdownButton,
  IxDropdownItem,
  IxOverflow,
  IxOverflowItem,
} from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [
    IxChip,
    IxDropdownButton,
    IxDropdownItem,
    IxOverflow,
    IxOverflowItem,
  ],
  template: `
    <div
      style="width: 420px; max-width: 100%; resize: horizontal; overflow: auto"
    >
      <ix-overflow
        aria-label="Active filters"
        (overflowChange)="onOverflowChange($event)"
      >
        <span>Filters:</span>
        @for (filter of filters; track filter.id) {
        <ix-overflow-item [itemId]="filter.id">
          <ix-chip>{{ filter.label }}</ix-chip>
        </ix-overflow-item>
        }
        <ix-dropdown-button
          slot="overflow-menu"
          variant="secondary"
          [label]="menuLabel"
          [ariaLabelDropdownButton]="menuLabel + ', more filters'"
        >
          @for (filter of filters; track filter.id) { @if
          (hiddenIds.includes(filter.id)) {
          <ix-dropdown-item [label]="filter.label"></ix-dropdown-item>
          } }
        </ix-dropdown-button>
      </ix-overflow>
    </div>
  `,
})
export default class OverflowCustomContent {
  readonly filters = [
    { id: 'status', label: 'Status: Open' },
    { id: 'owner', label: 'Owner: Alex' },
    { id: 'priority', label: 'Priority: High' },
    { id: 'label', label: 'Label: Urgent' },
  ];
  hiddenIds: string[] = [];

  get menuLabel() {
    const unit = this.hiddenIds.length === 1 ? 'filter' : 'filters';
    return `+${this.hiddenIds.length} ${unit}`;
  }

  onOverflowChange(event: IxOverflowCustomEvent<OverflowChangeEvent>) {
    this.hiddenIds = event.detail.hiddenIds;
  }
}
