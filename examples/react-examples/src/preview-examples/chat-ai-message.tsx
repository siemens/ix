/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ChatSource } from '@siemens/ix';
import {
  IxChat,
  IxChatAiMessage,
  IxChatSourceChip,
  IxIconButton,
} from '@siemens/ix-react';
import {
  iconCopy,
  iconRefresh,
  iconThumbDown,
  iconThumbUp,
} from '@siemens/ix-icons/icons';

const sources: ChatSource[] = [
  {
    title: 'Compressor manual',
    description: 'Section 4.2 – Vibration limits',
    url: 'https://www.siemens.com',
  },
  {
    title: 'Shift report',
    description: 'Acknowledged alarms from the last shift',
  },
];

export default () => {
  return (
    <IxChat className="chat-example__chat">
      <IxChatAiMessage>
        <h3>Recommended maintenance actions</h3>
        <p>
          The compressor is operating within the expected range. Schedule the
          next inspection during the Friday service window and keep monitoring
          the vibration trend.
        </p>
        <ul>
          <li>Review the acknowledged alarms from the last shift.</li>
          <li>
            Confirm that spare parts are available before the service window.
          </li>
          <li>Share the summary with the maintenance lead.</li>
        </ul>
        <IxIconButton
          slot="actions"
          aria-label="Copy response"
          icon={iconCopy}
          size="24"
          variant="subtle-tertiary"
        ></IxIconButton>
        <IxIconButton
          slot="actions"
          aria-label="Helpful response"
          icon={iconThumbUp}
          size="24"
          variant="subtle-tertiary"
        ></IxIconButton>
        <IxIconButton
          slot="actions"
          aria-label="Not helpful response"
          icon={iconThumbDown}
          size="24"
          variant="subtle-tertiary"
        ></IxIconButton>
        <IxIconButton
          slot="actions"
          aria-label="Regenerate response"
          icon={iconRefresh}
          size="24"
          variant="subtle-tertiary"
        ></IxIconButton>
        <IxChatSourceChip slot="sources" sources={sources}></IxChatSourceChip>
      </IxChatAiMessage>
    </IxChat>
  );
};
