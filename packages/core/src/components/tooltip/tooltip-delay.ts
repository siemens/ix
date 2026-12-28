/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

// Multiple tooltips can be visible while their hide delays overlap.
const visibleTooltips = new Set<HTMLIxTooltipElement>();

// Only the most recent close counts. A deadline avoids a separate reset timer.
let resetWindow: { owner: HTMLIxTooltipElement; expiresAt: number } | undefined;

function hasResetDelay(tooltip: HTMLIxTooltipElement) {
  return Number.isFinite(tooltip.resetDelay) && tooltip.resetDelay > 0;
}

export function getShowDelay(tooltip: HTMLIxTooltipElement): number {
  for (const other of visibleTooltips) {
    if (other !== tooltip && hasResetDelay(other)) {
      return 0;
    }
  }
  if (
    resetWindow &&
    resetWindow.owner !== tooltip &&
    performance.now() < resetWindow.expiresAt
  ) {
    return 0;
  }
  return tooltip.showDelay;
}

export function setTooltipVisible(
  tooltip: HTMLIxTooltipElement,
  visible: boolean
) {
  if (visible) {
    visibleTooltips.add(tooltip);
  } else {
    visibleTooltips.delete(tooltip);
  }
}

export function registerTooltipClose(tooltip: HTMLIxTooltipElement) {
  resetWindow = hasResetDelay(tooltip)
    ? { owner: tooltip, expiresAt: performance.now() + tooltip.resetDelay }
    : undefined;
}

export function clearTooltipReset(tooltip: HTMLIxTooltipElement) {
  if (resetWindow?.owner === tooltip) {
    resetWindow = undefined;
  }
}
