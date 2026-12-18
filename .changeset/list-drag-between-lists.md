---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

**ix-list**: Add `drag-group` to drag list items between draggable lists that share the same group. With the keyboard, a lifted item moves to the previous or next list with ArrowLeft and ArrowRight. The source list emits the new cancelable `itemTransfer` event; call `preventDefault()` to keep the DOM unchanged when application state renders the lists. Use `i18n-reorder-transferred` to customize the screen reader announcement.
