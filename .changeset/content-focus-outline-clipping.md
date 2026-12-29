---
'@siemens/ix': patch
---

**ix-content**: Focus outlines of elements placed at the edges of the content area (for example an `ix-input` aligned to the left) are no longer clipped. Content and the slotted header keep their position. Overflowing or scrolled content, absolutely positioned children and the scrollbar now reach 4px further into the surrounding spacing. In compact density the spacing below the content grows from 2px to 4px.

Fixes #3081
