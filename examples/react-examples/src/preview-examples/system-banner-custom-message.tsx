/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './system-banner-custom-message.scoped.css';

import { IxSystemBanner } from '@siemens/ix-react';

export default () => {
  return (
    <div className="system-banners">
      <IxSystemBanner variant="caution">
        The system is unavailable on{' '}
        <strong>Saturday, 22:00 to 23:00 UTC</strong>.
      </IxSystemBanner>
    </div>
  );
};
