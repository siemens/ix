/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {
  ChatAttachmentStatus,
  ChatSource,
  ChatTraceItemState,
  MarkdownAction,
  MarkdownOptions,
} from '@siemens/ix';
import { createHighlightJs } from '@siemens/ix/code-highlight';
import { addIcons } from '@siemens/ix-icons';
import {
  iconAdd,
  iconAi,
  iconAttach,
  iconBulb,
  iconCalculator,
  iconChevronRightSmall,
  iconCode,
  iconCogwheel,
  iconContextMenu,
  iconCopy,
  iconDocument,
  iconError,
  iconImage,
  iconInfo,
  iconLibrary,
  iconPen,
  iconListText,
  iconMicrophone,
  iconMoreMenu,
  iconPdfDocument,
  iconRefresh,
  iconSearch,
  iconShare,
  iconSuccess,
  iconThumbDown,
  iconThumbDownFilled,
  iconThumbUp,
  iconThumbUpFilled,
  iconTrend,
  iconWarning,
} from '@siemens/ix-icons/icons';
import {
  IxButton,
  IxChat,
  IxChatActivityTrace,
  IxChatAiMessage,
  IxChatSourceChip,
  IxChatAttachment,
  IxChatInput,
  IxChatTraceItem,
  IxChatUserMessage,
  IxChip,
  IxDropdown,
  IxDropdownItem,
  IxIcon,
  IxIconButton,
  IxMarkdown,
  IxPill,
  IxTypography,
} from '@siemens/ix-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import './ai-chat.css';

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

type StepDetail = {
  input?: string;
  entities?: string[];
  code?: { code: string; language: string; filename: string };
  output?: string;
};

type Step = {
  icon: string;
  running: string;
  done: string;
  stopped: string;
  state?: ChatTraceItemState;
  detail?: StepDetail;
};

type Answer = {
  summary: string;
  steps: Step[];
  markdown: string;
  followUps: string[];
};

type SentAttachment = { fileName: string; icon: string };

type DraftAttachment = SentAttachment & {
  id: number;
  status: ChatAttachmentStatus;
};

type TraceStep = {
  icon: string;
  label: string;
  state: ChatTraceItemState;
  detail?: StepDetail;
};

type UserMessage = {
  kind: 'user';
  id: number;
  text: string;
  attachments: SentAttachment[];
};

type AiMessage = {
  kind: 'ai';
  id: number;
  prompt: string;
  steps: TraceStep[];
  summary?: string;
  summaryMeta?: string;
  expanded: boolean;
  markdown: string;
  streaming: boolean;
  status: 'running' | 'completed' | 'stopped';
  rating?: 'up' | 'down';
};

type Message = UserMessage | AiMessage;

type ChatState = 'input' | 'processing' | 'interrupting';

const messageSources: ChatSource[] = [
  {
    title: 'Bearing maintenance guide',
    description: 'Vibration limits and service intervals',
    url: 'https://ix.siemens.io',
  },
  {
    title: 'Line 3 telemetry',
    description: 'Mocked sensor data of the last 24 hours',
  },
];

type Run = {
  aiId: number;
  answer: Answer;
  plan: Step[];
  tokens: string[];
  startedAt: number;
};

const markdownOptions: MarkdownOptions = { highlight: createHighlightJs() };

const toCodeMarkdown = ({
  code,
  language,
  filename,
}: {
  code: string;
  language: string;
  filename: string;
}) => `\`\`\`${language} [${filename}]\n${code}\n\`\`\``;

const showcasePrompt = 'Show everything you can render';

const promptCategories = [
  {
    label: 'Getting started',
    prompts: [
      showcasePrompt,
      'Summarize the open alarms',
      'Which assets need maintenance first?',
      'Draft a status update for the plant manager',
      'Explain the vibration trend of press 13',
      'What changed since the last shift?',
    ],
  },
  {
    label: 'Maintenance',
    prompts: [
      'Which assets need maintenance first?',
      'Plan the next maintenance of line 3',
      'Create a work order for press 13',
      'Which spare parts are running low?',
      'Show the maintenance history of press 13',
      'Estimate the downtime of the next maintenance',
    ],
  },
  {
    label: 'Alarms',
    prompts: [
      'Summarize the open alarms',
      'Which alarms occurred most often this week?',
      'Explain the vibration alarm of press 13',
      'Which alarms can be acknowledged?',
      'Show the alarms of line 3',
      'Compare the alarms of line 2 and line 3',
    ],
  },
  {
    label: 'Reports',
    prompts: [
      'Draft a status update for the plant manager',
      'Create a weekly status report',
      'Summarize the shift report',
      'Compare the OEE of this week and last week',
      'Show the vibration trend of press 13',
      'Export the open work orders',
    ],
  },
];

