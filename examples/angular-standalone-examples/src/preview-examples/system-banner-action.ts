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
import { IxSystemBanner } from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxSystemBanner],
  template: `
    <div class="system-banners">
      <ix-system-banner
        variant="information"
        message="A new version is available."
        [action]="updateAction"
        (actionClick)="onActionClick($event)"
      ></ix-system-banner>
      <ix-system-banner
        variant="warning"
        message="Your license expires in 14 days."
        [action]="licenseAction"
        (actionClick)="onActionClick($event)"
      ></ix-system-banner>
    </div>
  `,
  styleUrls: ['./system-banner-action.css'],
})
export default class SystemBannerActionExample {
  updateAction: SystemBannerAction = { id: 'update', label: 'Update now' };

  // An action with href renders as a link.
  licenseAction: SystemBannerAction = {
    id: 'renew',
    label: 'Renew license',
    href: 'https://ix.siemens.io',
    target: '_blank',
  };

  onActionClick(event: CustomEvent<SystemBannerAction>) {
    console.log('Action clicked:', event.detail.id);
  }
}
