---
'@discord-mana/messages': minor
'@discord-mana/markdown': minor
'@discord-mana/tokens': patch
---

Add the forum post cards from Discord's client. `ForumPost` is a post in a forum's list layout and `ForumPostGridCard` is a post in the gallery layout and in media channels. Their pieces are exported on their own: `ForumTag` and `ForumTagOverflow` (the tag pills), `ForumPostTags`, `ForumPostAuthor`, `ForumPostMessagePreview`, `ForumPostMessageCount`, `ForumPostActivity`, `ForumPostDefaultReaction`, `ForumPostTopReaction`, `ForumPostMediaPreview`, `ForumPostMediaMosaic` and `MediaPostThumbnail`. The cards take the post's thread channel, its forum and its first message in the API's shapes as props, falling back to the new `resolveForumChannel`, `getForumPostFirstMessage` and `getForumPostReadState` resolvers. Clicking a card and reacting from it are opt-in handlers.

`Reaction` (one reaction pill, with `hideCount` and pixel sizing through `useChatFontScaling={false}`), `Reactions` and `FocusBlock` are now exported too. Markdown renderers get two new contexts, `forum-post` and `forum-post-grid`, and `@discord-mana/markdown` has matching `forumPost` and `forumPostGrid` presets.