const visiblePromptCount = 4;

const mockFiles = [
  { fileName: 'shift_report.pdf', icon: iconPdfDocument, fails: false },
  { fileName: 'vibration_trend.csv', icon: iconDocument, fails: false },
  { fileName: 'press_13.jpg', icon: iconImage, fails: true },
];

const markdownActionPrompts: Record<string, string> = {
  'create-work-order': 'Create a work order for press 13',
  'show-trend': 'Show the vibration trend of press 13',
  'send-update': 'Send the update to the plant manager',
};

const thinkingStep: Step = {
  icon: iconBulb,
  running: 'Thinking…',
  done: 'Planned the answer',
  stopped: 'Stopped thinking',
};

const writingStep: Step = {
  icon: iconAi,
  running: 'Writing the answer',
  done: 'Wrote the answer',
  stopped: 'Stopped writing the answer',
};

const answers: Record<
  'alarms' | 'maintenance' | 'status' | 'showcase',
  Answer
> = {
  alarms: {
    summary: 'Analyzed the open alarms',
    steps: [
      {
        icon: iconSearch,
        running: 'Searching the alarm log',
        done: 'Searched the alarm log',
        stopped: 'Stopped searching the alarm log',
        detail: {
          input: 'Open alarms of line 7 in the last 24 hours',
          entities: ['Press 13', 'Conveyor 4', 'Robot 2'],
          output: 'Found 5 open alarms on 3 assets.',
        },
      },
      {
        icon: iconPdfDocument,
        running: 'Reading shift_report.pdf',
        done: 'Could not read shift_report.pdf',
        stopped: 'Stopped reading shift_report.pdf',
        state: 'error',
        detail: {
          output:
            'The file is password protected. The answer is based on the alarm log only.',
        },
      },
    ],
    markdown: [
      '## Open alarms on line 7',
      '',
      'There are **5 open alarms** on 3 assets. Press 13 needs attention first.',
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
      '1. Inspect the hydraulic unit of **press 13**.',
      '2. Re-tension the belt of *conveyor 4* during the next break.',
      '3. Recalibrate the gripper of robot 2 at the end of the shift.',
      '',
      '> The shift report could not be read, so the notes of the last shift are not included.',
      '',
      '::button[Create work order]{variant=primary icon=add action=create-work-order}',
    ].join('\n'),
    followUps: [
      'Create a work order for press 13',
      'Who is on call for line 7?',
      'Show the vibration trend of press 13',
      'Draft a status update',
    ],
  },
  maintenance: {
    summary: 'Prioritized the maintenance plans',
    steps: [
      {
        icon: iconSearch,
        running: 'Searching the maintenance plans',
        done: 'Searched the maintenance plans',
        stopped: 'Stopped searching the maintenance plans',
        detail: {
          input: 'Assets of line 7 with due or overdue maintenance',
          entities: ['Press 13', 'Compressor C-12', 'Pump P-102'],
          output: 'Found 3 assets with due maintenance.',
        },
      },
      {
        icon: iconCalculator,
        running: 'Calculating the remaining useful life',
        done: 'Calculated the remaining useful life',
        stopped: 'Stopped calculating the remaining useful life',
        detail: {
          code: {
            code: [
              '// Average wear in percent per day',
              'const wearPerDay = 0.8;',
              '',
              'export const remainingLife = (wear: number, limit = 100) =>',
              '  Math.floor((limit - wear) / wearPerDay);',
            ].join('\n'),
            language: 'ts',
            filename: 'remaining-life.ts',
          },
          output:
            'Press 13: 6 days, compressor C-12: 18 days, pump P-102: 41 days',
        },
      },
      {
        icon: iconCogwheel,
        running: 'Checking spare parts in the ERP system',
        done: 'Skipped the spare parts check',
        stopped: 'Stopped checking spare parts',
        state: 'completed',
        detail: {
          output:
            'The ERP system did not answer within 5 s. Check the spare parts manually.',
        },
      },
    ],
    markdown: [
      '## Maintenance priorities',
      '',
      'Based on the remaining useful life, service the assets in this order:',
      '',
      '1. **Press 13** :pill[6 days]{variant=alarm icon=error}',
      '   Replace the hydraulic seals and check the pressure accumulator.',
      '2. **Compressor C-12** :pill[18 days]{variant=warning icon=warning}',
      '   Vibration increased by 12 % in the last week.',
      '3. **Pump P-102** :pill[41 days]{variant=success icon=success}',
      '   No action needed before the next regular service.',
      '',
      '### Checklist for press 13',
      '',
      '- [x] Order hydraulic seals',
      '- [x] Book the service technician',
      '- [ ] Plan the downtime with production',
      '- [ ] Update the maintenance log',
      '',
      ':::callout{type=warning heading="Spare parts not checked"}',
      'The ERP system did not answer. Check the stock of hydraulic seals before you plan the downtime.',
      ':::',
      '',
      ':::callout{type=tip heading="Recommendation"}',
      'Combine the service of press 13 with the tool change on Thursday to save one hour of downtime.',
      ':::',
      '',
      ':button[Create work order]{variant=primary icon=add action=create-work-order} :button[Show trend]{variant=secondary icon=trend action=show-trend}',
    ].join('\n'),
    followUps: [
      'Create a work order for press 13',
      'Show the spare parts of press 13',
      'Summarize the open alarms',
      'Draft a status update',
    ],
  },
  status: {
    summary: 'Drafted the status update',
    steps: [
      {
        icon: iconDocument,
        running: 'Reading the KPI dashboard',
        done: 'Read the KPI dashboard',
        stopped: 'Stopped reading the KPI dashboard',
        detail: {
          input: 'KPI dashboard of line 7, current week',
          output: 'OEE 84 %, scrap rate 2.1 %, 2 unplanned stops',
        },
      },
      {
        icon: iconListText,
        running: 'Summarizing the shift notes',
        done: 'Summarized the shift notes',
        stopped: 'Stopped summarizing the shift notes',
        detail: {
          entities: ['Early shift', 'Late shift', 'Night shift'],
          output: '3 shift notes, 2 of them mention press 13.',
        },
      },
    ],
    markdown: [
      '# Status update: line 7',
      '',
      'Hello Anna, here is the status of **line 7** for this week.',
      '',
      '## Key figures',
      '',
      '| KPI | This week | Target |',
      '| :-- | --------: | -----: |',
      '| OEE | 84 % | 85 % |',
      '| Scrap rate | 2.1 % | 2.5 % |',
      '| Unplanned stops | 2 | 0 |',
      '',
      '## Highlights',
      '',
      '- The scrap rate is below the target for the *third week* in a row :icon{name=success label="On target"}',
      '- Press 13 had two unplanned stops because of low hydraulic pressure',
      '- The new tool change procedure saves 40 minutes per change',
      '',
      '## Next steps',
      '',
      '1. Service press 13 on Thursday',
      '2. Review the tool change procedure with the late shift',
      '',
      '> The line is stable. Press 13 is the only open topic.',
      '',
      'Questions? Write to [line7@example.com](mailto:line7@example.com).',
      '',
      '::button[Send update]{variant=primary icon=share action=send-update}',
    ].join('\n'),
    followUps: [
      'Make the update shorter',
      'Add the open alarms',
      'Which assets need maintenance first?',
      'Translate the update to German',
    ],
  },
  showcase: {
    summary: 'Prepared the line 7 health report',
    steps: [
      {
        icon: iconSearch,
        running: 'Searching the line 7 telemetry',
        done: 'Searched the line 7 telemetry',
        stopped: 'Stopped searching the line 7 telemetry',
        detail: {
          input: 'Vibration and OEE of line 7 in the last 24 hours',
          entities: ['Press 13', 'Pump P-102', 'Compressor C-12', 'Robot 2'],
          output: 'Read 4 time series with 5,760 values.',
        },
      },
      {
        icon: iconCode,
        running: 'Reading check.ts',
        done: 'Read check.ts',
        stopped: 'Stopped reading check.ts',
        detail: {
          code: {
            code: [
              '// Vibration limit in mm/s',
              'const limit = 6.5;',
              '',
              'export const isCritical = (value: number) => value > limit;',
            ].join('\n'),
            language: 'ts',
            filename: 'check.ts',
          },
        },
      },
      {
        icon: iconDocument,
        running: 'Reading archive_2025.xlsx',
        done: 'Could not read archive_2025.xlsx',
        stopped: 'Stopped reading archive_2025.xlsx',
        state: 'error',
        detail: { output: 'The file format is not supported.' },
      },
      {
        icon: iconCalculator,
        running: 'Calculating the OEE',
        done: 'Calculated the OEE',
        stopped: 'Stopped calculating the OEE',
        detail: {
          input: 'Availability 92 %, performance 95 %, quality 96 %',
          output: 'OEE = 0.92 × 0.95 × 0.96 = 84 %',
        },
      },
    ],
    markdown: [
      '# Line 7 health report',
      '',
      'This is a **mocked answer**. The demo does not process your prompt, but it shows *every* element the chat can render. ~~Live data~~ Sample data is used.',
      '',
      '## Summary',
      '',
      'Line 7 runs at **84 % OEE**. Use `isCritical()` to compare vibration values with the limit of `6.5 mm/s`. :pill[2 warnings]{variant=warning icon=warning}',
      '',
      '### Assets',
      '',
      '| Asset | Status | Vibration (mm/s) | OEE |',
      '| :---- | :----- | ---------------: | --: |',
      '| Press 13 | Warning | 7.4 | 78 % |',
      '| Pump P-102 | Warning | 6.9 | 82 % |',
      '| Compressor C-12 | Normal | 3.2 | 88 % |',
      '| Robot 2 | Normal | 2.1 | 91 % |',
      '',
      '### Findings',
      '',
      '- Vibration',
      '  - Press 13 is above the limit',
      '  - Pump P-102 is close to the limit',
      '- Throughput is stable :icon{name=info label="Information"}',
      '',
      '1. Inspect press 13',
      '2. Check the bearings of pump P-102',
      '   1. Measure the temperature',
      '   2. Compare it with the last service',
      '',
      '#### Tasks',
      '',
      '- [x] Collect sensor data',
      '- [x] Calculate the OEE',
      '- [ ] Schedule the maintenance window',
      '',
      '> Vibration above the limit for more than 24 hours shortens the bearing life by up to 30 %.[^manual][^telemetry]',
      '',
      '### Check function',
      '',
      '```ts [check.ts]',
      '// Vibration limit in mm/s',
      'const limit = 6.5;',
      '',
      'export const isCritical = (value: number) => value > limit;',
      "export const label = (value: number) => (isCritical(value) ? 'critical' : 'normal');",
      '```',
      '',
      ':::callout{type=info heading="Data source"}',
      'The values come from the mocked telemetry of the last 24 hours.',
      ':::',
      '',
      ':::callout{type=success}',
      'Robot 2 and compressor C-12 run within the expected range.',
      ':::',
      '',
      ':::callout{type=warning heading="Archive not read"}',
      'archive_2025.xlsx could not be read, so the yearly comparison is missing.',
      ':::',
      '',
      ':::callout{type=danger heading="Press 13"}',
      'Plan an inspection within the next 24 hours.',
      ':::',
      '',
      '---',
      '',
      'Read more in the [iX documentation](https://ix.siemens.io) or write to [maintenance@example.com](mailto:maintenance@example.com).',
      '',
      ':button[Create work order]{variant=primary icon=add action=create-work-order} :button[Show trend]{variant=secondary icon=trend action=show-trend}',
      '',
      '[^manual]: Vibration limits and service intervals from the [bearing maintenance guide](https://ix.siemens.io).',
      '[^telemetry]: Based on mocked bearing data. Real values depend on the asset.',
    ].join('\n'),
    followUps: [
      'Which assets need maintenance first?',
      'Summarize the open alarms',
      'Draft a status update for the plant manager',
      'Explain the OEE calculation',
    ],
  },
};

