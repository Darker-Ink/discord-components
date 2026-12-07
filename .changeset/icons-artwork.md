---
'@discord-mana/icons': minor
---

Hold all of Discord's artwork that discord-mana uses, so replacing this package replaces all of it. New `@discord-mana/icons/artwork` entry with the connection logos (`CONNECTED_ACCOUNT_ICONS`), file type icons (`FILE_ICONS`), system message icons, AutoMod's avatar, sticker frames, expression picker and chat input images, the server tag badge presets (`GUILD_TAG_BADGES` and related constants) and the URLs of artwork the client loads from its CDN (`RIVE_ANIMATION_URLS` and others). The images ship as files under `@discord-mana/icons/assets/`, and the chat input's Lottie animations are in the lazily loaded `@discord-mana/icons/lottie` entry. Also adds the icons and illustrations Discord draws inline in its components, such as `ReplyIcon`, `FlowerStarIcon`, `PartnerIcon` and `RoleSubscriptionBadgeIllustration`.
