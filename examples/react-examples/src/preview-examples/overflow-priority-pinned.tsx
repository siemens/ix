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
  { id: 'save', label: 'Save', pinned: true },
  { id: 'edit', label: 'Edit' },
  { id: 'duplicate', label: 'Duplicate', priority: 2 },
  { id: 'archive', label: 'Archive', priority: 1 },
  { id: 'share', label: 'Share' },
];

export default function OverflowPriorityPinned() {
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
        width: 340,
        maxWidth: '100%',
        resize: 'horizontal',
        overflow: 'auto',
      }}
    >
      <IxOverflow
        aria-label="Document actions"
        onOverflowChange={onOverflowChange}
      >
        {actions.map((action) => (
          <IxOverflowItem
            key={action.id}
            itemId={action.id}
            priority={action.priority}
            pinned={action.pinned}
          >
            <IxButton>{action.label}</IxButton>
          </IxOverflowItem>
        ))}
        <IxDropdownButton
          slot="overflow-menu"
          variant="secondary"
          label={menuLabel}
          ariaLabelDropdownButton={`${menuLabel}, more actions`}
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
