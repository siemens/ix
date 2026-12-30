/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  iconCircle,
  iconCircleDot,
  iconCircleFilled,
  iconError,
  iconSuccess,
  iconTriangleFilled,
  iconWarning,
} from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  Fragment,
  h,
  Host,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import {
  defaultWorkflowStepI18n,
  type WorkflowStepI18n,
} from './workflow-step.types';

/**
 * A single step within a workflow step sequence.
 *
 * @documentation https://ix.siemens.io/docs/components/workflow/code.md
 * @slot custom-icon - Custom step icon.
 * @slot - Workflow step content.
 */
@Component({
  tag: 'ix-workflow-step',
  styleUrl: 'workflow-step.scss',
  shadow: true,
})
export class WorkflowStep {
  @Element() hostElement!: HTMLIxWorkflowStepElement;

  /**
   * Select orientation
   */
  @Prop() vertical: boolean = false;

  /**
   * Set disabled
   */
  @Prop() disabled: boolean = false;

  /**
   * Set status
   */
  @Prop() status: 'open' | 'success' | 'done' | 'warning' | 'error' = 'open';

  /**
   * Activate navigation click
   */
  @Prop() clickable: boolean = false;

  /**
   * Set selected
   */
  @Prop() selected: boolean = false;

  /**
   * Activate navigation click
   *
   * @internal
   */
  @Prop() position: 'first' | 'last' | 'single' | 'undefined' = 'undefined';

  /**
   * 1-based position within the parent, set by `ix-workflow-steps`.
   *
   * @internal
   */
  @Prop({ mutable: true }) stepNumber?: number;

  /**
   * Total number of steps, set by `ix-workflow-steps`.
   *
   * @internal
   */
  @Prop({ mutable: true }) stepCount?: number;

  /**
   * Translated screen reader labels, set by `ix-workflow-steps`.
   *
   * @internal
   */
  @Prop({ mutable: true }) i18n?: WorkflowStepI18n;

  @State() iconName?: string;

  /**
   * @internal
   */
  @Event() selectedChanged!: EventEmitter<HTMLIxWorkflowStepElement>;

  private customIconSlot: boolean = false;

  @Watch('selected')
  selectedHandler() {
    this.setWorkflowStepStyles();
  }

  @Watch('disabled')
  @Watch('status')
  watchPropHandler() {
    this.setWorkflowStepStyles();
  }

  setWorkflowStepStyles() {
    switch (this.status) {
      case 'open':
        this.iconName = this.selected ? iconCircleDot : iconCircle;
        break;
      case 'success':
        this.iconName = iconSuccess;
        break;
      case 'done':
        this.iconName = iconCircleFilled;
        break;
      case 'warning':
        this.iconName = iconWarning;
        break;
      case 'error':
        this.iconName = iconError;
        break;
      default:
        this.iconName = iconCircle;
        break;
    }
  }

  connectedCallback() {
    // Moved out of a workflow: drop parent-provided position and labels.
    if (!this.hostElement.closest('ix-workflow-steps')) {
      this.stepNumber = undefined;
      this.stepCount = undefined;
      this.i18n = undefined;
    }
  }

  componentWillLoad() {
    this.watchPropHandler();
    this.selectedHandler();

    this.customIconSlot = !!this.hostElement.querySelector(
      '[slot="custom-icon"]'
    );
  }

  private get isInteractive() {
    return this.clickable && !this.disabled;
  }

  onStepClick() {
    if (this.isInteractive) {
      this.selectedChanged.emit(this.hostElement);
    }
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.onStepClick();
    }
  }

  // Position and labels are only known when slotted in ix-workflow-steps.
  private get isInWorkflow() {
    return this.stepNumber !== undefined && this.stepCount !== undefined;
  }

  private get isListItem() {
    return !this.clickable && this.isInWorkflow;
  }

  private getScreenReaderLabel() {
    const { status } = this.i18n ?? defaultWorkflowStepI18n;
    const statusLabel = status[this.status] ?? status.open;

    if (!this.i18n || !this.isInWorkflow) {
      return statusLabel;
    }

    const { step, of } = this.i18n;
    return `${step} ${this.stepNumber} ${of} ${this.stepCount}, ${statusLabel}`;
  }

  render() {
    const icons = !this.customIconSlot ? (
      <Fragment>
        <ix-icon
          color="--si-sys-color-background-0"
          name={
            this.status === 'warning' ? iconTriangleFilled : iconCircleFilled
          }
          class="absolute"
          aria-hidden="true"
        ></ix-icon>
        <ix-icon
          name={this.iconName}
          class={{ absolute: true, 'status-icon': true, [this.status]: true }}
          aria-hidden="true"
        ></ix-icon>
      </Fragment>
    ) : null;

    const ariaCurrent = this.selected ? 'step' : undefined;

    return (
      <Host
        class={{ 'host-vertical': this.vertical }}
        role={this.isListItem ? 'listitem' : undefined}
        // Not in ARIA 1.2 for listitem, but announced and exempts dimmed text from contrast.
        aria-disabled={this.isListItem && this.disabled ? 'true' : undefined}
        aria-current={this.isListItem ? ariaCurrent : undefined}
      >
        <div
          tabIndex={this.isInteractive ? 0 : undefined}
          role={this.clickable ? 'button' : undefined}
          // On a standalone step this only exempts the dimmed text from contrast.
          aria-disabled={this.disabled && !this.isListItem ? 'true' : undefined}
          aria-current={this.isListItem ? undefined : ariaCurrent}
          onClick={() => this.onStepClick()}
          onKeyDown={(e) => this.onKeyDown(e)}
          class={{
            step: true,
            selected: this.selected,
            vertical: this.vertical,
            disabled: this.disabled,
            clickable: this.isInteractive,
          }}
        >
          <span class="visually-hidden">{this.getScreenReaderLabel()}</span>
          <div class="wrapper">
            <div
              class={{
                line: true,
                selected: this.selected,
                [this.status]: true,
                [this.position]: true,
              }}
            ></div>
            <div class="iconWrapper">
              {icons}
              <slot name="custom-icon"></slot>
            </div>
          </div>
          <div class="text">
            <slot></slot>
          </div>
        </div>
      </Host>
    );
  }
}
