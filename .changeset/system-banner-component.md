---
'@siemens/ix': minor
---

Add `ix-system-banner` for application-wide messages, for example "Connection lost" or "Maintenance scheduled".

- Seven variants: `information`, `success`, `caution`, `warning`, `error`, `danger` and `critical`.
- An optional action is passed through the `action` property, and clicks are reported by the `actionClick` event with the action's `id`.
- With `dismissible`, a close button emits `closeClicked`, which can be canceled with `preventDefault()`, followed by `closeAnimationCompleted`.
- `ix-application` has a new `banner` slot that places the banner above the application header. The top safe-area inset moves from the header to the banner while the banner is visible.

`ix-message-bar` is deprecated. Use `ix-system-banner` for application-wide messages or `ix-inline-notification` for contextual messages.
