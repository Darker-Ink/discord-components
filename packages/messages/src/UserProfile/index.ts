export * from './types';
export {
  PremiumTypes,
  getAvatarDecoration,
  getCustomStatus,
  getDisplayProfile,
  getPresenceStatus,
  getPrimaryGuild,
  getUserDisplayName,
  type DisplayProfile,
} from './profile';
export * from './assets';
export { useProfileAssets, type ProfileAssets, type UserProfileResolvers } from './resolvers';
export {
  USER_PROFILE_SPECS,
  UserProfileThemeContext,
  UserProfileThemeTypes,
  useImagePalette,
  useProfileThemeColors,
  useProfileThemeStyle,
  useUserProfileThemeContext,
  type UserProfileSpecs,
  type UserProfileThemeContextValue,
  type UserProfileThemeType,
} from './theme';
export {
  DEFAULT_USER_PROFILE_I18N,
  UserProfileI18nContext,
  useUserProfileI18n,
  type UserProfileI18n,
} from './userProfileI18n';
export {
  UserProfileActionsContext,
  useUserProfileActions,
  type SpotifyButton,
  type SpotifyLinkTarget,
  type UserProfileActions,
  type UserProfileInteractionSource,
} from './UserProfileActions';
export { UserProfileThemeContainer, type UserProfileThemeContainerProps } from './UserProfileThemeContainer';
export { Banner, UserBanner, type BannerCutout, type BannerProps, type UserBannerProps } from './UserBanner';
export {
  UserProfileAvatar,
  useAnimateOnHover,
  useDecorationAnimation,
  type UserProfileAvatarProps,
} from './UserProfileAvatar';
export {
  BannerButton,
  UserProfileHeaderButtons,
  UserProfileOverflowMenuButton,
  UserProfileRelationshipButton,
  type BannerButtonProps,
} from './HeaderButtons';
export {
  GuildTagBadge,
  GuildTagChip,
  MessageGuildTagChip,
  UserGuildTag,
  type GuildTagBadgeSize,
  type GuildTagBadgeValue,
  type GuildTagChipProps,
  type UserGuildTagProps,
} from './GuildTag';
export {
  UserProfileUserTag,
  UserProfileUsernameSection,
  getUserBotTagType,
  type UserProfileUsernameSectionProps,
} from './UsernameSection';
export {
  BadgeMiniTooltip,
  UserProfileBadges,
  type BadgeMiniTooltipProps,
  type UserProfileBadgesProps,
} from './ProfileBadges';
export {
  UserBio,
  UserProfileBioSection,
  UserProfileMutuals,
  UserProfileNoteButton,
  UserProfileRoleList,
  UserProfileSection,
  type UserProfileBioSectionProps,
  type UserProfileModalTabSection,
  type UserProfileMutualsProps,
  type UserProfileNoteButtonProps,
  type UserProfileRoleListProps,
  type UserProfileSectionProps,
} from './ProfileSections';
export {
  CustomStatusBubble,
  CustomStatusToolbar,
  UserProfileCustomStatus,
  type CustomStatusBubbleProps,
  type UserProfileCustomStatusProps,
} from './CustomStatusBubble';
export { CONNECTED_ACCOUNT_PLATFORMS, UserProfileConnections } from './ConnectedAccounts';
export {
  getSnowflakeDate,
  isNonUserBot,
  omitUserProfileDataProps,
  pickUserProfileDataProps,
  useUserProfileData,
  type UserProfileData,
  type UserProfileDataProps,
} from './useUserProfileData';
export {
  UserPopout,
  UserProfileAddAppButton,
  getApplicationInstallURL,
  type UserPopoutMessageInputProps,
  type UserPopoutProps,
} from './UserPopout';
export { UserProfileFetchErrorNotice, UserProfileModal, type UserProfileModalProps } from './UserProfileModal';
export {
  ProfileEffectAnimationTypes,
  ProfileEffectRestartMethods,
  ProfileEffects,
  type ProfileEffectRestartMethod,
  type ProfileEffectsProps,
} from './ProfileEffects';
export { UserProfileActivityCard, type UserProfileActivityCardProps } from './UserProfileActivityCard';
export { UserProfileActivities, type UserProfileActivitiesProps } from './UserProfileActivitySection';
export {
  formatElapsed,
  getActivityHeading,
  getActivityPlatform,
  getLiveActivities,
  isSpotifyActivity,
} from './activities';
export { UserPopoutContainer, type UserPopoutContainerProps } from './UserPopoutContainer';
export {
  openUserProfileModal,
  useOpenUserProfileModal,
  type OpenUserProfileModalOptions,
} from './openUserProfileModal';
export {
  ActivityStatus,
  type ActivityStatusProps,
  type ActivityStatusTextSize,
  type ApplicationStream,
} from './ActivityStatus';
export {
  UserProfileEmptyState,
  UserProfileMutualFriendsTab,
  UserProfileMutualGuildsTab,
  type UserProfileMutualFriend,
  type UserProfileMutualGuild,
} from './UserProfileMutuals';
export {
  CONNECTED_ACCOUNT_ICONS,
  GUILD_TAG_BADGES,
  GUILD_TAG_BADGE_COLOR_PRESETS,
  GUILD_TAG_BADGE_ORDER,
  GUILD_TAG_BADGE_PACKS,
  GuildTagBadgePresets,
  getDefaultConnectedAccountIconURL,
  type GuildTagBadgeData,
  type GuildTagBadgePreset,
  type GuildTagBadgeTintSlot,
} from '@discord-mana/icons/artwork';
export {
  getGuildTagBadgePresetSVG,
  getGuildTagBadgePresetURL,
  type GuildTagBadgePresetOptions,
} from './guildTagBadges';
export { ProfileFrame, getProfileFrameStyle, useProfileFrameFadeIn, type ProfileFrameProps } from './ProfileFrame';
export {
  PROFILE_WIDGET_MAX_GAMES,
  ProfileWidgetDataContext,
  getProfileWidgetTitle,
  isApplicationWidget,
  isGamesWidget,
  normalizeProfileWidgets,
  useApplicationWidgetData,
  useApplicationWidgetLookup,
  useWidgetGame,
  useWidgetGameLookup,
  type ProfileApplicationWidget,
  type ProfileApplicationWidgetData,
  type ProfileGamesWidget,
  type ProfileWidgetDataContextValue,
  type ProfileWidgetDataProps,
} from './widgets';
export {
  ProfileWidget,
  UserProfileStackedWidgetPreviews,
  UserProfileWidgetsTab,
  type ProfileWidgetProps,
  type UserProfileStackedWidgetPreviewsProps,
  type UserProfileWidgetsTabProps,
} from './ProfileWidgets/UserProfileWidgets';
