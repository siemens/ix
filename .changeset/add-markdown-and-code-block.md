---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add the `ix-markdown` component, including Angular, React and Vue wrappers.

`ix-markdown` renders Markdown (CommonMark and GitHub Flavored Markdown) with iX look and feel. Set the `markdown` property to render headings, paragraphs, lists, task lists, tables, block quotes, fenced code blocks, emphasis, strikethrough, images, links, thematic breaks and footnotes. It is built for AI chat output:

- **Streaming:** set `streaming` while the Markdown source grows. Partial content is shown immediately, completed blocks keep their DOM nodes (and focus), updates are coalesced per animation frame, and a final reconcile runs when `streaming` turns `false`. The host sets `aria-busy` while streaming. Unfinished tables and Directives are held back; to also close other unfinished syntax (for example `**bold` or a partial link) in the open block, pass a repair function via `options.repair` (`MarkdownRepair`, compatible with [`remend`](https://www.npmjs.com/package/remend): `{ repair: remend }`). iX ships no repair library.
- **Tables:** cells stay on one line and tables scroll horizontally, honor column alignment and offer copy-as-CSV and download buttons once complete. Labels are localizable with `i18nCopyTable` and `i18nDownloadTable`; styling is adjustable via `--ix-markdown-table-*` custom properties.
- **Footnotes:** adjacent footnote references (`[^1][^2]`) render as one inline `ix-chat-source-chip` listing the referenced definitions; no footnote section is appended. The footnote label becomes the source title (numeric labels like `[^1]` have none, the chip then shows `i18nSource`), the definition text its description, in which links stay clickable. Set `sources` (`MarkdownSource[]`, `{ id, title?, description?, url? }`) to provide sources by footnote label; they replace matching definitions and also resolve references without definition. While streaming, references without a definition yet are hidden.
- **Directives:** `:button[Label]{variant icon action}` (emits `actionClick`), `:pill[Label]`, `:icon{name}` and `:::callout{type heading}` render as iX components.
- **Options:** the `options` property takes one plain, shareable object with remark `plugins`, `components` that map Markdown node types or Directive names to a custom-element tag name or a factory (`MarkdownComponentFactory`, which can report actions through `emitAction`), `extensions`, `highlight` and `repair`. The related types are exported from `@siemens/ix`. To type remark plugins (`MarkdownPlugin`) and syntax nodes (`MdastNode`), install the optional peer dependencies `unified` (^11) and `@types/mdast` (^4).
- **Security:** rendering is safe by default. Raw HTML is shown as text (only `<br>` becomes a line break), links are limited to http(s), mailto and relative URLs and open in a new tab, images are limited to http(s) URLs, and Directives only pass allowlisted attributes. These rules also apply to plugin output. Content renders on the client only.

Fenced code blocks show a header with an optional filename (set in the fence meta, e.g. ` ```ts [answer.ts] `) and the language. The language is taken from the fence, falls back to the filename extension and otherwise shows "PlainText". Code is shown with line numbers and does not wrap; long lines scroll horizontally. A copy button copies the code (without line numbers) and confirms with a "Copied" tooltip. Pass a `highlight(code, language)` function (`CodeBlockHighlight`) via `options.highlight` to return a DOM node that replaces the plain code body, or `undefined` to keep plain text.

Syntax highlighting is opt-in through `options.highlight`; iX ships no highlighter. Use any highlighter, for example `highlight.js` (installed by you), and convert its HTML with the new `toSafeHighlightFragment` helper, which rebuilds the output as sanitized DOM without inserting HTML:

```ts
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import { toSafeHighlightFragment, type CodeBlockHighlight } from '@siemens/ix';

hljs.registerLanguage('typescript', typescript);

const highlight: CodeBlockHighlight = (code, language) => (language && hljs.getLanguage(language) ? toSafeHighlightFragment(hljs.highlight(code, { language, ignoreIllegals: true }).value) : undefined);

markdown.options = { highlight };
```

Code in languages the highlighter does not handle is shown as plain text. `hljs-*` tokens are colored with the iX code color tokens (`--si-sys-color-code-1` to `-12`).
