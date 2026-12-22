/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './inline-notification-variants.scoped.css';

import { IxInlineNotification } from '@siemens/ix-react';

export default () => {
  return (
    <div className="inline-notifications">
      <IxInlineNotification
        variant="information"
        message="A new firmware version is available."
      ></IxInlineNotification>
      <IxInlineNotification
        variant="success"
        message="Configuration saved."
      ></IxInlineNotification>
      <IxInlineNotification
        variant="warning"
        message="Sensor S-12 reports values outside the expected range."
      ></IxInlineNotification>
      <IxInlineNotification
        variant="caution"
        message="Maintenance is due in 3 days."
      ></IxInlineNotification>
      <IxInlineNotification
        variant="danger"
        message="Connection to the controller was lost."
      ></IxInlineNotification>
      <IxInlineNotification
        variant="critical"
        message="Temperature exceeds the safety limit."
      ></IxInlineNotification>
      <IxInlineNotification
        variant="error"
        message="The report could not be generated."
      ></IxInlineNotification>
    </div>
  );
};
