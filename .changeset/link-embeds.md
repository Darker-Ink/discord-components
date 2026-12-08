---
'@discord-mana/messages': minor
'@discord-mana/markdown': minor
'@discord-mana/icons': minor
'@discord-mana/tokens': patch
---

Draw the cards Discord shows for links in a message's content. Invite links (`discord.gg/…`, `discord.com/invite/…`) get the invite card: the server's profile with Join (Go to Server or Accept for members), the compact card for Hubs and voice channels, group DM and friend invites, and the loading, invalid, banned and failed states. Server template links (`discord.new/…`, `discord.com/template/…`) get the template card, and the markdown renderer draws build override links (`discord.com/__development/link?s=…`) as their card. The data comes from the new `getInvite`, `getGuildTemplate`, `getBuildOverride` and `getCurrentBuildOverride` resolvers (links without their resolver stay plain links), and buttons show when their action (`onAcceptInvite`, `onUseGuildTemplate`, `onApplyBuildOverride`…) is given. `<Message renderCodedLinks={false}>` leaves the cards out. The cards are also exported on their own (`InviteEmbed`, `GuildTemplateEmbed`, `BuildOverrideEmbed`, `InviteButton`…), with `getCodedLinks` to find the links. Server profiles get the Accept button for invites that grant roles (`GuildProfileCTATypes.ACCEPT_ROLES`). Adds `ServerTemplateIcon` and `BuildOverrideIllustration` to `@discord-mana/icons`.
