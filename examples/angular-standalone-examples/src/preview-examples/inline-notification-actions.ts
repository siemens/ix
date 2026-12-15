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
        variant="warning"
        message="Your license expires in 14 days."
        [actions]="licenseActions"
        (actionClick)="onActionClick($event)"
      ></ix-inline-notification>
      <ix-inline-notification
        variant="information"
        size="large"
        heading="Version 3.2 available"
        message="The new version improves trend charts and adds CSV export."
        [actions]="releaseActions"
        (actionClick)="onActionClick($event)"
      ></ix-inline-notification>
    </div>
  `,
  styleUrls: ['./inline-notification-actions.css'],
})
export default class InlineNotificationActions {
  licenseActions: InlineNotificationAction[] = [
    { id: 'renew', label: 'Renew license' },
  ];

  // Actions with href render as links.
  releaseActions: InlineNotificationAction[] = [
    { id: 'update', label: 'Update now' },
    {
      id: 'notes',
      label: 'Release notes',
      href: 'https://ix.siemens.io',
      target: '_blank',
    },
  ];

  onActionClick(event: CustomEvent<InlineNotificationAction>) {
    console.log('Action clicked:', event.detail.id);
  }
}
