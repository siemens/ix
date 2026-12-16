---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add `ix-inline-notification` for contextual messages inside a page section, for example above a form or inside a card.

- Seven variants: `information`, `success`, `caution`, `warning`, `error`, `danger` and `critical`.
- Up to 2 actions. In the `small` size they sit next to the title and message; `large` stacks the title, message and actions.
- Actions are passed through the `actions` property, and clicks are reported by the `actionClick` event with the action's `id`.
- With `dismissible`, a close button emits `closeClick`, which can be canceled with `preventDefault()`, followed by `closeAnimationCompleted`.
