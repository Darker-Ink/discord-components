import { useState, type MouseEventHandler, type ReactNode } from 'react';
import clsx from 'clsx';
import { BlockInteractions, Clickable } from '@discord-mana/components';
import {
  AppsIcon,
  ChatIcon,
  CommandSlashIcon,
  ImageIcon,
  MicrophoneIcon,
  ReplyIcon,
  SlashBoxIcon,
  StickerSmallIcon,
} from '@discord-mana/icons';
import { createResolver, useMessageResolvers } from '../MessageComponents/resolvers';
import { useRenderMarkdown } from './markdown';
import { BotTag } from './BotTag';
import { MessageContent } from './MessageContent';
import { getBotTagType, getMessageAuthor, getMessageReplyContextId, hasFlag, MessageUsername } from './MessageHeader';
import { useMessageI18n } from './messageI18n';
import { useCompactTimestampWidthClass } from './MessageTimestamp';
import { MessageFlags, MessageType, type APIMessage, type APIUser } from './types';
import markupStyles from '../markup/markup.module.css';
import styles from './Message.module.css';

const ICON_SIZE = 20;

/**
 * The replied message's preview text, or a placeholder and icon when it has no text (the client's
 * `getReplyContent`). The thread card's last message uses it with its own classes.
 */
export const getReplyPreview = (
  message: APIMessage,
  content: ReactNode,
  i18n: ReturnType<typeof useMessageI18n>,
  classes: { content: string; trailingIcon: string } = {
    content: styles.repliedTextContent,
    trailingIcon: styles.repliedTextContentTrailingIcon,
  },
) => {
  const empty = content == null || content === '';
  const hasStickers = (message.sticker_items?.length ?? 0) > 0;
  const hasInteraction = message.interaction != null || message.interaction_metadata != null;
  const isVoice = hasFlag(message.flags, MessageFlags.IsVoiceMessage);
  let placeholder: string | undefined;
  let rendered: ReactNode;
  let trailingIcon: ReactNode;
  if (empty) {
    if (message.poll != null)
      rendered = <div className={clsx(classes.content, markupStyles.markup)}>{message.poll.question.text}</div>;
    else if (hasStickers) placeholder = i18n.CLICK_TO_SEE_STICKER;
    else if (hasInteraction) placeholder = i18n.CLICK_TO_SEE_COMMAND;
    else if (isVoice) placeholder = i18n.CLICK_TO_SEE_VOICE_MESSAGE;
    else if (hasFlag(message.flags, MessageFlags.IsComponentsV2)) placeholder = i18n.CLICK_TO_SEE_MESSAGE;
    else {
      placeholder = i18n.CLICK_TO_SEE_ATTACHMENT;
      trailingIcon = (
        <ImageIcon
          size="custom"
          color="currentColor"
          className={classes.trailingIcon}
          width={ICON_SIZE}
          height={ICON_SIZE}
        />
      );
    }
  } else rendered = <MessageContent message={message} content={content} className={classes.content} compact />;
  const iconProps = {
    size: 'custom' as const,
    color: 'currentColor',
    className: classes.trailingIcon,
    width: ICON_SIZE,
    height: ICON_SIZE,
  };
  if (hasStickers) trailingIcon = <StickerSmallIcon {...iconProps} />;
  else if (hasInteraction) trailingIcon = <SlashBoxIcon {...iconProps} />;
  else if (isVoice) trailingIcon = <MicrophoneIcon {...iconProps} width={(19 / 24) * ICON_SIZE} />;
  else if (
    ((message.attachments?.length ?? 0) > 0 || (message.embeds?.length ?? 0) > 0) &&
    message.type !== MessageType.PollResult
  )
    trailingIcon = <ImageIcon {...iconProps} />;
  return { placeholder, rendered, trailingIcon };
};

export interface RepliedMessageProps {
  /** The reply. */
  message: APIMessage;
  /**
   * The replied-to message: the reply's `referenced_message`. `null` means it was deleted, `undefined` that it
   * isn't loaded.
   */
  referencedMessage: APIMessage | null | undefined;
  onClickReply?: MouseEventHandler<HTMLElement>;
  /** The compact message display: a reply icon in place of the avatar, lined up with the timestamps. */
  compact?: boolean;
}

