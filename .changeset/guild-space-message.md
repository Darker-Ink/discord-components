---
'@discord-mana/messages': minor
---

Render server space updates (message type 69, `GUILD_SPACE_MESSAGE`) like the client: the weekly gaming leaderboard (a competition started, a new leader, the winner with a crown), Popular Music's new top song, artist or listener, and who is using the whiteboard. Their links call the new `onOpenGuildSpace` action. Exports the `APIGuildSpaceData` types for the message's `guild_space_data`.
