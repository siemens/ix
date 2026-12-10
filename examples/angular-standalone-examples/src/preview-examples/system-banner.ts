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
import {
  IxApplication,
  IxApplicationHeader,
  IxContent,
  IxContentHeader,
  IxMenu,
  IxMenuItem,
  IxSystemBanner,
} from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [
    IxApplication,
    IxApplicationHeader,
    IxContent,
    IxContentHeader,
    IxMenu,
    IxMenuItem,
    IxSystemBanner,
  ],
  template: `
    <ix-application>
      <ix-system-banner
        slot="banner"
        variant="warning"
        message="Scheduled maintenance on Saturday from 22:00 to 23:00 UTC. Some services may be unavailable."
        [action]="action"
        dismissible
        (actionClick)="onActionClick($event)"
      ></ix-system-banner>

      <ix-application-header name="My Application">
        <div class="placeholder-logo" slot="logo"></div>
      </ix-application-header>

      <ix-menu>
        <ix-menu-item>Item 1</ix-menu-item>
        <ix-menu-item>Item 2</ix-menu-item>
      </ix-menu>

      <ix-content>
        <ix-content-header slot="header" headerTitle="My Content Page">
        </ix-content-header>
      </ix-content>
    </ix-application>
  `,
})
export default class SystemBanner {
  action: SystemBannerAction = { id: 'details', label: 'Details' };

  onActionClick(event: CustomEvent<SystemBannerAction>) {
    console.log('Action clicked:', event.detail.id);
  }
}
