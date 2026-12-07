/** The icons in front of system messages, by event. */
export const SYSTEM_MESSAGE_ICONS = {
  CALL: new URL('../assets/system-message/call.svg', import.meta.url).href,
  CALL_MISSED: new URL('../assets/system-message/call-missed.svg', import.meta.url).href,
  DISCOVERY_DISQUALIFIED: new URL('../assets/system-message/discovery-disqualified.svg', import.meta.url).href,
  DISCOVERY_REQUALIFIED: new URL('../assets/system-message/discovery-requalified.svg', import.meta.url).href,
  JOIN: new URL('../assets/system-message/join.svg', import.meta.url).href,
  LEAVE: new URL('../assets/system-message/leave.svg', import.meta.url).href,
};

/** AutoMod's avatar on its alert messages. */
export const AUTOMOD_AVATAR = new URL('../assets/system-message/automod-avatar.png', import.meta.url).href;

/** The background of the welcome card under a new role subscription. */
export const WELCOME_CARD_BACKGROUND = new URL('../assets/system-message/welcome-card.svg', import.meta.url).href;
