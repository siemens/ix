/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import type { InlineNotificationAction } from '@siemens/ix';
import { IxInlineNotification } from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxInlineNotification],
  template: `
    <div class="inline-notifications">
      <ix-inline-notification
        variant="information"
        heading="Update available"
        message="Firmware 2.4 is ready to install."
        [actions]="smallActions"
      ></ix-inline-notification>
      <ix-inline-notification
        variant="information"
        size="large"
        heading="Update available"
        message="Firmware 2.4 is ready to install. The controller restarts during the update, which takes about 5 minutes."
        [actions]="largeActions"
      ></ix-inline-notification>
    </div>
  `,
  styleUrls: ['./inline-notification-sizes.css'],
})
export default class InlineNotificationSizes {
  smallActions: InlineNotificationAction[] = [
    { id: 'install', label: 'Install' },
  ];

  largeActions: InlineNotificationAction[] = [
    { id: 'install', label: 'Install' },
    { id: 'later', label: 'Remind me later' },
  ];
}
