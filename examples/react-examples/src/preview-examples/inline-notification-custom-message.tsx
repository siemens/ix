/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './inline-notification-custom-message.scoped.css';

import { IxInlineNotification } from '@siemens/ix-react';

export default () => {
  return (
    <div className="inline-notifications">
      <IxInlineNotification variant="caution" heading="Scheduled maintenance">
        The system is unavailable on{' '}
        <strong>Saturday, 02:00 to 04:00 UTC</strong>.
      </IxInlineNotification>
    </div>
  );
};
