/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  IxPane,
  IxPaneLayout,
  IxSplitLayout,
  IxTypography,
} from '@siemens/ix-react';

export default () => {
  return (
    <IxPaneLayout variant="inline" layout="full-vertical">
      <IxPane heading="Navigation" slot="left" size="240px" resizable expanded>
        <p>Drag the edge of the pane to resize it.</p>
      </IxPane>
      <IxPane heading="Details" slot="right" size="240px" resizable expanded>
        <p>Drag the edge of the pane to resize it.</p>
      </IxPane>

      <IxSplitLayout orientation="vertical" variant="line">
        <div style={{ padding: '1rem' }}>
          <IxTypography format="h4">Editor</IxTypography>
        </div>
        <div style={{ padding: '1rem' }}>
          <IxTypography format="h4">Console</IxTypography>
        </div>
      </IxSplitLayout>
    </IxPaneLayout>
  );
};
