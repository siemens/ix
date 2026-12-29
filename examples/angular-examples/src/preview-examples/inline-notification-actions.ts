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
  templateUrl: './inline-notification-actions.html',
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
