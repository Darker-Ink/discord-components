import clsx from 'clsx';
import { Anchor, Text, Tooltip, isThemeDark } from '@discord-mana/components';
import { LinkExternalSmallIcon } from '@discord-mana/icons';
import { getDefaultConnectedAccountIconURL } from '@discord-mana/icons/artwork';
import { useMessageActions } from '../MessageComponents/MessageActions';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { useUserProfileThemeContext } from './theme';
import type { APIConnectedAccount } from './types';
import { useUserProfileActions } from './UserProfileActions';
import { useUserProfileI18n } from './userProfileI18n';
import styles from './ConnectedAccounts.module.css';

type PlatformUrl = (account: APIConnectedAccount) => string;

const byName =
  (base: string): PlatformUrl =>
  ({ name }) =>
    `${base}${encodeURIComponent(name)}`;
const byId =
  (base: string): PlatformUrl =>
  ({ id }) =>
    `${base}${encodeURIComponent(id)}`;

/** Connection platforms the client lists: their names and, when they have one, the account's profile URL. */
export const CONNECTED_ACCOUNT_PLATFORMS: Record<string, { name: string; getPlatformUserUrl?: PlatformUrl }> = {
  twitch: { name: 'Twitch', getPlatformUserUrl: byName('https://www.twitch.tv/') },
  youtube: { name: 'YouTube', getPlatformUserUrl: byId('https://www.youtube.com/channel/') },
  battlenet: { name: 'Battle.net' },
  bluesky: {
    name: 'Bluesky',
    getPlatformUserUrl: ({ id }) => `https://bsky.app/profile/${encodeURIComponent(id).replaceAll('%3A', ':')}`,
  },
  bungie: { name: 'Bungie.net' },
  skype: { name: 'Skype', getPlatformUserUrl: byId('skype:') },
  leagueoflegends: { name: 'League of Legends' },
  steam: { name: 'Steam', getPlatformUserUrl: byId('https://steamcommunity.com/profiles/') },
  reddit: { name: 'Reddit', getPlatformUserUrl: byName('https://www.reddit.com/u/') },
  facebook: { name: 'Facebook' },
  twitter: { name: 'X', getPlatformUserUrl: byName('https://x.com/') },
  spotify: { name: 'Spotify', getPlatformUserUrl: byId('https://open.spotify.com/user/') },
  xbox: { name: 'Xbox' },
  github: { name: 'GitHub', getPlatformUserUrl: byName('https://github.com/') },
  playstation: { name: 'PlayStation Network' },
  epicgames: { name: 'Epic Games' },
  riotgames: { name: 'Riot Games' },
  roblox: { name: 'Roblox', getPlatformUserUrl: byId('https://roblox.com/users/') },
  paypal: { name: 'PayPal' },
  ebay: { name: 'eBay', getPlatformUserUrl: byName('https://www.ebay.com/usr/') },
  tiktok: { name: 'TikTok', getPlatformUserUrl: byName('https://www.tiktok.com/@') },
  instagram: { name: 'Instagram', getPlatformUserUrl: byName('https://www.instagram.com/') },
  letterboxd: { name: 'Letterboxd', getPlatformUserUrl: byName('https://letterboxd.com/') },
  mastodon: { name: 'Mastodon', getPlatformUserUrl: ({ id }) => id },
  crunchyroll: { name: 'Crunchyroll' },
  domain: { name: 'Domain', getPlatformUserUrl: ({ id }) => `https://${id}` },
  'amazon-music': { name: 'Amazon Music' },
};

const ConnectedAccount = ({ account }: { account: APIConnectedAccount }) => {
  const i18n = useUserProfileI18n();
  const resolvers = useMessageResolvers();
  const { openLink } = useMessageActions();
  const { onOpenConnection } = useUserProfileActions();
  const { theme } = useUserProfileThemeContext();
  const platform = CONNECTED_ACCOUNT_PLATFORMS[account.type];
  const platformName = platform?.name ?? account.type;
  const iconSrc =
    resolvers.getConnectedAccountIconURL?.(account.type, isThemeDark(theme) ? 'dark' : 'light') ??
    getDefaultConnectedAccountIconURL(account.type) ??
    undefined;
  const url = platform?.getPlatformUserUrl?.(account);
  const name = (
    <Tooltip text={account.name} overflowOnly>
      <Text variant="body-sm/normal" className={styles.accountNameText}>
        {account.name}
      </Text>
    </Tooltip>
  );
  return (
    <li className={styles.connection}>
      <Tooltip text={platformName}>
        <div className={styles.platformIconContainer}>
          <img alt={i18n.PLATFORM_LOGO(platformName)} className={styles.platformIcon} src={iconSrc} />
        </div>
      </Tooltip>
      <div className={styles.connectionInfo}>
        <div>
          {url != null ? (
            <Anchor
              href={url}
              className={styles.platformUrlAnchor}
              useDefaultUnderlineStyles={false}
              aria-label={`${platformName}, ${account.name}, ${i18n.OPEN_IN_BROWSER}`}
              onClick={
                onOpenConnection != null || openLink != null
                  ? (event) => {
                      event.preventDefault();
                      if (onOpenConnection != null) onOpenConnection(url);
                      else openLink?.(url);
                    }
                  : undefined
              }
            >
              <div className={styles.accountName}>
                {name}
                <LinkExternalSmallIcon size="xs" color="currentColor" className={styles.linkIcon} />
              </div>
            </Anchor>
          ) : (
            name
          )}
        </div>
        <div className={styles.metadata} />
      </div>
    </li>
  );
};

ConnectedAccount.displayName = 'ConnectedAccount';

/** A profile's connected accounts, each linking to the account on its platform. */
export const UserProfileConnections = ({
  connectedAccounts,
  className,
}: {
  connectedAccounts: APIConnectedAccount[];
  className?: string;
}) => (
  <div className={clsx(styles.container, className)}>
    <ul className={styles.connectionList}>
      {connectedAccounts.map((account) => (
        <ConnectedAccount key={`${account.type}:${account.id}`} account={account} />
      ))}
    </ul>
  </div>
);

UserProfileConnections.displayName = 'UserProfileConnections';
