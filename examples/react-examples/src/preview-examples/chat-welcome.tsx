/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ChatPromptSuggestion } from '@siemens/ix';
import {
  IxChat,
  IxChatInput,
  IxChatUserMessage,
  IxChatWelcome,
} from '@siemens/ix-react';
import { useState } from 'react';

const suggestions: ChatPromptSuggestion[] = [
  { label: 'Summarize the open alarms' },
  { label: 'Which assets need maintenance first?' },
  {
    label: 'Draft a status update',
    prompt: 'Draft a status update for the plant manager',
  },
];

export default () => {
  const [messages, setMessages] = useState<string[]>([]);

  return (
    <IxChat className="chat-example__chat" style={{ height: '30rem' }}>
      <IxChatWelcome
        slot="welcome"
        heading="How can I help you today?"
        promptSuggestions={suggestions}
        onSuggestionSelect={({ detail }) =>
          setMessages((current) => [...current, detail.prompt ?? detail.label])
        }
      >
        <p>
          Ask about asset status, alarms or maintenance plans, or start with one
          of the suggestions below.
        </p>
      </IxChatWelcome>
      {messages.map((message, index) => (
        <IxChatUserMessage key={index} message={message}></IxChatUserMessage>
      ))}
      <IxChatInput slot="prompt"></IxChatInput>
    </IxChat>
  );
};
