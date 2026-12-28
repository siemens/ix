---
'@siemens/ix': minor
---

Add `href`, `target` and `rel` to `ix-dropdown-item`. When `href` is set, the item renders a native anchor that covers the whole item, so the browser shows the link preview, offers the link context menu and handles modifier and middle clicks. <kbd>Enter</kbd> and <kbd>Space</kbd> follow the link, `itemClick` is still emitted, and canceling the click with `preventDefault()` stops the navigation. A disabled item renders no `href`.

`ix-breadcrumb` passes the `href`, `target` and `rel` of items hidden in the previous-items dropdown to their dropdown items, so these items follow their links like visible ones. A change to an item's `label`, `href`, `target` or `rel` updates its entry in the dropdown.

Fixes #2857
