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
        [actions]="updateActions"
        dismissible
        (actionClick)="onActionClick($event)"
      ></ix-inline-notification>
      <ix-inline-notification
        variant="warning"
        message="Sensor S-12 reports values outside the expected range."
      ></ix-inline-notification>
      <ix-inline-notification
        variant="error"
        size="large"
        heading="Report could not be generated"
        message="The data source did not respond in time. Try again or check the connection settings."
        [actions]="reportActions"
        dismissible
        (actionClick)="onActionClick($event)"
      ></ix-inline-notification>
    </div>
  `,
  styleUrls: ['./inline-notification.css'],
})
export default class InlineNotification {
  updateActions: InlineNotificationAction[] = [
    { id: 'install', label: 'Install' },
  ];

  reportActions: InlineNotificationAction[] = [
    { id: 'retry', label: 'Try again' },
    { id: 'settings', label: 'Open settings' },
  ];

  onActionClick(event: CustomEvent<InlineNotificationAction>) {
    console.log('Action clicked:', event.detail.id);
  }
}
