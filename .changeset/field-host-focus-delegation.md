---
'@siemens/ix': patch
---

**ix-input**, **ix-textarea**, **ix-number-input**, **ix-datetime-input**: Calling `focus()` on the element now focuses the native input, as does clicking a non-interactive part of the field, such as the label or helper text. `focusInput()` still works.

This aligns their focus behaviour with `ix-select`, `ix-date-input` and `ix-time-input`.

Fixes #3051
