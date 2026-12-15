/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './inline-notification-dismissible.scoped.css';

import { IxButton, IxInlineNotification } from '@siemens/ix-react';
import { useEffect, useRef, useState } from 'react';

export default () => {
  const [visible, setVisible] = useState(true);
  const showButton = useRef<HTMLIxButtonElement>(null);

  useEffect(() => {
    // The close button is gone, so focus a nearby element.
    if (!visible) {
      // ix-button delegates focus, which needs its first render.
      showButton.current?.componentOnReady().then((button) => button.focus());
    }
  }, [visible]);

  return (
    <div className="inline-notifications">
      {visible ? (
        <IxInlineNotification
          variant="success"
          message="Configuration saved."
          dismissible
          onCloseAnimationCompleted={() => setVisible(false)}
        ></IxInlineNotification>
      ) : (
        <IxButton ref={showButton} onClick={() => setVisible(true)}>
          Show notification
        </IxButton>
      )}
    </div>
  );
};
