/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import type { IxOverflowCustomEvent, OverflowChangeEvent } from '@siemens/ix';
import {
  IxChip,
  IxDropdownButton,
  IxDropdownItem,
  IxOverflow,
  IxOverflowItem,
} from '@siemens/ix-react';
import { useState } from 'react';

const filters = [
  { id: 'status', label: 'Status: Open' },
  { id: 'owner', label: 'Owner: Alex' },
  { id: 'priority', label: 'Priority: High' },
  { id: 'label', label: 'Label: Urgent' },
];

export default function OverflowCustomContent() {
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const menuLabel = `+${hiddenIds.length} ${
    hiddenIds.length === 1 ? 'filter' : 'filters'
  }`;

  function onOverflowChange(event: IxOverflowCustomEvent<OverflowChangeEvent>) {
    setHiddenIds(event.detail.hiddenIds);
  }

  return (
    <div
      style={{
        width: 420,
        maxWidth: '100%',
        resize: 'horizontal',
        overflow: 'auto',
      }}
    >
      <IxOverflow
        aria-label="Active filters"
        onOverflowChange={onOverflowChange}
      >
        <span>Filters:</span>
        {filters.map((filter) => (
          <IxOverflowItem key={filter.id} itemId={filter.id}>
            <IxChip>{filter.label}</IxChip>
          </IxOverflowItem>
        ))}
        <IxDropdownButton
          slot="overflow-menu"
          variant="secondary"
          label={menuLabel}
          ariaLabelDropdownButton={`${menuLabel}, more filters`}
        >
          {filters
            .filter((filter) => hiddenIds.includes(filter.id))
            .map((filter) => (
              <IxDropdownItem key={filter.id} label={filter.label} />
            ))}
        </IxDropdownButton>
      </IxOverflow>
    </div>
  );
}
