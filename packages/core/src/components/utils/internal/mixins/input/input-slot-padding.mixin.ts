/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { MixedInCtor } from '@stencil/core';
import { StencilLifecycle } from '../../component';
import {
  addDisposableChangesAndVisibilityObservers,
  adjustPaddingForStartAndEnd,
  DisposableChangesAndVisibilityObservers,
} from '../../../../input/input.util';

type ElementRef = Readonly<{ current: HTMLElement | null }>;

/** Members a component using `InputSlotPaddingMixin` has to declare */
export interface InputSlotPaddingHost {
  readonly slotStartRef: ElementRef;
  readonly slotEndRef: ElementRef;
  readonly inputRef: ElementRef;
}

export interface InputSlotPaddingMixinContract {
  updatePaddings(): void;
}

/**
 * Pads the native input by the width of the `start`/`end` slot content and
 * keeps the padding updated while the component is connected.
 */
export const InputSlotPaddingMixin = <B extends MixedInCtor<StencilLifecycle>>(
  Base: B
) => {
  // Members the component has to provide, merged into the class type
  interface InputSlotPaddingMixinCtor extends InputSlotPaddingHost {}

  class InputSlotPaddingMixinCtor
    extends Base
    implements InputSlotPaddingMixinContract
  {
    disposeSlotPaddingObservers?: DisposableChangesAndVisibilityObservers;

    override connectedCallback(): void {
      super.connectedCallback?.();

      if (this.hostElement) {
        this.disposeSlotPaddingObservers =
          addDisposableChangesAndVisibilityObservers(this.hostElement, () =>
            this.updatePaddings()
          );
      }
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback?.();
      this.disposeSlotPaddingObservers?.();
      this.disposeSlotPaddingObservers = undefined;
    }

    updatePaddings(): void {
      adjustPaddingForStartAndEnd(
        this.slotStartRef.current,
        this.slotEndRef.current,
        this.inputRef.current
      );
    }
  }

  return InputSlotPaddingMixinCtor;
};