/** The bar above a reply: spine, the replied message's avatar, author and a one-line preview. */
export const RepliedMessage = ({ message, referencedMessage, onClickReply, compact = false }: RepliedMessageProps) => {
  const widthClass = useCompactTimestampWidthClass(compact);
  const i18n = useMessageI18n();
  const renderMarkdown = useRenderMarkdown();
  const resolver = createResolver(useMessageResolvers(), message.resolved);
  const [hovered, setHovered] = useState(false);
  const toggleHovered = () => setHovered((value) => !value);
  const state = referencedMessage != null ? 'loaded' : referencedMessage === null ? 'deleted' : 'not-loaded';
  const referenced = referencedMessage ?? undefined;
  const repliedUser = referenced != null ? (resolver.user(referenced.author.id) ?? referenced.author) : null;
  const repliedAuthor = repliedUser != null ? getMessageAuthor(repliedUser, resolver, referenced?.member) : null;
  const baseAuthor = getMessageAuthor(resolver.user(message.author.id) ?? message.author, resolver, message.member);
  const isContextCommand = message.type === MessageType.ContextMenuCommand;

  let avatar: ReactNode;
  if (referenced == null || compact)
    avatar = isContextCommand ? (
      <div className={styles.replyChatIconContainer}>
        <ChatIcon size="xs" />
      </div>
    ) : (
      <div className={styles.replyBadge}>
        <ReplyIcon className={styles.replyIcon} />
      </div>
    );
  else
    avatar = (
      <img alt="" src={resolver.avatarURL(repliedUser as APIUser, 16) ?? undefined} className={styles.replyAvatar} />
    );

  let username: ReactNode = null;
  if (referenced != null && repliedAuthor != null) {
    const tagType = getBotTagType(referenced);
    const mentionsAuthor = (message.mentions ?? []).some((user) => user.id === referenced.author.id);
    username = (
      <MessageUsername
        compact
        author={mentionsAuthor ? { ...repliedAuthor, nick: `@${repliedAuthor.nick}` } : repliedAuthor}
        channel={resolver.channel(message.channel_id)}
        systemTag={
          tagType != null ? (
            <BotTag className={clsx(styles.botTagCompact, styles.botTag)} type={tagType} useRemSizes />
          ) : null
        }
      />
    );
  }

  let preview: ReactNode;
  const clickHandler = state !== 'deleted' ? onClickReply : undefined;
  if (state === 'loaded' && referenced != null) {
    const content =
      referenced.content != null && referenced.content !== ''
        ? renderMarkdown(referenced.content, {
            kind: 'reply-preview',
            messageId: referenced.id,
            channelId: referenced.channel_id,
          })
        : null;
    const { placeholder, rendered, trailingIcon } = getReplyPreview(referenced, content, i18n);
    preview = (
      <>
        <Clickable
          className={clsx(styles.repliedTextPreview, styles.clickable, {
            [styles.repliedMessageClickableSpineHovered]: hovered,
          })}
          onClick={clickHandler}
          onMouseEnter={toggleHovered}
          onMouseLeave={toggleHovered}
        >
          {/* The preview's mentions, links and spoilers don't take clicks or focus. */}
          <BlockInteractions>
            {rendered ?? <span className={styles.repliedTextPlaceholder}>{placeholder}</span>}
          </BlockInteractions>
        </Clickable>
        {trailingIcon}
      </>
    );
  } else if (state === 'not-loaded')
    preview = (
      <Clickable className={clsx(styles.repliedTextPreview, styles.clickable)} onClick={clickHandler}>
        <span className={styles.repliedTextPlaceholder}>{i18n.REPLY_NOT_LOADED}</span>
      </Clickable>
    );
  else
    preview = (
      <div className={styles.repliedTextPreview}>
        <span className={styles.repliedTextPlaceholder}>{i18n.REPLY_DELETED}</span>
      </div>
    );

  return (
    <div
      id={getMessageReplyContextId(message)}
      className={clsx(styles.repliedMessage, widthClass, isContextCommand ? styles.contextCommandMessage : null)}
      aria-label={repliedAuthor != null ? i18n.REPLYING_TO(baseAuthor.nick, repliedAuthor.nick) : undefined}
    >
      <Clickable
        tag="div"
        aria-label={i18n.JUMP_TO_REPLY}
        className={clsx(styles.repliedMessageClickableSpine, { [styles.repliedMessageContentHovered]: hovered })}
        onClick={onClickReply}
        onMouseEnter={toggleHovered}
        onMouseLeave={toggleHovered}
      />
      {avatar}
      {username}
      {preview}
    </div>
  );
};

RepliedMessage.displayName = 'RepliedMessage';

/** The "<user> used <command>" line above a command's response. */
export const ExecutedCommand = ({
  message,
  onClickUser,
  onClickCommand,
  compact = false,
}: {
  message: APIMessage;
  onClickUser?: MouseEventHandler<HTMLElement>;
  onClickCommand?: MouseEventHandler<HTMLElement>;
  /** The compact message display: a slash in place of the avatar, lined up with the timestamps. */
  compact?: boolean;
}) => {
  const i18n = useMessageI18n();
  const widthClass = useCompactTimestampWidthClass(compact);
  const resolver = createResolver(useMessageResolvers(), message.resolved);
  const interaction = message.interaction;
  if (interaction == null || interaction.name === '') return null;
  const user = resolver.user(interaction.user.id) ?? interaction.user;
  const author = getMessageAuthor(user, resolver, interaction.member);
  return (
    <div
      className={clsx(styles.repliedMessage, styles.messageSpine, styles.executedCommand, widthClass)}
      aria-hidden={!compact}
    >
      {compact ? (
        <div className={styles.replyBadge}>
          <CommandSlashIcon className={styles.commandIcon} />
        </div>
      ) : (
        <img alt="" src={resolver.avatarURL(user, 16) ?? undefined} className={styles.executedCommandAvatar} />
      )}
      {/* The client opens profile and command popouts from these. */}
      <Clickable
        tag="span"
        aria-expanded={false}
        className={clsx(styles.username, styles.clickable)}
        onClick={onClickUser}
        data-text={author.nick}
      >
        {author.nick}
      </Clickable>
      {/* One text node: the line is a flex container, which drops whitespace-only nodes. */}
      {` ${i18n.USED_COMMAND} `}
      <Clickable tag="span" className="" aria-expanded={false} onClick={onClickCommand}>
        <div className={clsx(styles.appLauncherOnboardingCommandName, styles.clickable)}>
          <AppsIcon size="custom" color="currentColor" height={10} width={10} className={styles.appsIcon} />
          {interaction.name}
        </div>
      </Clickable>
    </div>
  );
};

ExecutedCommand.displayName = 'ExecutedCommand';
