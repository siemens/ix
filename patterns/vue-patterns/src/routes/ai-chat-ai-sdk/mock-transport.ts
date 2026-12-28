/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ChatTransport, UIMessage, UIMessageChunk } from 'ai';

export type ToolName = 'searchLog' | 'readFile' | 'calculate';

type ToolInput = { query: string };
type ToolOutput = { label: string; text: string };

export type ChatMessage = UIMessage<
  { summary?: string; durationMs?: number },
  { followups: string[] },
  Record<ToolName, { input: ToolInput; output: ToolOutput }>
>;

type Script = {
  summary: string;
  reasoning: string;
  tools: {
    name: ToolName;
    title: string;
    input: ToolInput;
    output: ToolOutput | { error: string };
  }[];
  sources: { id: string; title: string; url?: string; filename?: string }[];
  markdown: string;
  followUps: string[];
  failsAfterAnswer?: boolean;
};

const sources: Script['sources'] = [
  {
    id: 'manual',
    title: 'Bearing maintenance guide',
    url: 'https://ix.siemens.io',
  },
  {
    id: 'telemetry',
    title: 'Line 7 telemetry',
    filename: 'line7_telemetry.csv',
  },
];

const alarms: Script = {
  summary: 'Analyzed the open alarms',
  reasoning:
    'The question is about alarms of line 7. I search the alarm log first and check the shift report for notes.',
  tools: [
    {
      name: 'searchLog',
      title: 'Searching the alarm log',
      input: { query: 'Open alarms of line 7 in the last 24 hours' },
      output: {
        label: 'Searched the alarm log',
        text: 'Found 5 open alarms on 3 assets.',
      },
    },
    {
      name: 'readFile',
      title: 'Reading shift_report.pdf',
      input: { query: 'shift_report.pdf' },
      output: { error: 'The file is password protected.' },
    },
  ],
  sources,
  markdown: [
    '## Open alarms on line 7',
    '',
    'There are **5 open alarms** on 3 assets. Press 13 needs attention first.[^telemetry]',
    '',
    '| Asset | Alarm | Severity | Since |',
    '| :---- | :---- | :------- | ----: |',
    '| Press 13 | Hydraulic pressure low | High | 06:12 |',
    '| Press 13 | Oil temperature high | Medium | 06:40 |',
    '| Conveyor 4 | Belt slip detected | Medium | 07:05 |',
    '| Robot 2 | Gripper torque warning | Low | 07:30 |',
    '| Robot 2 | Cycle time deviation | Low | 08:15 |',
    '',
    ':::callout{type=danger heading="Press 13"}',
    'Hydraulic pressure dropped below 180 bar twice in the last hour. Stop the press if it drops below 160 bar.',
    ':::',
    '',
    '### Recommended order',
    '',
    '1. Inspect the hydraulic unit of **press 13**.[^manual]',
    '2. Re-tension the belt of *conveyor 4* during the next break.',
    '3. Recalibrate the gripper of robot 2 at the end of the shift.',
    '',
    '> The shift report could not be read, so the notes of the last shift are not included.',
    '',
    '::button[Create work order]{variant=primary icon=add action=create-work-order}',
  ].join('\n'),
  followUps: [
    'Create a work order for press 13',
    'Which assets need maintenance first?',
    'Draft a status update for the plant manager',
  ],
};

const maintenance: Script = {
  summary: 'Prioritized the maintenance plans',
  reasoning:
    'I compare the remaining useful life of all assets on line 7 and sort them by urgency.',
  tools: [
    {
      name: 'searchLog',
      title: 'Searching the maintenance plans',
      input: { query: 'Assets of line 7 with due or overdue maintenance' },
      output: {
        label: 'Searched the maintenance plans',
        text: 'Found 3 assets with due maintenance.',
      },
    },
    {
      name: 'calculate',
      title: 'Calculating the remaining useful life',
      input: { query: 'Average wear of 0.8 % per day' },
      output: {
        label: 'Calculated the remaining useful life',
        text: 'Press 13: 6 days, compressor C-12: 18 days, pump P-102: 41 days',
      },
    },
  ],
  sources,
  markdown: [
    '## Maintenance priorities',
    '',
    'Based on the remaining useful life, service the assets in this order:[^manual]',
    '',
    '1. **Press 13** :pill[6 days]{variant=alarm icon=error}',
    '   Replace the hydraulic seals and check the pressure accumulator.',
    '2. **Compressor C-12** :pill[18 days]{variant=warning icon=warning}',
    '   Vibration increased by 12 % in the last week.[^telemetry]',
    '3. **Pump P-102** :pill[41 days]{variant=success icon=success}',
    '   No action needed before the next regular service.',
    '',
    '### Checklist for press 13',
    '',
    '- [x] Order hydraulic seals',
    '- [x] Book the service technician',
    '- [ ] Plan the downtime with production',
    '',
    ':::callout{type=tip heading="Recommendation"}',
    'Combine the service of press 13 with the tool change on Thursday to save one hour of downtime.',
    ':::',
    '',
    ':button[Create work order]{variant=primary icon=add action=create-work-order}',
  ].join('\n'),
  followUps: [
    'Create a work order for press 13',
    'Summarize the open alarms',
    'Draft a status update for the plant manager',
  ],
};

