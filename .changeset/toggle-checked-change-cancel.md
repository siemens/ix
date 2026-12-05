---
'@siemens/ix': patch
---

**ix-toggle**: Document that calling `preventDefault()` on `checkedChange` restores the previous `checked` and `indeterminate` state, including a `checked` or `indeterminate` assignment made inside that handler. Set `checked` after the event has finished to keep an application-chosen value.

Fixes #3048
