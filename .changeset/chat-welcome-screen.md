---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add a Welcome screen and Prompt suggestions to the chat.

- `ix-chat` has a new `welcome` slot that is shown only while the chat has no messages. It is hidden automatically as soon as a message element is added to the default slot and shown again when all messages are removed.
- New `ix-chat-welcome` shows a `heading`, free content in the default slot and Prompt suggestions. Pass suggestions as `promptSuggestions` (`ChatPromptSuggestion[]` with `label`, optional `prompt` and `icon`); they render as secondary buttons and emit `suggestionSelect` with the selected item, so the application decides whether to fill the input or submit the prompt directly. Additional `ix-button variant="secondary"` elements can be placed in the `suggestions` slot; the application handles their `click` event.
- Follow-up prompts in the `follow-up` slot of `ix-chat-input` use `ix-button variant="secondary"` (or `ix-icon-button`).
- The `actions` slots of `ix-chat-ai-message` and `ix-chat-user-message` document the message-actions pattern: subtle tertiary icon buttons for copy, regenerate and feedback, and an overflow menu via `ix-dropdown`.