const status: Script = {
  summary: 'Drafted the status update',
  reasoning: 'I read the KPI dashboard and summarize the highlights.',
  tools: [
    {
      name: 'searchLog',
      title: 'Reading the KPI dashboard',
      input: { query: 'KPI dashboard of line 7, current week' },
      output: {
        label: 'Read the KPI dashboard',
        text: 'OEE 84 %, scrap rate 2.1 %, 2 unplanned stops',
      },
    },
  ],
  sources: sources.slice(1),
  markdown: [
    '# Status update: line 7',
    '',
    'Hello Anna, here is the status of **line 7** for this week.[^telemetry]',
    '',
    '| KPI | This week | Target |',
    '| :-- | --------: | -----: |',
    '| OEE | 84 % | 85 % |',
    '| Scrap rate | 2.1 % | 2.5 % |',
    '| Unplanned stops | 2 | 0 |',
    '',
    '## Highlights',
    '',
    '- The scrap rate is below the target for the *third week* in a row',
    '- Press 13 had two unplanned stops because of low hydraulic pressure',
    '',
    '> The line is stable. Press 13 is the only open topic.',
  ].join('\n'),
  followUps: [
    'Summarize the open alarms',
    'Which assets need maintenance first?',
    'Create a work order for press 13',
  ],
};

const failure: Script = {
  summary: 'Could not finish the request',
  reasoning: 'I summarize the alarms of line 7.',
  tools: [],
  sources: [],
  markdown: 'There are 5 open alarms on line 7, but the',
  followUps: [],
  failsAfterAnswer: true,
};

function pickScript(prompt: string) {
  if (/fail|error/i.test(prompt)) {
    return failure;
  }
  if (/alarm/i.test(prompt)) {
    return alarms;
  }
  if (/maint|service|work order|spare/i.test(prompt)) {
    return maintenance;
  }
  return status;
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

type Step = { delay: number; chunk: UIMessageChunk };

function toSteps(script: Script) {
  const steps: Step[] = [];
  const add = (chunk: UIMessageChunk, delay = 0) =>
    steps.push({ delay, chunk });

  add({ type: 'start', messageMetadata: { summary: script.summary } });
  add({ type: 'start-step' });

  add({ type: 'reasoning-start', id: 'reasoning' }, 400);
  for (const word of script.reasoning.match(/\S+\s*/g) ?? []) {
    add({ type: 'reasoning-delta', id: 'reasoning', delta: word }, 30);
  }
  add({ type: 'reasoning-end', id: 'reasoning' });

  script.tools.forEach(({ name, title, input, output }, index) => {
    const toolCallId = `${name}-${index}`;
    add({ type: 'tool-input-start', toolCallId, toolName: name, title }, 200);
    add({
      type: 'tool-input-available',
      toolCallId,
      toolName: name,
      input,
      title,
    });
    add(
      'error' in output
        ? { type: 'tool-output-error', toolCallId, errorText: output.error }
        : { type: 'tool-output-available', toolCallId, output },
      1000
    );
  });

  for (const { id, title, url, filename } of script.sources) {
    add(
      url
        ? { type: 'source-url', sourceId: id, url, title }
        : {
            type: 'source-document',
            sourceId: id,
            mediaType: 'text/csv',
            title,
            filename,
          },
      100
    );
  }

  add({ type: 'text-start', id: 'answer' }, 300);
  for (const token of script.markdown.match(/\s*\S+/g) ?? []) {
    add({ type: 'text-delta', id: 'answer', delta: token }, 15);
  }
  add({ type: 'text-end', id: 'answer' });

  if (script.failsAfterAnswer) {
    add(
      { type: 'error', errorText: 'The alarm service did not respond.' },
      300
    );
    return steps;
  }

  add({ type: 'data-followups', data: script.followUps });
  add({ type: 'finish-step' });
  add({ type: 'finish' });
  return steps;
}

function lastUserText(messages: ChatMessage[]) {
  const [user] = messages.filter(({ role }) => role === 'user').slice(-1);
  return user?.parts.find((part) => part.type === 'text')?.text ?? '';
}

// Swap this transport for `new DefaultChatTransport({ api: '/api/chat' })`
// to connect a real backend. The UI does not need any other change.
export function createMockTransport(): ChatTransport<ChatMessage> {
  return {
    async sendMessages({ messages, abortSignal }) {
      const steps = toSteps(pickScript(lastUserText(messages)));
      const startedAt = performance.now();
      let index = 0;

      return new ReadableStream<UIMessageChunk>({
        async pull(controller) {
          const step = steps[index++];

          if (!step) {
            controller.close();
            return;
          }

          await wait(step.delay, abortSignal);

          if (abortSignal?.aborted) {
            controller.enqueue({ type: 'abort' });
            controller.close();
            return;
          }

          const { chunk } = step;
          controller.enqueue(
            chunk.type === 'finish'
              ? {
                  ...chunk,
                  messageMetadata: {
                    durationMs: performance.now() - startedAt,
                  },
                }
              : chunk
          );
        },
      });
    },
    async reconnectToStream() {
      return null;
    },
  };
}
