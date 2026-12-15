---
'@siemens/ix': patch
---

Restore the hover and active colors of `ix-dropdown-button` for all variants, including the icon-only trigger. They were lost in v6 when the nested button became inert.

Fixes #3090
