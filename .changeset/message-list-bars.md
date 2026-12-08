---
'@discord-mana/messages': minor
---

Add the chat's bars: `NewMessagesBar` ("12 new messages since 3:45 PM" with Mark As Read, including the estimated "50+" count), `JumpToPresentBar` (older messages or a reply, with its loading state) and `MessagesErrorBar` ("Messages Failed To Load" with Try Again), plus `MessagesWrapper` to place them over a message list. Buttons only show when their handler is passed. A forwarded message's footer now shows the client's relative date ("Tuesday", "Yesterday at …") and calls `onJumpToMessage` when clicked.
