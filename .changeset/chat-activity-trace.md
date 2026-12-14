---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add an Activity trace to `ix-chat-ai-message` that shows how the AI produced a response.

- `ix-chat-ai-message` has a new `trace` slot rendered above the message content. If only a trace is slotted, the message shows the trace alone (for example while the AI is still working).
- New `ix-chat-activity-trace` lists the steps as Trace items. Without a `label` the items are shown flat. With a label a toggle header shows the label and controls the visibility of the items (`expanded` / `expandedChange`). Use the `label` slot instead of the property for custom label content, e.g. metadata such as the duration or the number of steps. Items keep their focus when the label appears; if the items are collapsed while one of them has focus, focus moves to the label toggle.
- New `ix-chat-trace-item` shows one step with a `label`, a type `icon` and a `state` (`running`, `completed` or `error`). A decorative line connects the markers of consecutive items. On hover and on keyboard focus, a chevron replaces the marker icon or spinner. Place an `ix-chat-activity-trace` in the detail of an item to show nested steps; set `hideConnectorLine` to hide the line, e.g. for nested input and output items. A running item shows a spinner and sets `aria-busy`. The state is part of the accessible name and can be localized with `i18nStateRunning`, `i18nStateCompleted` and `i18nStateError`. Items with detail content in the default slot can be expanded (`expanded` / `expandedChange`), and items without detail are static text.

The components are controlled: the application decides when to set the label, which items to expand and when to collapse the trace. The `expandedChange` events do not bubble, so a nested item does not trigger the listener of its parent.