// The demo never processes the prompt, it only picks a mocked answer.
const now = () => Date.now();

const elapsedSeconds = (startedAt: number) =>
  Math.max(1, Math.round((now() - startedAt) / 1000));

function pickAnswer(prompt: string) {
  if (/alarm/i.test(prompt)) {
    return answers.alarms;
  }
  if (/maint|service|inspect|work order|spare/i.test(prompt)) {
    return answers.maintenance;
  }
  if (/status|update|draft|report/i.test(prompt)) {
    return answers.status;
  }
  return answers.showcase;
}

function copyText(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

function TraceSection({
  heading,
  collapsible = false,
  children,
}: {
  heading: string;
  collapsible?: boolean;
  children: ReactNode;
}) {
  const contentId = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="trace-section">
      {collapsible ? (
        <button
          type="button"
          className="trace-section__heading trace-section__toggle"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((value) => !value)}
        >
          <IxIcon
            className={`trace-section__chevron${
              expanded ? ' trace-section__chevron--expanded' : ''
            }`}
            name={iconChevronRightSmall}
            size="16"
            aria-hidden="true"
          ></IxIcon>
          <IxTypography format="h6">{heading}</IxTypography>
        </button>
      ) : (
        <IxTypography format="h6" className="trace-section__heading">
          {heading}
        </IxTypography>
      )}
      <div
        id={contentId}
        className="trace-section__content"
        hidden={collapsible && !expanded}
      >
        {children}
      </div>
    </div>
  );
}

