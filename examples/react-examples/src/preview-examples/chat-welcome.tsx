/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import './chat-welcome.scoped.css';

import { iconRefresh } from '@siemens/ix-icons/icons';
import {
  IxButton,
  IxChat,
  IxChatInput,
  IxChatUserMessage,
} from '@siemens/ix-react';
import { useState } from 'react';

const prompts = [
  'Summarize the open alarms',
  'Which assets need maintenance first?',
  'Draft a status update for the plant manager',
];

export default () => {
  const [messages, setMessages] = useState<string[]>([]);

  return (
    <IxChat className="chat-example__chat" style={{ height: '30rem' }}>
      <div slot="welcome-header" className="welcome-header">
        <h2>How can I help you today?</h2>
        <p>Choose a suggested prompt below or type your own to begin.</p>
      </div>
      <div slot="welcome-content" className="welcome-prompts">
        {prompts.map((prompt) => (
          <IxButton
            key={prompt}
            variant="secondary"
            alignment="start"
            onClick={() => setMessages((current) => [...current, prompt])}
          >
            {prompt}
          </IxButton>
        ))}
      </div>
      <IxButton slot="welcome-action" variant="tertiary" icon={iconRefresh}>
        Refresh prompts
      </IxButton>
      {messages.map((message, index) => (
        <IxChatUserMessage key={index} message={message}></IxChatUserMessage>
      ))}
      <IxChatInput slot="prompt"></IxChatInput>
    </IxChat>
  );
};
