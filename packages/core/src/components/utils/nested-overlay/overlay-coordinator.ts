/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type OverlayKind = 'dropdown' | 'popover';
export type OverlayDismissReason = 'escape' | 'outside' | 'parent-close';

export interface CoordinatedOverlay {
  key: string;
  kind: OverlayKind;
  hostElement: HTMLElement;
  getTriggerElement(): HTMLElement | undefined;
  /** Reference used to find the parent overlay, defaults to the trigger */
  getParentReferenceElement?(): HTMLElement | undefined;
  isPresent(): boolean;
  dismissOnOutside(): boolean;
  dismiss(reason: OverlayDismissReason): void;
  getAdjacentFocusElement?(
    current: HTMLElement,
    backwards: boolean,
    excludedHosts?: HTMLElement[]
  ): HTMLElement | undefined;
}

export const getOverlayKey = (kind: OverlayKind, id: string) => `${kind}:${id}`;

const getComposedDistance = (host: Node, target: Node): number | undefined => {
  let current: Node | null = target;
  let distance = 0;

  while (current) {
    if (current === host) {
      return distance;
    }

    if (current instanceof Element && current.assignedSlot) {
      current = current.assignedSlot;
      distance++;
      continue;
    }

    if (current.parentNode) {
      current = current.parentNode;
      distance++;
      continue;
    }

    const root = current.getRootNode();
    current = root instanceof ShadowRoot ? root.host : null;
    distance++;
  }

  return undefined;
};

const composedContains = (host: Node, target: Node): boolean =>
  getComposedDistance(host, target) !== undefined;