function TraceDetail({ detail }: { detail: StepDetail }) {
  return (
    <>
      {detail.input && (
        <TraceSection heading="Input">
          <p>{detail.input}</p>
        </TraceSection>
      )}
      {detail.entities && (
        <TraceSection heading="Entities">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
            {detail.entities.map((entity) => (
              <IxPill key={entity} variant="neutral" outline>
                {entity}
              </IxPill>
            ))}
          </div>
        </TraceSection>
      )}
      {detail.code && (
        <TraceSection heading="Code" collapsible>
          <IxMarkdown
            markdown={toCodeMarkdown(detail.code)}
            options={markdownOptions}
          ></IxMarkdown>
        </TraceSection>
      )}
      {detail.output && (
        <TraceSection heading="Output" collapsible>
          <p>{detail.output}</p>
        </TraceSection>
      )}
    </>
  );
}

export default function AiChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [chatState, setChatState] = useState<ChatState>('input');
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [followUpOffset, setFollowUpOffset] = useState(0);
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [promptOffset, setPromptOffset] = useState(0);
  const [showAllPrompts, setShowAllPrompts] = useState(false);

  const inputRef = useRef<HTMLIxChatInputElement>(null);
  const nextId = useRef(1);
  const uploadCount = useRef(0);
  const run = useRef<Run | undefined>(undefined);
  const answerTimer = useRef<number | undefined>(undefined);
  const interruptTimer = useRef<number | undefined>(undefined);
  const uploadTimers = useRef(new Set<number>());

  useEffect(() => {
    const uploads = uploadTimers.current;
    return () => {
      window.clearTimeout(answerTimer.current);
      window.clearTimeout(interruptTimer.current);
      uploads.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const updateAi = (id: number, update: (ai: AiMessage) => AiMessage) =>
    setMessages((current) =>
      current.map((message) =>
        message.kind === 'ai' && message.id === id ? update(message) : message
      )
    );

  const updateStep = (id: number, index: number, step: Partial<TraceStep>) =>
    updateAi(id, (ai) => ({
      ...ai,
      steps: ai.steps.map((current, i) =>
        i === index ? { ...current, ...step } : current
      ),
    }));

  const showFollowUps = (prompts: string[]) => {
    setFollowUps(prompts);
    setFollowUpOffset(0);
  };

  const finishStep = (current: Run, index: number) => {
    const step = current.plan[index];
    updateStep(current.aiId, index, {
      label: step.done,
      state: step.state ?? 'completed',
      detail: step.detail,
    });
  };

  const completeAnswer = (current: Run) => {
    const { aiId, answer, plan, startedAt } = current;
    const seconds = elapsedSeconds(startedAt);

    finishStep(current, plan.length - 1);
    updateAi(aiId, (ai) => ({
      ...ai,
      markdown: answer.markdown,
      streaming: false,
      summary: answer.summary,
      summaryMeta: `${plan.length} steps, ${seconds} s`,
      status: 'completed',
    }));

    run.current = undefined;
    showFollowUps(answer.followUps);
    setChatState('input');
  };

  const streamAnswer = (current: Run, count: number) => {
    if (count >= current.tokens.length) {
      completeAnswer(current);
      return;
    }

    const next = count + 3;
    updateAi(current.aiId, (ai) => ({
      ...ai,
      markdown: current.tokens.slice(0, next).join(''),
      streaming: true,
    }));
    answerTimer.current = window.setTimeout(
      () => streamAnswer(current, next),
      40
    );
  };

  const runStep = (current: Run, index: number) => {
    const step = current.plan[index];
    updateAi(current.aiId, (ai) => ({
      ...ai,
      steps: [
        ...ai.steps,
        { icon: step.icon, label: step.running, state: 'running' },
      ],
    }));

    if (index === current.plan.length - 1) {
      streamAnswer(current, 0);
      return;
    }

    answerTimer.current = window.setTimeout(
      () => {
        finishStep(current, index);
        runStep(current, index + 1);
      },
      index === 0 ? 1200 : 900
    );
  };

  const startAnswer = (aiId: number, prompt: string) => {
    const answer = pickAnswer(prompt);
    const current: Run = {
      aiId,
      answer,
      plan: [thinkingStep, ...answer.steps, writingStep],
      tokens: answer.markdown.match(/\s*\S+/g) ?? [],
      startedAt: now(),
    };

    updateAi(aiId, (ai) => ({
      ...ai,
      steps: [],
      summary: undefined,
      summaryMeta: undefined,
      expanded: false,
      markdown: '',
      streaming: false,
      status: 'running',
      rating: undefined,
    }));

    run.current = current;
    showFollowUps([]);
    setChatState('processing');
    runStep(current, 0);
  };

  const interruptAnswer = () => {
    const current = run.current;
    if (!current) {
      return;
    }

    window.clearTimeout(answerTimer.current);
    run.current = undefined;

    updateAi(current.aiId, (ai) => {
      const index = ai.steps.length - 1;
      return {
        ...ai,
        steps: ai.steps.map((step, i) =>
          i === index
            ? {
                ...step,
                label: current.plan[index].stopped,
                state: 'completed',
              }
            : step
        ),
        streaming: false,
        status: 'stopped',
      };
    });

    setChatState('interrupting');
    interruptTimer.current = window.setTimeout(
      () => setChatState('input'),
      600
    );
  };

  const sendPrompt = (text: string, sent: SentAttachment[] = []) => {
    const prompt = text.trim();

    if (!prompt || chatState !== 'input') {
      return;
    }

    const userId = nextId.current++;
    const aiId = nextId.current++;

    setMessages((current) => [
      ...current,
      { kind: 'user', id: userId, text: prompt, attachments: sent },
      {
        kind: 'ai',
        id: aiId,
        prompt,
        steps: [],
        expanded: false,
        markdown: '',
        streaming: false,
        status: 'running',
      },
    ]);
    startAnswer(aiId, prompt);
  };

  const submitInput = (value: string) => {
    if (!value.trim() || chatState !== 'input') {
      return;
    }

    const sent = attachments
      .filter(({ status }) => status === 'default')
      .map(({ fileName, icon }) => ({ fileName, icon }));

    setAttachments([]);
    setDraft('');
    sendPrompt(value, sent);
  };

  const regenerate = (ai: AiMessage) => {
    if (chatState === 'input') {
      startAnswer(ai.id, ai.prompt);
    }
  };

  const rate = (id: number, rating: 'up' | 'down') =>
    updateAi(id, (ai) => ({
      ...ai,
      rating: ai.rating === rating ? undefined : rating,
    }));

  const editPrompt = (text: string) => {
    setDraft(text);
    inputRef.current?.focusInput();
  };

  const attachFile = () => {
    const file = mockFiles[uploadCount.current++ % mockFiles.length];
    const id = nextId.current++;

    setAttachments((current) => [
      ...current,
      { id, fileName: file.fileName, icon: file.icon, status: 'loading' },
    ]);

    // Simulate the upload
    const timer = window.setTimeout(() => {
      uploadTimers.current.delete(timer);
      setAttachments((current) =>
        current.map((attachment) =>
          attachment.id === id
            ? { ...attachment, status: file.fails ? 'failed' : 'default' }
            : attachment
        )
      );
    }, 1200);
    uploadTimers.current.add(timer);
  };

  const removeAttachment = (id: number) =>
    setAttachments((current) =>
      current.filter((attachment) => attachment.id !== id)
    );

  const handleMarkdownAction = ({ detail }: CustomEvent<MarkdownAction>) => {
    const prompt = markdownActionPrompts[detail.name];
    if (prompt) {
      sendPrompt(prompt);
    }
  };

  const selectCategory = (index: number) => {
    setCategoryIndex(index);
    setPromptOffset(0);
    setShowAllPrompts(false);
  };

  const { prompts } = promptCategories[categoryIndex];
  const welcomePrompts = Array.from(
    { length: showAllPrompts ? prompts.length : visiblePromptCount },
    (_, index) => prompts[(promptOffset + index) % prompts.length]
  );

  const visibleFollowUps = [0, 1].map(
    (index) => followUps[(followUpOffset + index) % followUps.length]
  );

  return (
    <>
      <IxChat className="chat-example__chat" style={{ height: '36rem' }}>
        <div slot="welcome-header" className="chat-welcome__header">
          <h2 className="chat-welcome__greeting">
            Hello, Jennie.
            <br />
            How can I help you today?
          </h2>
          <IxTypography format="body" textColor="secondary">
            Choose a suggested prompt below or type your own to begin. Answers
            are mocked and your prompt never leaves the page.
          </IxTypography>
        </div>
        <div slot="welcome-content" className="chat-welcome__content">
          <div
            className="chat-welcome__categories"
            role="group"
            aria-label="Prompt categories"
          >
            {promptCategories.map(({ label }, index) => (
              <IxChip
                key={label}
                className="chat-welcome__category"
                variant="neutral"
                outline={index !== categoryIndex}
                role="button"
                tabIndex={0}
                aria-pressed={index === categoryIndex}
                onClick={() => selectCategory(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    selectCategory(index);
                  }
                }}
              >
                {label}
              </IxChip>
            ))}
          </div>
          <div className="chat-welcome__prompts">
            {welcomePrompts.map((prompt) => (
              <IxButton
                key={prompt}
                variant="secondary"
                alignment="start"
                onClick={() => sendPrompt(prompt)}
              >
                {prompt}
              </IxButton>
            ))}
          </div>
        </div>
        <IxButton
          slot="welcome-action"
          variant="tertiary"
          icon={iconRefresh}
          onClick={() =>
            setPromptOffset(
              (current) => (current + visiblePromptCount) % prompts.length
            )
          }
        >
          Refresh prompts
        </IxButton>
        <IxButton
          slot="welcome-action"
          variant="tertiary"
          icon={iconLibrary}
          aria-expanded={showAllPrompts}
          onClick={() => setShowAllPrompts((current) => !current)}
        >
          {showAllPrompts ? 'Show less' : 'Show more'}
        </IxButton>

        {messages.map((message) =>
          message.kind === 'user' ? (
            <IxChatUserMessage key={message.id} message={message.text}>
              {message.attachments.map(({ fileName, icon }, index) => (
                <IxChatAttachment
                  key={index}
                  slot="attachments"
                  fileName={fileName}
                  icon={icon}
                  hideRemoveButton
                ></IxChatAttachment>
              ))}
              <IxIconButton
                slot="actions"
                aria-label="Copy message"
                icon={iconCopy}
                size="24"
                variant="subtle-tertiary"
                onClick={() => copyText(message.text)}
              ></IxIconButton>
              <IxIconButton
                slot="actions"
                aria-label="Edit message"
                icon={iconPen}
                size="24"
                variant="subtle-tertiary"
                onClick={() => editPrompt(message.text)}
              ></IxIconButton>
              <IxIconButton
                id={`user-more-${message.id}`}
                slot="actions"
                aria-label="Show more actions"
                icon={iconMoreMenu}
                size="24"
                variant="subtle-tertiary"
              ></IxIconButton>
            </IxChatUserMessage>
          ) : (
            <IxChatAiMessage key={message.id}>
              <IxChatActivityTrace
                slot="trace"
                label={message.summary}
                expanded={message.expanded}
                onExpandedChange={({ detail }) =>
                  updateAi(message.id, (ai) => ({ ...ai, expanded: detail }))
                }
              >
                {message.summaryMeta && (
                  <span slot="label">
                    {message.summary} · {message.summaryMeta}
                  </span>
                )}
                {message.steps.map((step, index) => (
                  <IxChatTraceItem
                    key={index}
                    label={step.label}
                    icon={step.icon}
                    state={step.state}
                  >
                    {step.detail && <TraceDetail detail={step.detail} />}
                  </IxChatTraceItem>
                ))}
              </IxChatActivityTrace>

              {message.markdown && (
                <IxMarkdown
                  markdown={message.markdown}
                  streaming={message.streaming}
                  options={markdownOptions}
                  onActionClick={handleMarkdownAction}
                ></IxMarkdown>
              )}

              {message.status !== 'running' && (
                <>
                  <IxIconButton
                    slot="actions"
                    aria-label="Copy"
                    icon={iconCopy}
                    size="24"
                    variant="subtle-tertiary"
                    onClick={() => copyText(message.markdown)}
                  ></IxIconButton>
                  <IxIconButton
                    slot="actions"
                    aria-label="Regenerate"
                    icon={iconRefresh}
                    size="24"
                    variant="subtle-tertiary"
                    disabled={chatState !== 'input'}
                    onClick={() => regenerate(message)}
                  ></IxIconButton>
                  <IxIconButton
                    slot="actions"
                    aria-label="Good response"
                    aria-pressed={message.rating === 'up' ? 'true' : 'false'}
                    icon={
                      message.rating === 'up' ? iconThumbUpFilled : iconThumbUp
                    }
                    size="24"
                    variant="subtle-tertiary"
                    onClick={() => rate(message.id, 'up')}
                  ></IxIconButton>
                  <IxIconButton
                    slot="actions"
                    aria-label="Bad response"
                    aria-pressed={message.rating === 'down' ? 'true' : 'false'}
                    icon={
                      message.rating === 'down'
                        ? iconThumbDownFilled
                        : iconThumbDown
                    }
                    size="24"
                    variant="subtle-tertiary"
                    onClick={() => rate(message.id, 'down')}
                  ></IxIconButton>
                  <IxIconButton
                    id={`ai-more-${message.id}`}
                    slot="actions"
                    aria-label="More actions"
                    icon={iconContextMenu}
                    size="24"
                    variant="subtle-tertiary"
                  ></IxIconButton>
                </>
              )}

              {message.status === 'completed' && (
                <IxChatSourceChip
                  slot="sources"
                  sources={messageSources}
                ></IxChatSourceChip>
              )}
            </IxChatAiMessage>
          )
        )}

        <IxChatInput
          ref={inputRef}
          slot="prompt"
          placeholder="Ask about alarms, maintenance or the line status..."
          characterLimit={500}
          interruptible
          state={chatState}
          value={draft}
          onValueChange={({ detail }) => setDraft(detail)}
          onPromptSubmit={({ detail }) => submitInput(detail)}
          onPromptInterrupt={() => interruptAnswer()}
        >
          {attachments.map((attachment) => (
            <IxChatAttachment
              key={attachment.id}
              slot="attachments"
              fileName={attachment.fileName}
              icon={attachment.icon}
              status={attachment.status}
              onRemoveClick={() => removeAttachment(attachment.id)}
            ></IxChatAttachment>
          ))}
          <IxIconButton
            slot="start"
            aria-label="Attach file"
            icon={iconAttach}
            size="24"
            variant="subtle-tertiary"
            onClick={() => attachFile()}
          ></IxIconButton>
          <IxIconButton
            slot="end"
            aria-label="Record voice input"
            icon={iconMicrophone}
            size="24"
            variant="subtle-tertiary"
          ></IxIconButton>

          {followUps.length > 0 && (
            <>
              <IxIconButton
                slot="follow-up"
                aria-label="Refresh follow-up prompts"
                icon={iconRefresh}
                variant="secondary"
                onClick={() =>
                  setFollowUpOffset((offset) => (offset + 2) % followUps.length)
                }
              ></IxIconButton>
              {visibleFollowUps.map((prompt) => (
                <IxButton
                  key={prompt}
                  slot="follow-up"
                  variant="secondary"
                  onClick={() => sendPrompt(prompt)}
                >
                  {prompt}
                </IxButton>
              ))}
            </>
          )}
        </IxChatInput>
      </IxChat>

      {messages.map((message) =>
        message.kind === 'user' ? (
          <IxDropdown key={message.id} trigger={`user-more-${message.id}`}>
            <IxDropdownItem label="Share"></IxDropdownItem>
            <IxDropdownItem label="Save as prompt template"></IxDropdownItem>
          </IxDropdown>
        ) : (
          message.status !== 'running' && (
            <IxDropdown key={message.id} trigger={`ai-more-${message.id}`}>
              <IxDropdownItem label="Share"></IxDropdownItem>
              <IxDropdownItem label="Report"></IxDropdownItem>
            </IxDropdown>
          )
        )
      )}
    </>
  );
}
