---
'@siemens/ix': patch
---

Fix `ix-datetime-input` handling of a `format` with quoted text that contains time letters, such as `dd.MM.yyyy 'um' HH:mm` or `'Date:' yyyy/LL/dd HH:mm`. Picking a date or time could apply the wrong hour or be ignored.

Fixes #2906
