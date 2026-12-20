---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add `ix-system-banner` for application-wide messages, for example "Connection lost" or "Maintenance scheduled".

- Seven variants: `information`, `success`, `caution`, `warning`, `error`, `danger` and `critical`.
- The status icon is optional and shown with `hasIcon`. Without it, the status is still announced to screen readers.
- `message` is a text fallback that the default slot replaces. `ariaLabelIcon` and `ariaLabelCloseButton` override the default English labels.
- An optional action is passed through the `action` property, and clicks are reported by the `actionClick` event, whose detail is the clicked action object.
- With `dismissible`, a close button emits `closeClick`, which can be canceled with `preventDefault()`, followed by `closeAnimationCompleted`.
- `ix-application` has a new `banner` slot that places the banner above the application header. While the banner is visible, it takes the top safe-area inset from the header and respects the left and right insets. When the banner closes with focus on its close button, focus moves to the main content.

`ix-message-bar` is deprecated. Use `ix-system-banner` for application-wide messages or `ix-inline-notification` for contextual messages. `ix-inline-notification` is added in a separate change.
