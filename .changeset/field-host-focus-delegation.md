---
'@siemens/ix': patch
---

**ix-input**, **ix-textarea**, **ix-number-input**, **ix-datetime-input**: Calling `focus()` on the element now focuses the native input, matching `ix-select`, `ix-date-input` and `ix-time-input`. `focusInput()` keeps working.

Fixes #3051
