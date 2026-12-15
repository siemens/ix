/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './inline-notification-actions.scoped.css';

import type { InlineNotificationAction } from '@siemens/ix';
import { IxInlineNotification } from '@siemens/ix-react';

export default () => {
  const onActionClick = (event: CustomEvent<InlineNotificationAction>) => {
    console.log('Action clicked:', event.detail.id);
  };

  return (
    <div className="inline-notifications">
      <IxInlineNotification
        variant="warning"
        message="Your license expires in 14 days."
        actions={[{ id: 'renew', label: 'Renew license' }]}
        onActionClick={onActionClick}
      ></IxInlineNotification>
      <IxInlineNotification
        variant="information"
        size="large"
        heading="Version 3.2 available"
        message="The new version improves trend charts and adds CSV export."
        actions={[
          { id: 'update', label: 'Update now' },
          {
            id: 'notes',
            label: 'Release notes',
            href: 'https://ix.siemens.io',
            target: '_blank',
          },
        ]}
        onActionClick={onActionClick}
      ></IxInlineNotification>
    </div>
  );
};
