---
'@siemens/ix': patch
---

Keep right-aligned content inside `ix-content` from shifting when a scrollbar appears, and place the scrollbar on the edge of the content area. Where the scrollbar takes no space, an 8px strip stays reserved. Set `--ix-content--scrollbar-gutter: auto` on `ix-content` to reserve that space only while a scrollbar is shown.

Fixes #3069
