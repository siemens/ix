/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ChatTraceItemState, MarkdownSource } from '@siemens/ix';
import {
  iconAi,
  iconBulb,
  iconCalculator,
  iconDocument,
  iconImage,
  iconPdfDocument,
  iconSearch,
} from '@siemens/ix-icons/icons';
import type { ChatMessage, ToolName } from './mock-transport';

// Maps the parts of an AI SDK UI message to the data the iX chat components need.

export type TraceStep = {
  icon: string;
  label: string;
  state: ChatTraceItemState;
  input?: string;
  output?: string;
};

type Part = ChatMessage['parts'][number];
type ToolPart = Extract<Part, { type: `tool-${ToolName}` }>;

const isToolPart = (part: Part): part is ToolPart =>
  part.type.startsWith('tool-');

const toolIcons: Record<ToolPart['type'], string> = {
  'tool-searchLog': iconSearch,
  'tool-readFile': iconDocument,
  'tool-calculate': iconCalculator,
};

// `active` is true while the message is still being generated. A step that is
// still running in a message that is not active was stopped.
export function getTraceSteps(message: ChatMessage, active: boolean) {
  const steps: TraceStep[] = [];

  for (const part of message.parts) {
    if (part.type === 'reasoning') {
      const running = part.state === 'streaming' && active;
      steps.push({
        icon: iconBulb,
        label: running
          ? 'Thinking…'
          : part.state === 'streaming'
          ? 'Stopped thinking'
          : 'Planned the answer',
        state: running ? 'running' : 'completed',
        output: part.text,
      });
    } else if (isToolPart(part)) {
      const icon = toolIcons[part.type] ?? iconAi;
      const title = part.title ?? 'Running a tool';

      if (part.state === 'output-available') {
        steps.push({
          icon,
          label: part.output.label,
          state: 'completed',
          input: part.input.query,
          output: part.output.text,
        });
      } else if (part.state === 'output-error') {
        steps.push({
          icon,
          label: title,
          state: 'error',
          input: part.input?.query,
          output: part.errorText,
        });
      } else {
        steps.push({
          icon,
          label: active ? title : `${title} (stopped)`,
          state: active ? 'running' : 'completed',
          input: part.input?.query,
        });
      }
    }
  }

  return steps;
}

export function getTraceLabel(message: ChatMessage, stepCount: number) {
  const { summary, durationMs } = message.metadata ?? {};

  if (!summary || durationMs === undefined) {
    return undefined;
  }

  return `${summary} · ${stepCount} steps, ${Math.max(
    1,
    Math.round(durationMs / 1000)
  )} s`;
}

export function getText(message: ChatMessage) {
  return message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('');
}

// The source id matches the footnote reference of the markdown, e.g. `[^manual]`.
export function getSources(message: ChatMessage) {
  const sources: MarkdownSource[] = [];

  for (const part of message.parts) {
    if (part.type === 'source-url') {
      sources.push({
        id: part.sourceId,
        title: part.title,
        description: new URL(part.url).hostname,
        url: part.url,
      });
    } else if (part.type === 'source-document') {
      sources.push({
        id: part.sourceId,
        title: part.title,
        description: part.filename ?? part.mediaType,
      });
    }
  }

  return sources;
}

export function getFollowUps(message: ChatMessage) {
  return message.parts.flatMap((part) =>
    part.type === 'data-followups' ? part.data : []
  );
}

export function getFiles(message: ChatMessage) {
  return message.parts.flatMap((part) =>
    part.type === 'file'
      ? [{ name: part.filename ?? 'File', icon: getFileIcon(part.mediaType) }]
      : []
  );
}

export function getFileIcon(mediaType: string) {
  if (mediaType === 'application/pdf') {
    return iconPdfDocument;
  }
  return mediaType.startsWith('image/') ? iconImage : iconDocument;
}
