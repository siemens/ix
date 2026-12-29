/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import { IxInlineNotification } from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxInlineNotification],
  template: `
    <div class="inline-notifications">
      <ix-inline-notification
        variant="information"
        message="A new firmware version is available."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="success"
        message="Configuration saved."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="warning"
        message="Sensor S-12 reports values outside the expected range."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="caution"
        message="Maintenance is due in 3 days."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="danger"
        message="Connection to the controller was lost."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="critical"
        message="Temperature exceeds the safety limit."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="error"
        message="The report could not be generated."
      ></ix-inline-notification>
    </div>
  `,
  styleUrls: ['./inline-notification-variants.css'],
})
export default class InlineNotificationVariants {}
