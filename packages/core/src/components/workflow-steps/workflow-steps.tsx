/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Listen,
  Prop,
  Watch,
} from '@stencil/core';
import { createMutationObserver } from '../utils/mutation-observer';
import type { WorkflowStepI18n } from '../workflow-step/workflow-step.types';

/**
 * Displays the steps of a workflow and the user's progress through them.
 *
 * @documentation https://ix.siemens.io/docs/components/workflow/code.md
 * @slot - Workflow steps.
 */
@Component({
  tag: 'ix-workflow-steps',
  styleUrl: 'workflow-steps.scss',
  shadow: true,
})
export class WorkflowSteps {
  @Element() hostElement!: HTMLIxWorkflowStepsElement;

  /**
   * Select orientation
   */
  @Prop() vertical: boolean = false;

  /**
   * Activate navigation click
   */
  @Prop() clickable: boolean = false;

  /**
   * Activate navigation click
   */
  @Prop() selectedIndex: number = 0;

  /**
   * i18n label for 'Step' in the screen reader label, e.g. "Step 1 of 6"
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-step' }) i18nStep = 'Step';

  /**
   * i18n label for 'of' in the screen reader label, e.g. "Step 1 of 6"
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-of' }) i18nOf = 'of';

  /**
   * i18n label for the status `open`
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-status-open' }) i18nStatusOpen = 'Open';

  /**
   * i18n label for the status `done`
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-status-done' }) i18nStatusDone = 'Done';

  /**
   * i18n label for the status `success`
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-status-success' }) i18nStatusSuccess = 'Success';

  /**
   * i18n label for the status `warning`
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-status-warning' }) i18nStatusWarning = 'Warning';

  /**
   * i18n label for the status `error`
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-status-error' }) i18nStatusError = 'Error';

  /**
   * On step selected event
   */
  @Event() stepSelected!: EventEmitter<number>;

  // Cached so children only get a new object when a label changes.
  private i18n?: WorkflowStepI18n;

  @Watch('i18nStep')
  @Watch('i18nOf')
  @Watch('i18nStatusOpen')
  @Watch('i18nStatusDone')
  @Watch('i18nStatusSuccess')
  @Watch('i18nStatusWarning')
  @Watch('i18nStatusError')
  invalidateI18n() {
    this.i18n = undefined;
  }

  private getI18n(): WorkflowStepI18n {
    return (this.i18n ??= {
      step: this.i18nStep,
      of: this.i18nOf,
      status: {
        open: this.i18nStatusOpen,
        done: this.i18nStatusDone,
        success: this.i18nStatusSuccess,
        warning: this.i18nStatusWarning,
        error: this.i18nStatusError,
      },
    });
  }

  private getSteps() {
    return Array.from(this.hostElement.querySelectorAll('ix-workflow-step'));
  }

  @Watch('selectedIndex')
  syncSelection() {
    this.getSteps().forEach((step, index) => {
      step.selected = this.selectedIndex === index;
    });
  }

  // Selection is only synced on demand so re-renders keep a click-selected step.
  updateSteps(syncSelection = false) {
    let steps = this.getSteps();
    steps.forEach((element, index) => {
      element.vertical = this.vertical;
      element.clickable = this.clickable;
      if (syncSelection) {
        element.selected = this.selectedIndex === index;
      }
      element.stepNumber = index + 1;
      element.stepCount = steps.length;
      element.i18n = this.getI18n();

      if (steps.length === 1) {
        element.position = 'single';
        return;
      }

      if (index === 0) {
        element.position = 'first';
      } else if (index === steps.length - 1) {
        element.position = 'last';
      } else {
        element.position = 'undefined';
      }
    });
  }

  private observer?: MutationObserver;

  @Listen('selectedChanged')
  onStepSelectionChanged(event: CustomEvent<HTMLIxWorkflowStepElement>) {
    const eventTarget = event.detail;

    const steps = this.getSteps();
    const clickIndex = steps.findIndex((step) => step === eventTarget);
    const clientEvent = this.stepSelected.emit(clickIndex);

    if (clientEvent.defaultPrevented) {
      return;
    }

    steps.forEach((step, index) => {
      step.selected = index === clickIndex;
    });
  }

  componentWillLoad() {
    this.updateSteps(true);
  }

  componentDidLoad() {
    this.observer = createMutationObserver((mutations) => {
      for (let mutation of mutations) {
        if (mutation.type === 'childList') {
          this.updateSteps(true);
        }
      }
    });

    this.observer.observe(this.hostElement, { childList: true });
  }

  disconnectedCallback() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  componentDidRender() {
    this.updateSteps();
  }

  render() {
    return (
      <Host>
        <div
          class={{ steps: true, vertical: this.vertical }}
          role={this.clickable ? undefined : 'list'}
        >
          <slot></slot>
        </div>
      </Host>
    );
  }
}
