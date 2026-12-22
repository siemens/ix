---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add `ix-inline-notification` for contextual messages inside a page section, for example above a form or inside a card.

- Seven variants: `information`, `success`, `caution`, `warning`, `error`, `danger` and `critical`.
- Two sizes: `small` shows the actions next to the title and message, `large` stacks the title, message and actions.
- Set the title with `heading` and the text with `message`, or slot custom message content.
- Up to 2 actions, passed through the `actions` property. The `actionClick` event emits the clicked action object.
- With `dismissible`, a close button emits `closeClick`, which can be canceled with `preventDefault()`, followed by `closeAnimationCompleted`.
- `ariaLabelIcon` and `ariaLabelCloseButton` customize the accessible labels of the status icon and the close button.
