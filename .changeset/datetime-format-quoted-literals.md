---
'@siemens/ix': patch
---

**ix-datetime-input**: Fix handling of a `format` with quoted text that contains time letters, such as `dd.MM.yyyy 'um' HH:mm`, `'Date:' yyyy/LL/dd HH:mm` or `yyyy-MM-dd'at'HH:mm`. Picking a date or time could apply the wrong hour or be ignored, and `minDate` and `maxDate` could be ignored.

Also fix the calendar not disabling days outside `minDate` and `maxDate` when they include a time.

Fixes #2906
