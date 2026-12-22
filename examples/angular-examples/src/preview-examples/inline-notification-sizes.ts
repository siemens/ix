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
  templateUrl: './inline-notification-sizes.html',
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
