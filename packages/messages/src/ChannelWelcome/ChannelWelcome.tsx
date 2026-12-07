import type { ComponentType, HTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { Button, Heading, Text, tokens } from '@discord-mana/components';
import {
  AppsIcon,
  AppsLockIcon,
  ChatIcon,
  GroupIcon,
  PencilIcon,
  TextIcon,
  TextLockIcon,
  ThreadIcon,
} from '@discord-mana/icons';
import { useMessageI18n } from '../Message/messageI18n';
import markupStyles from '../markup/markup.module.css';
import buttonStyles from './ChannelWelcomeButtons.module.css';
import privateStyles from './PrivateChannelWelcome.module.css';
import threadStyles from './ThreadWelcome.module.css';
import styles from './ChannelWelcome.module.css';

/** The channel types the welcome distinguishes (Discord's channel type numbers). */
export const ChannelWelcomeChannelTypes = {
  GUILD_TEXT: 0,
  GUILD_VOICE: 2,
  GUILD_ANNOUNCEMENT: 5,
  ANNOUNCEMENT_THREAD: 10,
  PUBLIC_THREAD: 11,
  PRIVATE_THREAD: 12,
  GUILD_STAGE_VOICE: 13,
  GUILD_FORUM: 15,
  GUILD_MEDIA: 16,
  GUILD_APP: 21,
} as const;

const { GUILD_VOICE, GUILD_STAGE_VOICE, GUILD_APP, ANNOUNCEMENT_THREAD, PUBLIC_THREAD, PRIVATE_THREAD } =
  ChannelWelcomeChannelTypes;

const PREFIXED_TYPES = new Set<number>([0, 5, 15, 16, 21]);

/** The channel as the API sends it; only these fields are read. */
export interface ChannelWelcomeChannel {
  id: string;
  name?: string | null;
  type: number;
  topic?: string | null;
}

/** The client's channel name for headings: text channels get a "#". */
const getChannelName = (channel: ChannelWelcomeChannel, withPrefix: boolean) => {
  const name = channel.name ?? '';
  return withPrefix && PREFIXED_TYPES.has(channel.type) ? `#${name}` : name;
};

export interface ChannelWelcomeContainerProps extends HTMLAttributes<HTMLDivElement> {
  /** Gives the container the chat's item id (`chat-messages-<id>-<id>`). */
  channelId: string;
}

/** The welcome's column at the top of the chat. */
export const ChannelWelcomeContainer = ({ className, channelId, children, ...props }: ChannelWelcomeContainerProps) => (
  <div className={clsx(className, styles.container)} id={`chat-messages-${channelId}-${channelId}`} {...props}>
    {children}
  </div>
);

ChannelWelcomeContainer.displayName = 'ChannelWelcomeContainer';

export interface ChannelWelcomeIconProps {
  /** A private channel: the icon gets a lock. */
  locked?: boolean;
  channelType?: number;
}

/** The channel icon in a circle: a text channel's "#", a voice channel's chat bubble, or an app channel's grid. */
export const ChannelWelcomeIcon = ({ locked = false, channelType }: ChannelWelcomeIconProps) => {
  const voice = channelType === GUILD_VOICE || channelType === GUILD_STAGE_VOICE;
  const Icon =
    channelType === GUILD_APP
      ? locked
        ? AppsLockIcon
        : AppsIcon
      : voice
        ? ChatIcon
        : locked
          ? TextLockIcon
          : TextIcon;
  return (
    <div className={clsx(styles.emptyChannelIcon, styles.emptyChannelIconComponent)}>
      <Icon color={tokens.colors.ICON_STRONG} size="custom" width={42} height={42} />
    </div>
  );
};

ChannelWelcomeIcon.displayName = 'ChannelWelcomeIcon';

export interface ChannelWelcomeHeaderProps {
  children?: ReactNode;
  className?: string;
}

/** "Welcome to #channel!" */
export const ChannelWelcomeHeader = ({ children, className }: ChannelWelcomeHeaderProps) => (
  <Heading aria-hidden="true" className={clsx(className, styles.header)} variant="heading-xxl/semibold">
    {children}
  </Heading>
);

ChannelWelcomeHeader.displayName = 'ChannelWelcomeHeader';

export interface ChannelWelcomeDescriptionProps {
  children?: ReactNode;
  className?: string;
}

/** The line under the heading. */
export const ChannelWelcomeDescription = ({ children, className }: ChannelWelcomeDescriptionProps) => (
  <Text variant="body-md/normal" color="none" className={clsx(styles.description, className)}>
    {children}
  </Text>
);

ChannelWelcomeDescription.displayName = 'ChannelWelcomeDescription';

export interface ChannelWelcomeProps {
  channel: ChannelWelcomeChannel;
  /**
   * The private channel variant (lock icon, "private" in the description, Add members or roles). The client
   * shows it to members who can manage the channel's roles.
   */
  isPrivate?: boolean;
  /** Shows "Edit Channel" (the client checks Manage Channels). */
  onEditChannel?: () => void;
  /** Shows "Add members or roles" on a private channel. */
  onAddMembers?: () => void;
  /** Renders the topic (the client parses it as markdown); without it the raw text shows. */
  renderTopic?: (topic: string) => ReactNode;
  /** A private channel's members and roles, after the buttons. */
  members?: ReactNode;
  className?: string;
}

/** The top of a text channel's chat: "Welcome to #channel!", where it starts, its topic and Edit Channel. */
export const ChannelWelcome = ({
  channel,
  isPrivate = false,
  onEditChannel,
  onAddMembers,
  renderTopic,
  members,
  className,
}: ChannelWelcomeProps) => {
  const i18n = useMessageI18n();
  const name = getChannelName(channel, true);
  const topic = channel.topic != null && channel.topic !== '' ? (renderTopic?.(channel.topic) ?? channel.topic) : null;
  const editButton =
    onEditChannel != null ? (
      <Button size="sm" variant="secondary" text={i18n.EDIT_CHANNEL} onClick={onEditChannel} icon={PencilIcon} />
    ) : null;
  if (isPrivate)
    return (
      <ChannelWelcomeContainer channelId={channel.id} className={className}>
        <ChannelWelcomeIcon locked channelType={channel.type} />
        <ChannelWelcomeHeader>{i18n.CHANNEL_WELCOME(name)}</ChannelWelcomeHeader>
        <ChannelWelcomeDescription className={markupStyles.markup}>
          {i18n.PRIVATE_CHANNEL_START(name, topic)}
        </ChannelWelcomeDescription>
        {onAddMembers != null || editButton != null ? (
          <div className={privateStyles.channelSettingButtons}>
            {onAddMembers != null ? (
              <Button
                size="sm"
                variant="secondary"
                text={i18n.ADD_MEMBERS_OR_ROLES}
                onClick={onAddMembers}
                icon={GroupIcon}
              />
            ) : null}
            {editButton}
          </div>
        ) : null}
        {members != null ? <div className={privateStyles.members}>{members}</div> : null}
      </ChannelWelcomeContainer>
    );
  return (
    <ChannelWelcomeContainer channelId={channel.id} className={className}>
      <ChannelWelcomeIcon channelType={channel.type} />
      <ChannelWelcomeHeader>{i18n.CHANNEL_WELCOME(name)}</ChannelWelcomeHeader>
      <ChannelWelcomeDescription className={markupStyles.markup}>
        {i18n.CHANNEL_START(name, topic)}
      </ChannelWelcomeDescription>
      {editButton != null ? <div className={buttonStyles.buttonContainer}>{editButton}</div> : null}
    </ChannelWelcomeContainer>
  );
};

ChannelWelcome.displayName = 'ChannelWelcome';

export interface ThreadWelcomeProps {
  channel: ChannelWelcomeChannel;
  /** Who started the thread, e.g. their name; leave it out for a thread without an owner. */
  startedBy?: ReactNode;
  /** The icon in the circle (the client shows the parent's thread icon). */
  icon?: ComponentType<{ className?: string }>;
  className?: string;
}

/** The top of a thread: its name, who started it, and the private thread hint. */
export const ThreadWelcome = ({ channel, startedBy, icon: Icon = ThreadIcon, className }: ThreadWelcomeProps) => {
  const i18n = useMessageI18n();
  return (
    <ChannelWelcomeContainer channelId={channel.id} className={className}>
      <div className={threadStyles.iconWrapper}>
        <Icon className={threadStyles.icon} />
      </div>
      <ChannelWelcomeHeader>{getChannelName(channel, false)}</ChannelWelcomeHeader>
      {startedBy == null ? (
        <div style={{ marginTop: -8 }} />
      ) : (
        <>
          <Text variant="body-md/normal" color="text-default">
            <div className={threadStyles.subtitle}>{i18n.THREAD_STARTED_BY(startedBy)}</div>
          </Text>
          {channel.type === PRIVATE_THREAD ? (
            <Text variant="body-md/normal" color="text-default">
              {i18n.PRIVATE_THREAD_HINT}
            </Text>
          ) : null}
        </>
      )}
    </ChannelWelcomeContainer>
  );
};

ThreadWelcome.displayName = 'ThreadWelcome';

/** Whether a channel type is a thread (the welcome to show is `ThreadWelcome`). */
export const isThreadChannelType = (type: number) =>
  type === ANNOUNCEMENT_THREAD || type === PUBLIC_THREAD || type === PRIVATE_THREAD;
