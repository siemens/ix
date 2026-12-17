/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Element, Host, h } from '@stencil/core';
import { queryElements } from '../utils/focus/focus-utilities';

/**
 * Container that manages a set of tabs and their content.
 *
 * @internal
 * @since 5.0.0
 *
 * @slot - Tab items and panels.
 * */
@Component({
  tag: 'ix-tab-set',
  styleUrl: 'tab-set.scss',
  shadow: true,
})
export class TabSet {
  @Element() hostElement!: HTMLIxTabSetElement;

  private get tabPanels() {
    return Array.from(
      queryElements(this.hostElement, 'ix-tab-panel')
    ) as HTMLIxTabPanelElement[];
  }

  private get tabList() {
    return this.hostElement?.querySelector('ix-tabs');
  }

  private get tabListItems() {
    if (!this.tabList) {
      return [];
    }

    return Array.from(
      this.tabList.querySelectorAll('ix-tab-item')
    ) as HTMLIxTabItemElement[];
  }

  // The tabs watcher may reject a requested key (e.g. disabled), so rely on the applied selection.
  private get selectedTabKey() {
    return this.tabListItems.find((tab) => tab.selected)?.tabKey;
  }

  private panelsObserver?: MutationObserver;

  componentWillLoad() {
    this.panelsObserver = new MutationObserver((records) => {
      if (records.some((record) => record.type === 'attributes')) {
        this.checkPanelsVisibility();
      }
      this.onPanelComponentsChange();
    });

    this.panelsObserver.observe(this.hostElement, {
      childList: true,
      subtree: true,
      attributeFilter: ['active-tab-key'],
    });

    this.onPanelComponentsChange();
  }

  componentDidLoad() {
    this.onPanelComponentsChange();
  }

  disconnectedCallback() {
    this.panelsObserver?.disconnect();
  }

  private onPanelComponentsChange() {
    const tabs = this.tabList;
    const tabItems = this.tabListItems;
    const panels = this.tabPanels;

    if (!tabs || !tabItems || !panels) {
      return;
    }

    const activeTabKey = this.selectedTabKey;
    if (!activeTabKey) {
      return;
    }

    const activeTabElement = tabItems.find(
      (tab) => tab.tabKey === activeTabKey
    );

    const activeTabPanel = panels.find(
      (panel) => panel.tabKey === activeTabKey
    );

    if (!activeTabElement || !activeTabPanel) {
      return;
    }

    const tabId = activeTabElement.getAttribute('id');
    activeTabPanel.setAttribute('aria-labelledby', tabId ?? '');
    const tabPanelId = activeTabPanel.getAttribute('id');
    activeTabElement.setAttribute('aria-controls', tabPanelId ?? '');

    this.checkPanelsVisibility();
  }

  private checkPanelsVisibility() {
    const tabs = this.tabList?.querySelectorAll('ix-tab-item');
    const panels = this.tabPanels;

    if (!tabs || !panels) {
      return;
    }

    const selectedTabKey = this.selectedTabKey;
    panels.forEach((panel) => {
      panel.hidden =
        selectedTabKey === undefined || panel.tabKey !== selectedTabKey;
    });
  }

  render() {
    return (
      <Host onTabChange={() => this.checkPanelsVisibility()}>
        <slot></slot>
      </Host>
    );
  }
}
