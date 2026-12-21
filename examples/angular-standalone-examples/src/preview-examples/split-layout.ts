/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import { IxSplitLayout, IxTypography } from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxSplitLayout, IxTypography],
  template: `
    <ix-split-layout style="height: 20rem">
      <div style="padding: 1rem">
        <ix-typography format="h4">Navigation</ix-typography>
      </div>
      <div style="padding: 1rem">
        <ix-typography format="h4">Content</ix-typography>
      </div>
      <div style="padding: 1rem">
        <ix-typography format="h4">Details</ix-typography>
      </div>
    </ix-split-layout>
  `,
})
export default class SplitLayout {}
