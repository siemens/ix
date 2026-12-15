/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import { IxSystemBanner } from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxSystemBanner],
  template: `
    <div class="system-banners">
      <ix-system-banner
        variant="information"
        message="A new version is available."
        has-icon
      ></ix-system-banner>
      <ix-system-banner
        variant="success"
        message="The connection was restored."
        has-icon
      ></ix-system-banner>
      <ix-system-banner
        variant="warning"
        message="Some services respond slowly."
        has-icon
      ></ix-system-banner>
      <ix-system-banner
        variant="caution"
        message="Scheduled maintenance on Saturday from 22:00 to 23:00 UTC."
        has-icon
      ></ix-system-banner>
      <ix-system-banner
        variant="danger"
        message="The connection to the server was lost."
        has-icon
      ></ix-system-banner>
      <ix-system-banner
        variant="critical"
        message="The plant is in emergency stop."
        has-icon
      ></ix-system-banner>
      <ix-system-banner
        variant="error"
        message="Changes could not be synchronized."
        has-icon
      ></ix-system-banner>
    </div>
  `,
  styleUrls: ['./system-banner-variants.css'],
})
export default class SystemBannerVariants {}
