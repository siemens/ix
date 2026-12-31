/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import type { IxOverflowCustomEvent, OverflowChangeEvent } from '@siemens/ix';
import {
  IxButton,
  IxDropdownButton,
  IxDropdownItem,
  IxOverflow,
  IxOverflowItem,
} from '@siemens/ix-react';
import { useState } from 'react';

const actions = [
  { id: 'zoom-in', label: 'Zoom in' },
  { id: 'zoom-out', label: 'Zoom out' },
  { id: 'fit', label: 'Fit to view' },
  { id: 'reset', label: 'Reset view' },
];

export default function OverflowVertical() {
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const menuLabel = `+${hiddenIds.length} ${
    hiddenIds.length === 1 ? 'item' : 'items'
  }`;

  function onOverflowChange(event: IxOverflowCustomEvent<OverflowChangeEvent>) {
    setHiddenIds(event.detail.hiddenIds);
  }

  return (
    <div
      style={{
        width: 120,
        height: 130,
        maxHeight: '100%',
        resize: 'vertical',
        overflow: 'auto',
      }}
    >
      <IxOverflow
        aria-label="View actions"
        orientation="vertical"
        style={{ height: '100%' }}
        onOverflowChange={onOverflowChange}
      >
        {actions.map((action) => (
          <IxOverflowItem key={action.id} itemId={action.id}>
            <IxButton>{action.label}</IxButton>
          </IxOverflowItem>
        ))}
        <IxDropdownButton
          slot="overflow-menu"
          variant="secondary"
          placement="right-start"
          label={menuLabel}
          ariaLabelDropdownButton={`${menuLabel}, more view actions`}
        >
          {actions
            .filter((action) => hiddenIds.includes(action.id))
            .map((action) => (
              <IxDropdownItem key={action.id} label={action.label} />
            ))}
        </IxDropdownButton>
      </IxOverflow>
    </div>
  );
}
