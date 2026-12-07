import clsx from 'clsx';
import { Mask, MaskIDs, getGuildAcronym, useWindowFocused } from '@discord-mana/components';
import { isDataURL } from './guildProfileUtils';
import { useGuildProfileI18n } from './guildProfileI18n';
import { useGuildProfileAssets } from './resolvers';
import styles from './ClanGuildIcon.module.css';

export interface ClanGuildIconAcronymProps {
  guildName: string;
  iconSize: number;
  className?: string;
}

/** A server's acronym in the rounded square server tags use, for servers the client knows nothing about. */
export const ClanGuildIconAcronym = ({ guildName, iconSize, className }: ClanGuildIconAcronymProps) => (
  <Mask mask={MaskIDs.CLAN_ICON} width={iconSize} height={iconSize} className={className}>
    <div role="img" aria-label={guildName} className={clsx(styles.guildIconImage, styles.acronym)}>
      {getGuildAcronym(guildName)}
    </div>
  </Mask>
);

ClanGuildIconAcronym.displayName = 'ClanGuildIconAcronym';

export interface ClanGuildIconProps {
  guildId: string;
  guildName: string;
  /** The icon hash, or a `data:` URL. */
  guildIcon: string | null | undefined;
  iconSize: number;
  className?: string;
  acronymClassName?: string;
  /** Plays animated icons while the window has focus. */
  animate?: boolean;
}

/** A server's icon (or acronym) in the rounded square server tags and server profiles use. */
export const ClanGuildIcon = ({
  guildId,
  guildName,
  guildIcon,
  iconSize,
  className,
  acronymClassName,
  animate,
}: ClanGuildIconProps) => {
  const i18n = useGuildProfileI18n();
  const assets = useGuildProfileAssets();
  const focused = useWindowFocused();
  const src = isDataURL(guildIcon)
    ? guildIcon
    : guildIcon != null
      ? assets.guildIconURL({ guildId, icon: guildIcon, size: iconSize, canAnimate: animate === true && focused })
      : null;
  if (src == null)
    return (
      <Mask mask={MaskIDs.CLAN_ICON} width={iconSize} height={iconSize} className={className}>
        <div
          role="img"
          aria-label={guildName === '?' ? i18n.UNKNOWN_SERVER : guildName}
          className={clsx(styles.guildIconImage, styles.acronym, acronymClassName)}
        >
          {getGuildAcronym(guildName)}
        </div>
      </Mask>
    );
  return (
    <Mask mask={MaskIDs.CLAN_ICON} width={iconSize} height={iconSize} className={className}>
      <img src={src} alt={guildName} className={styles.guildIconImage} />
    </Mask>
  );
};

ClanGuildIcon.displayName = 'ClanGuildIcon';
