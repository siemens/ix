---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add `resetDelay` to `ix-tooltip`. When users hover over or focus another tooltip's trigger, that tooltip skips its `showDelay` while the first tooltip is visible and for 500 ms after it closes. Set `resetDelay` on the first tooltip to change this interval in milliseconds. With `resetDelay` set to `0`, the tooltip clears any previous interval when it closes and starts no new interval. This applies only to separate `ix-tooltip` elements.
