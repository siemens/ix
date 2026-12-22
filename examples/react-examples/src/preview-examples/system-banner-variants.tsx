/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './system-banner-variants.scoped.css';

import { IxSystemBanner } from '@siemens/ix-react';

export default () => {
  return (
    <div className="system-banners">
      <IxSystemBanner
        variant="information"
        message="A new version is available."
        hasIcon
      ></IxSystemBanner>
      <IxSystemBanner
        variant="success"
        message="The connection was restored."
        hasIcon
      ></IxSystemBanner>
      <IxSystemBanner
        variant="warning"
        message="Some services respond slowly."
        hasIcon
      ></IxSystemBanner>
      <IxSystemBanner
        variant="caution"
        message="Scheduled maintenance on Saturday from 22:00 to 23:00 UTC."
        hasIcon
      ></IxSystemBanner>
      <IxSystemBanner
        variant="danger"
        message="The connection to the server was lost."
        hasIcon
      ></IxSystemBanner>
      <IxSystemBanner
        variant="critical"
        message="The plant is in emergency stop."
        hasIcon
      ></IxSystemBanner>
      <IxSystemBanner
        variant="error"
        message="Changes could not be synchronized."
        hasIcon
      ></IxSystemBanner>
    </div>
  );
};
