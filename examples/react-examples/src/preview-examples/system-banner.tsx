/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { SystemBannerAction } from '@siemens/ix';
import {
  IxApplication,
  IxApplicationHeader,
  IxContent,
  IxContentHeader,
  IxMenu,
  IxMenuItem,
  IxSystemBanner,
} from '@siemens/ix-react';

export default () => {
  const onActionClick = (event: CustomEvent<SystemBannerAction>) => {
    console.log('Action clicked:', event.detail.id);
  };

  return (
    <IxApplication>
      <IxSystemBanner
        slot="banner"
        variant="warning"
        message="Scheduled maintenance on Saturday from 22:00 to 23:00 UTC. Some services may be unavailable."
        action={{ id: 'details', label: 'Details' }}
        dismissible
        onActionClick={onActionClick}
      ></IxSystemBanner>

      <IxApplicationHeader name="My Application">
        <div className="placeholder-logo" slot="logo"></div>
      </IxApplicationHeader>

      <IxMenu>
        <IxMenuItem>Item 1</IxMenuItem>
        <IxMenuItem>Item 2</IxMenuItem>
      </IxMenu>

      <IxContent>
        <IxContentHeader
          slot="header"
          headerTitle="My Content Page"
        ></IxContentHeader>
      </IxContent>
    </IxApplication>
  );
};
