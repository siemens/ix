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
      <ix-inline-notification variant="caution" heading="Scheduled maintenance">
        The system is unavailable on
        <strong>Saturday, 02:00 to 04:00 UTC</strong>.
      </ix-inline-notification>
    </div>
  `,
  styleUrls: ['./inline-notification-custom-message.css'],
})
export default class InlineNotificationCustomMessage {}
