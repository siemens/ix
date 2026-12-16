/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  IxSplitLayout,
  IxSplitLayoutPane,
  IxTypography,
} from '@siemens/ix-react';

export default () => {
  return (
    <IxSplitLayout style={{ height: '20rem' }}>
      <IxSplitLayoutPane size="25%" minSize="10rem" collapsible>
        <div style={{ padding: '1rem' }}>
          <IxTypography format="h4">Navigation</IxTypography>
        </div>
      </IxSplitLayoutPane>
      <IxSplitLayoutPane>
        <div style={{ padding: '1rem' }}>
          <IxTypography format="h4">Content</IxTypography>
        </div>
      </IxSplitLayoutPane>
      <IxSplitLayoutPane size="15rem" maxSize="25rem" disableScrolling>
        <div style={{ padding: '1rem' }}>
          <IxTypography format="h4">Details</IxTypography>
        </div>
      </IxSplitLayoutPane>
    </IxSplitLayout>
  );
};
