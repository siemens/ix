---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add a Welcome screen to the chat.

- `ix-chat` has new `welcome-header`, `welcome-content` and `welcome-action` slots. They are laid out as a Welcome screen (greeting, prompt suggestions and secondary actions) that is shown only while the chat has no messages. It is hidden automatically as soon as a message element is added to the default slot and shown again when all messages are removed. Empty regions are not rendered.
- The application owns the Welcome content, for example a heading, Prompt suggestions as `ix-button variant="secondary"` and tertiary actions such as "Refresh prompts".
- Follow-up prompts in the `follow-up` slot of `ix-chat-input` use `ix-button variant="secondary"` (or `ix-icon-button`).
- The `actions` slots of `ix-chat-ai-message` and `ix-chat-user-message` document the message-actions pattern: subtle tertiary icon buttons for copy, regenerate and feedback, and an overflow menu via `ix-dropdown`.
