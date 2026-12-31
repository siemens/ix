/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './system-banner-action.scoped.css';

import type { SystemBannerAction } from '@siemens/ix';
import { IxSystemBanner } from '@siemens/ix-react';

export default () => {
  const onActionClick = (event: CustomEvent<SystemBannerAction>) => {
    console.log('Action clicked:', event.detail.id);
  };

  return (
    <div className="system-banners">
      <IxSystemBanner
        variant="information"
        message="A new version is available."
        action={{ id: 'update', label: 'Update now' }}
        onActionClick={onActionClick}
      ></IxSystemBanner>
      <IxSystemBanner
        variant="warning"
        message="Your license expires in 14 days."
        action={{
          id: 'renew',
          label: 'Renew license',
          href: 'https://ix.siemens.io',
          target: '_blank',
        }}
        onActionClick={onActionClick}
      ></IxSystemBanner>
    </div>
  );
};
