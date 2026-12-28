/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { booleanAttribute, Component, input, signal } from '@angular/core';
import { IxIcon, IxTypography } from '@siemens/ix-angular/standalone';

let sectionCount = 0;

@Component({
  selector: 'app-trace-section',
  imports: [IxIcon, IxTypography],
  styleUrl: './trace-section.css',
  template: `
    @if (collapsible()) {
    <button
      type="button"
      class="heading toggle"
      [attr.aria-expanded]="expanded()"
      [attr.aria-controls]="contentId"
      (click)="expanded.set(!expanded())"
    >
      <ix-icon
        class="chevron"
        [class.expanded]="expanded()"
        name="chevron-right-small"
        size="16"
        aria-hidden="true"
      ></ix-icon>
      <ix-typography format="h6">{{ heading() }}</ix-typography>
    </button>
    } @else {
    <ix-typography format="h6" class="heading">{{ heading() }}</ix-typography>
    }
    <div [id]="contentId" class="content" [hidden]="collapsible() && !expanded()">
      <ng-content></ng-content>
    </div>
  `,
})
export class TraceSection {
  readonly heading = input.required<string>();
  readonly collapsible = input(false, { transform: booleanAttribute });

  readonly contentId = `trace-section-content-${++sectionCount}`;
  readonly expanded = signal(false);
}
