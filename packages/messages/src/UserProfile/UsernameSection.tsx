import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Clickable, HiddenVisually, Text, Tooltip, textVariantClassNames } from '@discord-mana/components';
import { DisplayNameEffectDisplayTypes } from '../DisplayNameStyles/displayNameStyles';
import { useDisplayNameStyles, type DisplayNameStylesInput } from '../DisplayNameStyles/useDisplayNameStyles';
import { UserNameWithEffects } from '../DisplayNameStyles/UserNameWithEffects';
import { BotTag, BotTagTypes } from '../Message/BotTag';
import { UserGuildTag } from './GuildTag';
import type { APIProfileUser, APIUserPrimaryGuild } from './types';
import { useUserProfileI18n } from './userProfileI18n';
import nameTagStyles from './NameTag.module.css';
import styles from './UsernameSection.module.css';
import userTagStyles from './UserTag.module.css';

const DISPLAY_NAME_VARIANTS = { sm: 'heading-lg/semibold', lg: 'heading-xl/semibold' } as const;

const VERIFIED_BOT_FLAG = 1 << 16;
const SYSTEM_USER_ID = '643945264868098049';

/** The tag a bot or system user gets next to its name, if any. */
export const getUserBotTagType = (user: Pick<APIProfileUser, 'id' | 'bot' | 'system'>) =>
  user.system === true || user.id === SYSTEM_USER_ID
    ? BotTagTypes.SYSTEM_DM
    : user.bot === true
      ? BotTagTypes.BOT
      : null;

const isVerifiedBot = (user: APIProfileUser) => ((user.public_flags ?? user.flags ?? 0) & VERIFIED_BOT_FLAG) !== 0;

const hasUniqueUsername = (user: APIProfileUser) => user.discriminator == null || user.discriminator === '0';

/** The username line: the unique username, or `name#1234` for legacy users and bots. */
export const UserProfileUserTag = ({ user, className }: { user: APIProfileUser; className?: string }) => {
  const usernameClassName = clsx(styles.userTagUsername, textVariantClassNames['body-sm/normal']);
  if (hasUniqueUsername(user))
    return (
      <div className={clsx(userTagStyles.info, className)}>
        <span className={usernameClassName}>{user.username}</span>
      </div>
    );
  // Legacy usernames keep their discriminator; webhooks have none to show.
  return (
    <div className={clsx(className, nameTagStyles.nameTag)}>
      <span className={clsx(nameTagStyles.username, usernameClassName)}>{user.username}</span>
      {user.discriminator !== '0000' && user.discriminator != null ? (
        <span className={styles.userTagDiscriminator}>#{user.discriminator}</span>
      ) : null}
    </div>
  );
};

UserProfileUserTag.displayName = 'UserProfileUserTag';

const Pronouns = ({ pronouns, className }: { pronouns: string; className?: string }) => {
  const i18n = useUserProfileI18n();
  return (
    <Text className={clsx(styles.pronouns, className)} variant="body-sm/normal" color="text-strong">
      <HiddenVisually tag="span">{i18n.PRONOUNS_LABEL(pronouns)}</HiddenVisually>
      <span aria-hidden="true">{pronouns}</span>
    </Text>
  );
};

Pronouns.displayName = 'Pronouns';

export interface UserProfileUsernameSectionProps {
  user: APIProfileUser;
  displayName: string;
  className?: string;
  /** Opens the full profile from the name. */
  onClickName?: () => void;
  displayNameSize?: 'sm' | 'lg';
  /** The display name's font, effect and colors; defaults to the user's `display_name_styles`. */
  displayNameStyles?: DisplayNameStylesInput;
  /** After the display name (the note button). */
  displayNameTrailing?: ReactNode;
  pronouns?: string | null;
  /** Overrides the user's server tag (previews); defaults to `user.primary_guild`. */
  primaryGuild?: APIUserPrimaryGuild | null;
  /** After the username line (badges). */
  trailing?: ReactNode;
}

/** The display name, then the username, pronouns, server tag and badges. */
export const UserProfileUsernameSection = ({
  user,
  displayName,
  className,
  onClickName,
  displayNameSize = 'sm',
  displayNameStyles: displayNameStylesProp,
  displayNameTrailing,
  pronouns,
  primaryGuild,
  trailing,
}: UserProfileUsernameSectionProps) => {
  const i18n = useUserProfileI18n();
  const botTagType = getUserBotTagType(user);
  const botTag =
    botTagType != null ? <BotTag type={botTagType} verified={isVerifiedBot(user)} className={styles.botTag} /> : null;
  const displayNameStyles = useDisplayNameStyles(user, null, displayNameStylesProp);
  const name =
    displayNameStyles != null ? (
      <Text variant={DISPLAY_NAME_VARIANTS[displayNameSize]}>
        <UserNameWithEffects
          userName={displayName}
          displayNameStyles={displayNameStyles}
          effectDisplayType={DisplayNameEffectDisplayTypes.ANIMATED}
          textClassName={styles.displayName}
          shouldWrap
          loop
          inProfile
          shouldUnderlineOnHover={onClickName != null}
          appendedInlineContent={botTag != null ? <> {botTag}</> : null}
        />
      </Text>
    ) : (
      <Text className={clsx(styles.displayName, styles.noStyles)} variant={DISPLAY_NAME_VARIANTS[displayNameSize]}>
        {displayName} {botTag}
      </Text>
    );
  const hasPronouns = pronouns != null && pronouns.length > 0;
  const userTag = (
    <UserProfileUserTag user={user} className={clsx(styles.userTag, textVariantClassNames['body-sm/normal'])} />
  );
  return (
    <div className={className}>
      <div className={clsx(styles.displayNameRow, displayNameSize === 'lg' && styles.lg)}>
        {onClickName != null ? (
          <Clickable onClick={onClickName} className={styles.clickable}>
            {name}
          </Clickable>
        ) : (
          name
        )}
        {displayNameTrailing != null && displayNameTrailing !== false && (
          <div className={styles.displayNameTrailing}>{displayNameTrailing}</div>
        )}
      </div>
      <div
        className={clsx(styles.usernameAndPronounsRow, {
          [styles.hasPronouns]: hasPronouns,
          [styles.isBot]: botTagType != null,
        })}
      >
        {onClickName != null ? (
          <Clickable onClick={onClickName} className={clsx(styles.userTagClickable, styles.clickable)}>
            {userTag}
          </Clickable>
        ) : (
          userTag
        )}
        {hasPronouns && (
          <>
            <div aria-hidden="true" className={styles.dotSpacer} />
            <Tooltip text={i18n.PRONOUNS} delay={300} ariaHidden>
              <span className={styles.pronounsTooltip}>
                <Pronouns
                  pronouns={pronouns}
                  className={clsx(styles.userTag, textVariantClassNames['body-sm/normal'])}
                />
              </span>
            </Tooltip>
          </>
        )}
        <UserGuildTag
          primaryGuild={primaryGuild !== undefined ? primaryGuild : user.primary_guild}
          textVariant="body-xs/normal"
          className={styles.guildTagPill}
        />
        {trailing}
      </div>
    </div>
  );
};

UserProfileUsernameSection.displayName = 'UserProfileUsernameSection';
