---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add the `ix-chat-source-chip` component, including Angular, React and Vue wrappers, to show the sources of an AI answer.

Set `sources` to an array of `ChatSource` objects (`{ title?, description?, url? }`, exported from `@siemens/ix`; each source needs a title or a description) and place the chip in the `sources` slot of `ix-chat-ai-message`. The chip shows the title of the first source followed by "+N" for the remaining sources, or the `label` if set. If the first source has no title, `i18nSource` (default "Source") is shown instead, and sources without title list their description. Long titles truncate while the count stays visible. Clicking the chip opens a popover that lists all sources: sources with a URL are links that open in a new tab, the others are shown as plain text. Clicking a link emits the cancelable `sourceClick` event. Set `inline` for the compact variant used inside text, as rendered by `ix-markdown` for footnote references.
