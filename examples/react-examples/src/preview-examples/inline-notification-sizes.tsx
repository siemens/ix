/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './inline-notification-sizes.scoped.css';

import { IxInlineNotification } from '@siemens/ix-react';

export default () => {
  return (
    <div className="inline-notifications">
      <IxInlineNotification
        variant="information"
        heading="Update available"
        message="Firmware 2.4 is ready to install."
        actions={[{ id: 'install', label: 'Install' }]}
      ></IxInlineNotification>
      <IxInlineNotification
        variant="information"
        size="large"
        heading="Update available"
        message="Firmware 2.4 is ready to install. The controller restarts during the update, which takes about 5 minutes."
        actions={[
          { id: 'install', label: 'Install' },
          { id: 'later', label: 'Remind me later' },
        ]}
      ></IxInlineNotification>
    </div>
  );
};
