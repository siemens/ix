---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add `resetDelay` to `ix-tooltip`. When a tooltip closes, another tooltip triggered by hover or focus within the next 500 ms opens without waiting for its `showDelay`. Set `resetDelay` on the closing tooltip to change this interval in milliseconds or set it to `0` to disable it.
