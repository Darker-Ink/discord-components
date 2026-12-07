---
'@discord-mana/messages': minor
---

Add the thread card under messages that started a thread, like the client's: the thread's name, its message count, its last message and how long ago, or a notice when it's archived or empty, with the thread line from the avatar. `Message` takes the thread through the new `thread` prop (falling back to the API's `message.thread`) and its last message through `threadMostRecentMessage` or the `getThreadMostRecentMessage` resolver; clicking the card calls `onOpenThread`. Exports `ThreadMessageAccessory` and the `APIThreadChannel` and `APIThreadMetadata` types.
