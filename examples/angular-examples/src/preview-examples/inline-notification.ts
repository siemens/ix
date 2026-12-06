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

@Component({
  standalone: false,
  selector: 'app-example',
  templateUrl: './inline-notification.html',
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