export class OverlayCoordinator {
  private readonly entries = new Map<string, CoordinatedOverlay>();
  private readonly hostListenerDisposers = new Map<string, () => void>();
  private readonly presentationOrder: string[] = [];
  private isListening = false;
  private readonly onWindowClick = (event: MouseEvent) => {
    this.dismissOutside(event.composedPath());
  };
  private readonly onWindowKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') {
      return;
    }

    const topmost = this.getTopmost();
    if (!topmost) {
      return;
    }

    // Only cancel Escape (e.g. modal `cancel`) when it originates from an open overlay
    if (this.pathIncludesPresentedEntry(event.composedPath())) {
      event.preventDefault();
    }
    topmost.dismiss('escape');
  };

  connect(entry: CoordinatedOverlay) {
    this.entries.set(entry.key, entry);
    this.addHostListener(entry);
    this.addListeners();
  }

  disconnect(key: string) {
    this.dismissed(key);
    this.removeHostListener(key);
    this.entries.delete(key);
    if (this.entries.size === 0) {
      this.removeListeners();
    }
  }

  dispose() {
    this.hostListenerDisposers.forEach((dispose) => dispose());
    this.hostListenerDisposers.clear();
    this.entries.clear();
    this.presentationOrder.length = 0;
    this.removeListeners();
  }

  /**
   * Dismiss the topmost overlay for an Escape keydown that originates from an
   * overlay or its trigger. Stops the event before it reaches containing
   * elements (e.g. a non-blocking modal) that would also react to Escape.
   */
  handleEscape(event: KeyboardEvent): boolean {
    if (event.key !== 'Escape' || event.defaultPrevented) {
      return false;
    }

    const topmost = this.getTopmost();
    if (!topmost) {
      return false;
    }

    event.preventDefault();
    event.stopPropagation();
    topmost.dismiss('escape');
    return true;
  }

  presented(key: string) {
    this.dismissed(key);
    this.presentationOrder.push(key);
  }

  dismissed(key: string) {
    const index = this.presentationOrder.indexOf(key);
    if (index !== -1) {
      this.presentationOrder.splice(index, 1);
    }
  }

  isTopmostHost(host: HTMLElement) {
    return this.getTopmost()?.hostElement === host;
  }

  isTopmostInHierarchy(key: string, kind: OverlayKind) {
    const topmost = this.getTopmost();

    return (
      topmost?.kind === kind &&
      (topmost.key === key || this.isDescendantOf(topmost.key, key))
    );
  }

  shouldDeferFocusTrap(host: HTMLElement, activeElement: Element | null) {
    const topmost = this.getTopmost();

    return (
      topmost !== undefined &&
      topmost.hostElement !== host &&
      activeElement !== null &&
      composedContains(topmost.hostElement, activeElement)
    );
  }

  getFocusTrapExcludedHosts(
    host: HTMLElement,
    activeElement: Element | null
  ): HTMLElement[] {
    const topmost = this.getTopmost();
    if (
      topmost === undefined ||
      topmost.hostElement === host ||
      activeElement === null ||
      composedContains(topmost.hostElement, activeElement)
    ) {
      return [];
    }

    const excludedHosts: HTMLElement[] = [];
    const visitedKeys = new Set<string>();
    let current: CoordinatedOverlay | undefined = topmost;

    while (
      current &&
      current.hostElement !== host &&
      !visitedKeys.has(current.key)
    ) {
      visitedKeys.add(current.key);
      excludedHosts.push(current.hostElement);
      const parentKey = this.getParentKey(current.key);
      current = parentKey ? this.entries.get(parentKey) : undefined;
    }

    return current?.hostElement === host ? excludedHosts : [];
  }

  getParentFocusExitTarget(
    childKey: string,
    current: HTMLElement,
    backwards: boolean
  ) {
    const parentKey = this.getParentKey(childKey);
    const child = this.entries.get(childKey);
    const parent = parentKey ? this.entries.get(parentKey) : undefined;
    if (!parent || !child) {
      return undefined;
    }

    const excludedHosts = this.getFocusTrapExcludedHosts(
      parent.hostElement,
      current
    );

    return parent.getAdjacentFocusElement?.(
      current,
      backwards,
      excludedHosts.length > 0 ? excludedHosts : [child.hostElement]
    );
  }

  getAncestorKeys(childKey: string) {
    const ancestors = new Set<string>();
    let parentKey = this.getParentKey(childKey);

    while (parentKey && !ancestors.has(parentKey)) {
      ancestors.add(parentKey);
      parentKey = this.getParentKey(parentKey);
    }

    return ancestors;
  }

  hasAncestorOfKind(childKey: string, kind: OverlayKind) {
    for (const ancestorKey of this.getAncestorKeys(childKey)) {
      if (this.entries.get(ancestorKey)?.kind === kind) {
        return true;
      }
    }

    return false;
  }

  pathIncludesChildTrigger(parentKey: string, path: EventTarget[]) {
    for (const entry of this.entries.values()) {
      if (
        entry.key === parentKey ||
        this.getParentKey(entry.key) !== parentKey
      ) {
        continue;
      }

      const trigger = entry.getTriggerElement();
      if (trigger && this.pathIncludesNode(path, trigger)) {
        return true;
      }
    }

    return false;
  }

  pathIncludesDescendant(parentKey: string, path: EventTarget[]) {
    for (const entry of this.entries.values()) {
      if (
        entry.key !== parentKey &&
        entry.isPresent() &&
        this.isDescendantOf(entry.key, parentKey) &&
        this.pathIncludesEntry(path, entry)
      ) {
        return true;
      }
    }

    return false;
  }

  dismissCrossTypeChildren(
    parentKey: string,
    parentKind: OverlayKind,
    reason: OverlayDismissReason = 'parent-close'
  ) {
    this.dismissChildrenMatching(
      parentKey,
      (entry) => entry.kind !== parentKind,
      reason
    );
  }

  /**
   * Dismiss children of the same kind that are associated with the parent
   * only by their DOM position, e.g. triggerless dropdowns positioned at a
   * point which are not part of the registry hierarchy of their kind
   */
  dismissSameTypeChildren(
    parentKey: string,
    parentKind: OverlayKind,
    reason: OverlayDismissReason = 'parent-close'
  ) {
    this.dismissChildrenMatching(
      parentKey,
      (entry) => entry.kind === parentKind,
      reason
    );
  }

  private dismissChildrenMatching(
    parentKey: string,
    predicate: (entry: CoordinatedOverlay) => boolean,
    reason: OverlayDismissReason
  ) {
    const children = this.getPresentedEntries().filter(
      (entry) => predicate(entry) && this.getParentKey(entry.key) === parentKey
    );

    children.reverse();
    children.forEach((entry) => entry.dismiss(reason));
  }

  private getParentKey(childKey: string): string | undefined {
    const child = this.entries.get(childKey);
    const reference =
      child?.getParentReferenceElement?.() ?? child?.getTriggerElement();
    if (!child || !reference) {
      return undefined;
    }

    let parentKey: string | undefined;
    let parentDistance = Number.POSITIVE_INFINITY;

    for (const candidate of this.getPresentedEntries()) {
      if (candidate.key === childKey || !candidate.isPresent()) {
        continue;
      }

      const distance = getComposedDistance(candidate.hostElement, reference);
      if (distance !== undefined && distance <= parentDistance) {
        parentKey = candidate.key;
        parentDistance = distance;
      }
    }

    return parentKey;
  }

  private isDescendantOf(childKey: string, parentKey: string) {
    const visitedKeys = new Set<string>();
    let current = this.getParentKey(childKey);

    while (current && !visitedKeys.has(current)) {
      visitedKeys.add(current);
      if (current === parentKey) {
        return true;
      }
      current = this.getParentKey(current);
    }

    return false;
  }

  private pathIncludesNode(path: EventTarget[], node: Node) {
    return path.some(
      (target) => target instanceof Node && composedContains(node, target)
    );
  }

  private pathIncludesEntry(path: EventTarget[], entry: CoordinatedOverlay) {
    const trigger = entry.getTriggerElement();
    return (
      this.pathIncludesNode(path, entry.hostElement) ||
      (trigger !== undefined && this.pathIncludesNode(path, trigger))
    );
  }

  private pathIncludesPresentedEntry(path: EventTarget[]) {
    return this.getPresentedEntries().some(
      (entry) => entry.isPresent() && this.pathIncludesEntry(path, entry)
    );
  }

  private addHostListener(entry: CoordinatedOverlay) {
    this.removeHostListener(entry.key);

    const { hostElement } = entry;
    const onKeydown = (event: KeyboardEvent) => {
      if (entry.isPresent()) {
        this.handleEscape(event);
      }
    };

    hostElement.addEventListener('keydown', onKeydown);
    this.hostListenerDisposers.set(entry.key, () =>
      hostElement.removeEventListener('keydown', onKeydown)
    );
  }

  private removeHostListener(key: string) {
    this.hostListenerDisposers.get(key)?.();
    this.hostListenerDisposers.delete(key);
  }

  private pathIncludesHierarchy(rootKey: string, path: EventTarget[]) {
    const root = this.entries.get(rootKey);
    if (root && this.pathIncludesEntry(path, root)) {
      return true;
    }

    return this.pathIncludesDescendant(rootKey, path);
  }

  private getPresentedEntries() {
    const entries: CoordinatedOverlay[] = [];
    const seen = new Set<string>();

    for (const key of this.presentationOrder) {
      const entry = this.entries.get(key);
      if (entry) {
        entries.push(entry);
        seen.add(key);
      }
    }

    for (const entry of this.entries.values()) {
      if (!seen.has(entry.key) && entry.isPresent()) {
        entries.push(entry);
      }
    }

    return entries;
  }

  private getTopmost() {
    const entries = this.getPresentedEntries();
    for (let index = entries.length - 1; index >= 0; index--) {
      if (entries[index].isPresent()) {
        return entries[index];
      }
    }

    return undefined;
  }

  private dismissOutside(path: EventTarget[]) {
    const entries = this.getPresentedEntries().reverse();

    for (const entry of entries) {
      if (
        entry.isPresent() &&
        entry.dismissOnOutside() &&
        !this.pathIncludesHierarchy(entry.key, path)
      ) {
        entry.dismiss('outside');
      }
    }
  }

  private addListeners() {
    if (this.isListening) {
      return;
    }
    this.isListening = true;

    window.addEventListener('click', this.onWindowClick);
    window.addEventListener('keydown', this.onWindowKeydown);
  }

  private removeListeners() {
    if (!this.isListening) {
      return;
    }
    this.isListening = false;

    window.removeEventListener('click', this.onWindowClick);
    window.removeEventListener('keydown', this.onWindowKeydown);
  }
}

export const overlayCoordinator = new OverlayCoordinator();
