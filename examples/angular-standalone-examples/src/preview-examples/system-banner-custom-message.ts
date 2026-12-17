/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import { IxSystemBanner } from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [IxSystemBanner],
  template: `
    <div class="system-banners">
      <ix-system-banner variant="caution">
        The system is unavailable on
        <strong>Saturday, 22:00 to 23:00 UTC</strong>.
      </ix-system-banner>
    </div>
  `,
  styleUrls: ['./system-banner-custom-message.css'],
})
export default class SystemBannerCustomMessage {}
