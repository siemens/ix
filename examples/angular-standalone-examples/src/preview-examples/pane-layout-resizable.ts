/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import {
  IxPane,
  IxPaneLayout,
  IxSplitLayout,
  IxTypography,
} from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxPane, IxPaneLayout, IxSplitLayout, IxTypography],
  template: `
    <ix-pane-layout variant="inline" layout="full-vertical">
      <ix-pane
        heading="Navigation"
        slot="left"
        size="240px"
        [resizable]="true"
        [expanded]="true"
      >
        <p>Drag the edge of the pane to resize it.</p>
      </ix-pane>
      <ix-pane
        heading="Details"
        slot="right"
        size="240px"
        [resizable]="true"
        [expanded]="true"
      >
        <p>Drag the edge of the pane to resize it.</p>
      </ix-pane>

      <ix-split-layout orientation="vertical" variant="line">
        <div style="padding: 1rem">
          <ix-typography format="h4">Editor</ix-typography>
        </div>
        <div style="padding: 1rem">
          <ix-typography format="h4">Console</ix-typography>
        </div>
      </ix-split-layout>
    </ix-pane-layout>
  `,
})
export default class PaneLayoutResizable {}
