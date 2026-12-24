/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

// Only the most recent close counts. A deadline avoids a separate reset timer.
let resetWindow: { instance: number; expiresAt: number } | undefined;

export function getShowDelay(instance: number, showDelay: number): number {
  if (
    resetWindow &&
    resetWindow.instance !== instance &&
    performance.now() < resetWindow.expiresAt
  ) {
    return 0;
  }
  return showDelay;
}

export function registerTooltipClose(instance: number, resetDelay: number) {
  resetWindow =
    Number.isFinite(resetDelay) && resetDelay > 0
      ? { instance, expiresAt: performance.now() + resetDelay }
      : undefined;
}

export function clearTooltipReset(instance: number) {
  if (resetWindow?.instance === instance) {
    resetWindow = undefined;
  }
}
