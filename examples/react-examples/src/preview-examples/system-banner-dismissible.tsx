/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './system-banner-dismissible.scoped.css';

import {
  IxApplication,
  IxApplicationHeader,
  IxButton,
  IxContent,
  IxContentHeader,
  IxMenu,
  IxMenuItem,
  IxSystemBanner,
} from '@siemens/ix-react';
import { useState } from 'react';

export default () => {
  // ix-application moves focus from the close button to the main content.
  const [visible, setVisible] = useState(true);

  return (
    <IxApplication>
      {visible && (
        <IxSystemBanner
          slot="banner"
          variant="danger"
          message="The connection to the server was lost. Changes are saved locally."
          dismissible
          onCloseAnimationCompleted={() => setVisible(false)}
        ></IxSystemBanner>
      )}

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
        <div className="content">
          {!visible && (
            <IxButton onClick={() => setVisible(true)}>Show banner</IxButton>
          )}
        </div>
      </IxContent>
    </IxApplication>
  );
};
