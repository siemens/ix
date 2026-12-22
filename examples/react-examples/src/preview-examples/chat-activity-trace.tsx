/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  IxChat,
  IxChatActivityTrace,
  IxChatAiMessage,
  IxChatTraceItem,
  IxPill,
  IxTypography,
} from '@siemens/ix-react';
import {
  iconCogwheel,
  iconDocument,
  iconSearch,
} from '@siemens/ix-icons/icons';
import { useState } from 'react';

export default () => {
  const [expanded, setExpanded] = useState(true);

  return (
    <IxChat className="chat-example__chat">
      <IxChatAiMessage>
        <IxChatActivityTrace
          slot="trace"
          expanded={expanded}
          onExpandedChange={(event) => setExpanded(event.detail)}
        >
          <span slot="label">Analyzed compressor data · 4 steps · 12 s</span>
          <IxChatTraceItem label="Searched maintenance logs" icon={iconSearch}>
            <div>
              <IxTypography format="h6">Asset</IxTypography>
              <IxPill variant="neutral" outline>
                Compressor C-12
              </IxPill>
            </div>
            <div>
              <IxTypography format="h6">Output</IxTypography>
              <p>Found 3 vibration alarms in the last 7 days.</p>
            </div>
          </IxChatTraceItem>
          <IxChatTraceItem label="Explored 2 files" icon={iconSearch} expanded>
            <IxChatActivityTrace>
              <IxChatTraceItem
                label="Read vibration-trend.csv"
                icon={iconDocument}
              ></IxChatTraceItem>
              <IxChatTraceItem
                label="Read alarm-history.csv"
                icon={iconDocument}
              ></IxChatTraceItem>
            </IxChatActivityTrace>
          </IxChatTraceItem>
          <IxChatTraceItem
            label="Read service-schedule.xlsx"
            icon={iconDocument}
            state="error"
          ></IxChatTraceItem>
          <IxChatTraceItem
            label="Stopped checking spare parts"
            icon={iconCogwheel}
            state="completed"
          ></IxChatTraceItem>
        </IxChatActivityTrace>
        <p>
          The compressor vibration is within the expected range. Schedule the
          next inspection during the Friday service window.
        </p>
      </IxChatAiMessage>
    </IxChat>
  );
};
