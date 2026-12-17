/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { useChat } from '@ai-sdk/react';
import type { MarkdownAction, MarkdownOptions } from '@siemens/ix';
import { createHighlightJs } from '@siemens/ix/code-highlight';
import { addIcons } from '@siemens/ix-icons';
import {
  iconAdd,
  iconAttach,
  iconCopy,
  iconError,
  iconInfo,
  iconRefresh,
  iconShare,
  iconSuccess,
  iconTrend,
  iconWarning,
} from '@siemens/ix-icons/icons';
import {
  IxButton,
  IxChat,
  IxChatActivityTrace,
  IxChatAiMessage,
  IxChatAttachment,
  IxChatInput,
  IxChatSourceChip,
  IxChatTraceItem,
  IxChatUserMessage,
  IxIconButton,
  IxMarkdown,
  IxMessageBar,
  IxTypography,
} from '@siemens/ix-react';
import { useState } from 'react';
import './ai-chat-ai-sdk.css';
import { createMockTransport } from './mock-transport';
import type { ChatMessage } from './mock-transport';
import {
  getFileIcon,
  getFiles,
  getFollowUps,
  getSources,
  getText,
  getTraceLabel,
  getTraceSteps,
} from './message-parts';

// Icons referenced by name in markdown directives (e.g. `icon=add`) must be registered.
addIcons({
  iconAdd,
  iconError,
  iconInfo,
  iconShare,
  iconSuccess,
  iconTrend,
  iconWarning,
});

const markdownOptions: MarkdownOptions = { highlight: createHighlightJs() };

const transport = createMockTransport();

const welcomePrompts = [
  'Summarize the open alarms',
  'Which assets need maintenance first?',
  'Draft a status update for the plant manager',
  'Simulate a failed request',
];

const markdownActionPrompts: Record<string, string> = {
  'create-work-order': 'Create a work order for press 13',
};

const mockFiles = [
  { filename: 'shift_report.pdf', mediaType: 'application/pdf' },
  { filename: 'vibration_trend.csv', mediaType: 'text/csv' },
  { filename: 'press_13.jpg', mediaType: 'image/jpeg' },
];

export default function AiChatAiSdk() {
  const { messages, status, error, sendMessage, regenerate, stop } =
    useChat<ChatMessage>({ transport });
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<typeof mockFiles>([]);

  const busy = status === 'submitted' || status === 'streaming';
  const lastMessage = messages.at(-1);
  const followUps =
    !busy && lastMessage?.role === 'assistant' ? getFollowUps(lastMessage) : [];

  const send = (text: string) => {
    if (!text.trim() || busy) {
      return;
    }

    sendMessage({
      text,
      files: attachments.map(({ filename, mediaType }) => ({
        type: 'file',
        filename,
        mediaType,
        url: `data:${mediaType};base64,`,
      })),
    });
    setAttachments([]);
    setDraft('');
  };

  const handleMarkdownAction = ({ detail }: CustomEvent<MarkdownAction>) => {
    const prompt = markdownActionPrompts[detail.name];
    if (prompt) {
      send(prompt);
    }
  };

  return (
    <IxChat style={{ height: '36rem' }}>
      <div slot="welcome-header">
        <h2 className="chat-welcome__greeting">
          Hello, Jennie.
          <br />
          How can I help you today?
        </h2>
        <IxTypography format="body" textColor="secondary">
          Choose a suggested prompt below or type your own to begin. The Vercel
          AI SDK manages the conversation, the answers are mocked in the
          transport.
        </IxTypography>
      </div>
      <div slot="welcome-content" className="chat-welcome__prompts">
        {welcomePrompts.map((prompt) => (
          <IxButton
            key={prompt}
            variant="secondary"
            alignment="start"
            onClick={() => send(prompt)}
          >
            {prompt}
          </IxButton>
        ))}
      </div>

      {messages.map((message, index) => {
        if (message.role === 'user') {
          return (
            <IxChatUserMessage key={message.id} message={getText(message)}>
              {getFiles(message).map(({ name, icon }, fileIndex) => (
                <IxChatAttachment
                  key={fileIndex}
                  slot="attachments"
                  fileName={name}
                  icon={icon}
                  hideRemoveButton
                ></IxChatAttachment>
              ))}
            </IxChatUserMessage>
          );
        }

        const active = busy && index === messages.length - 1;
        const steps = getTraceSteps(message, active);
        const text = getText(message);
        const sources = getSources(message);

        return (
          <IxChatAiMessage key={message.id}>
            {steps.length > 0 && (
              <IxChatActivityTrace
                slot="trace"
                label={getTraceLabel(message, steps.length)}
              >
                {steps.map((step, stepIndex) => (
                  <IxChatTraceItem
                    key={stepIndex}
                    label={step.label}
                    icon={step.icon}
                    state={step.state}
                  >
                    {(step.input || step.output) && (
                      <div className="trace-detail">
                        {step.input && <p>{step.input}</p>}
                        {step.output && <p>{step.output}</p>}
                      </div>
                    )}
                  </IxChatTraceItem>
                ))}
              </IxChatActivityTrace>
            )}

            {text && (
              <IxMarkdown
                markdown={text}
                streaming={active && status === 'streaming'}
                sources={sources}
                options={markdownOptions}
                onActionClick={handleMarkdownAction}
              ></IxMarkdown>
            )}

            {!active && (
              <>
                <IxIconButton
                  slot="actions"
                  aria-label="Copy"
                  icon={iconCopy}
                  size="24"
                  variant="subtle-tertiary"
                  onClick={() => navigator.clipboard?.writeText(text)}
                ></IxIconButton>
                <IxIconButton
                  slot="actions"
                  aria-label="Regenerate"
                  icon={iconRefresh}
                  size="24"
                  variant="subtle-tertiary"
                  onClick={() => regenerate({ messageId: message.id })}
                ></IxIconButton>
                {sources.length > 0 && (
                  <IxChatSourceChip
                    slot="sources"
                    sources={sources}
                  ></IxChatSourceChip>
                )}
              </>
            )}
          </IxChatAiMessage>
        );
      })}

      {error && (
        <IxMessageBar type="danger" persistent>
          {error.message}
          <IxButton variant="tertiary" onClick={() => regenerate()}>
            Retry
          </IxButton>
        </IxMessageBar>
      )}

      <IxChatInput
        slot="prompt"
        placeholder="Ask about alarms, maintenance or the line status..."
        characterLimit={500}
        interruptible
        state={busy ? 'processing' : 'input'}
        value={draft}
        onValueChange={({ detail }) => setDraft(detail)}
        onPromptSubmit={({ detail }) => send(detail)}
        onPromptInterrupt={() => stop()}
      >
        {attachments.map(({ filename, mediaType }, index) => (
          <IxChatAttachment
            key={index}
            slot="attachments"
            fileName={filename}
            icon={getFileIcon(mediaType)}
            onRemoveClick={() =>
              setAttachments((current) => current.filter((_, i) => i !== index))
            }
          ></IxChatAttachment>
        ))}
        <IxIconButton
          slot="start"
          aria-label="Attach file"
          icon={iconAttach}
          size="24"
          variant="subtle-tertiary"
          onClick={() =>
            setAttachments((current) => [
              ...current,
              mockFiles[current.length % mockFiles.length],
            ])
          }
        ></IxIconButton>

        {followUps.map((prompt) => (
          <IxButton
            key={prompt}
            slot="follow-up"
            variant="secondary"
            onClick={() => send(prompt)}
          >
            {prompt}
          </IxButton>
        ))}
      </IxChatInput>
    </IxChat>
  );
}
