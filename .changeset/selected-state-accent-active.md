---
'@siemens/ix': patch
---

Selected states now use the `accent-active` color instead of `accent-hover`, so a selected item no longer looks like it is being hovered. This affects the selected indicator, text and border of `ix-tabs` and `ix-tab-item`, the selection indicator of `ix-group`, `ix-group-item` and `ix-menu-item`, the selected border of `ix-event-list-item`, and pressed `ix-toggle-button` and `ix-icon-toggle-button`.

Pressed toggle buttons now match the design:

- At rest, pressed buttons use the `accent-active` background (primary) or text and icon color (other variants). Pressed secondary buttons also show an `accent-active` border.
- While a pressed button is being clicked, it shows the active background instead of the hover background, and subtle variants use the `accent-active` text and icon color.
