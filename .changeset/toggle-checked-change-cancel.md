---
'@siemens/ix': patch
---

**ix-toggle**: Document that calling `preventDefault()` on `checkedChange` reverts `checked` and `indeterminate` to their previous values, including changes made inside the handler. To apply a different value instead, set `checked` after the event has been dispatched.

Fixes #3048
