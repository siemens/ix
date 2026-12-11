---
'@siemens/ix': minor
'@siemens/ix-react': minor
'@siemens/ix-angular': minor
'@siemens/ix-vue': minor
---

Add `update()` to the result of `toast()`, `showToast()` and `ToastService.show()`. It changes the title, message, type, icon or auto-close behavior of an open toast in place, so progress and state changes no longer need to close the toast and show a new one. The toast keeps its position and screen readers hear the change once instead of a new alert.

Only the settings that are passed change; passing a setting as `undefined` resets it to its default. Passing `autoClose` or `autoCloseDelay` restarts the auto-close countdown (`autoClose: false` stops it), while content-only updates leave the countdown untouched. React accepts React nodes and Angular accepts a `TemplateRef` as the updated message.

Changing `autoCloseDelay` on an `ix-toast` while it counts down now restarts the countdown with the new delay instead of closing the toast early. Closing a toast while it fades out after auto-close no longer fires `onClose` twice.

If you create your own objects typed as `ShowToastResult` (for example test mocks), add an `update` method to them.

Fixes #3045
