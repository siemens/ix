/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import type { SystemBannerAction } from '@siemens/ix';

@Component({
  standalone: false,
  selector: 'app-example',
  templateUrl: './system-banner.html',
})
export default class SystemBanner {
  action: SystemBannerAction = { id: 'details', label: 'Details' };

  onActionClick(event: CustomEvent<SystemBannerAction>) {
    console.log('Action clicked:', event.detail.id);
  }
}
