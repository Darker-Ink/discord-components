---
'@discord-mana/messages': minor
---

System messages: `<Message>` renders every message type the client draws as a system message, the way the client does.

- Joins (with the 13 welcome lines, app joins and the "Wave to say hi!" sticker button), pins, boosts and boost levels, DM and group DM calls (missed, ongoing with "Join the call", durations), group DM members, names and icons, followed channels, Discovery notices, threads and thread starters, Stage events, poll results, role subscription purchases and renewals, server shop purchases, app subscriptions, safety alerts (security actions, raids, false alarms), live streams and voice hangouts, apps added to group DMs, channels linked to game lobbies, report-to-mod actions, friend requests and join request notifications.
- `MessageType` gains the grace period, incident and purchase notification types; `UndocumentedMessageType` lists the client-only types, and `USER_MESSAGE_TYPES` now matches the client's.
- `APIMessage` gains `call`, `role_subscription_data`, `purchase_notification`, `guild_id` and `actor`; channels gain `can_send_messages` and `recipients`, guilds `system_channel_flags`, and the resolvers `getPlayingActivityName`.
- New `MessageActions` callbacks for the links and buttons: `onClickUser`, `onJumpToMessage`, `onOpenPins`, `onWave`, `onJoinCall`, `onJoinStream`, `onOpenThread`, `onViewThreads`, `onOpenGuild`, `onOpenGuildSettings`, `onEditGroup`, `onClickBoost`, `onOpenRoleSubscriptions` and `onOpenGuildProduct`.
- `SystemMessage`, `SystemMessageContent`, `SystemMessageUsername`, the strings (`SystemMessageI18nContext`) and the welcome stickers are exported. Icons, the AutoMod avatar and the welcome stickers' first frames are bundled; nothing loads from Discord's CDN.
