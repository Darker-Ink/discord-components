import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FocusEvent,
  type MouseEventHandler,
  type ReactNode,
} from 'react';
import clsx from 'clsx';
import { AccessibilityPreferencesContext, FocusRing } from '@discord-mana/components';
import { MessageAttachments } from '../attachments/MessageAttachments';
import { MessagePoll } from '../Poll/MessagePoll';
import { MessageEmbeds, type RenderEmbedMarkdown } from '../Embed/MessageEmbeds';
import type { APIEmbed } from '../Embed/types';
import type { OnMessageComponentInteraction } from '../MessageComponents/ComponentState';
import { MessageComponents } from '../MessageComponents/MessageComponents';
import {
  DEFAULT_MESSAGE_ACTIONS,
  MessageActionsContext,
  useMessageActions,
  type MessageActions,
} from '../MessageComponents/MessageActions';
import {
  createResolver,
  MessageResolversContext,
  useMessageResolvers,
  type MessageResolvers,
} from '../MessageComponents/resolvers';
import { MessageMarkdownRendererContext, type RenderMessageMarkdown } from './markdown';
import { CodedLinksEnabledContext, getMessageCodedLinks, MessageCodedLinks } from '../CodedLinks/MessageCodedLinks';
import {
  EDITED_LOCATION,
  EphemeralMessageFooter,
  MessageContent,
  MessageEditedTag,
  useMessageRenderedContent,
} from './MessageContent';
import {
  getMessageAccessoriesId,
  getMessageAuthor,
  getMessageContentId,
  getMessageReactionsId,
  getMessageReplyContextId,
  getMessageTimestampId,
  getMessageUsernameId,
  hasFlag,
  isSystemMessage,
  MessageAnimationContext,
  MessageHeader,
} from './MessageHeader';
import { useDisplayNameStylesEnabled } from '../DisplayNameStyles/DisplayNameStylesContext';
import { useMessageDisplayCompact } from './messageDisplay';
import { useMessageI18n } from './messageI18n';
import { MessageTimestamp } from './MessageTimestamp';
import { ExecutedCommand, RepliedMessage } from './RepliedMessage';
import { ForwardedMessage, isForwardedMessage } from './ForwardedMessage';
import { hasSystemMessageRenderer, SystemMessageContent } from '../SystemMessage/SystemMessageContent';
import { Reactions, type ReactionsProps } from './Reactions';
import { ThreadMessageAccessory } from './ThreadMessageAccessory';
import { MessageHoverBarContext, MessageListHoverBar } from '../HoverBar/MessageHoverBar';
import { MessageFlags, MessageType, type APIMessage, type APIThreadChannel } from './types';
import accessoriesStyles from './MessageAccessories.module.css';
import listItemStyles from './MessageListItem.module.css';
import styles from './Message.module.css';

// Screen-reader separators the client puts in the document once and references from every message's labels.
const ARIA_LABELS = { comma: 'uid_message_comma', commaTimestamp: 'uid_message_comma_timestamp' } as const;
const REACTIONS_LABEL_ID = 'uid_message_reactions';

const useAriaLabels = (reactionsLabel: string) => {
  useEffect(() => {
    for (const [id, text] of [
      [ARIA_LABELS.comma, ','],
      [ARIA_LABELS.commaTimestamp, ','],
      [REACTIONS_LABEL_ID, reactionsLabel],
    ]) {
      if (document.getElementById(id) != null) continue;
      const element = document.createElement('div');
      element.setAttribute('id', id);
      element.innerText = text;
      element.style.display = 'none';
      document.body.appendChild(element);
    }
  }, [reactionsLabel]);
};

/** The ids a message's article is labeled by: author (or reply context), content, accessories and time. */
export const getMessageLabelledBy = (message: APIMessage) => {
  const isReply = message.type === MessageType.Reply && message.message_reference != null;
  const embeds = message.embeds ?? [];
  const hasAccessories =
    embeds.length > 0 ||
    (message.attachments?.length ?? 0) > 0 ||
    (message.sticker_items?.length ?? 0) > 0 ||
    hasFlag(message.flags, MessageFlags.HasThread) ||
    message.thread != null ||
    (message.components?.length ?? 0) > 0 ||
    message.poll != null ||
    message.type === MessageType.ThreadCreated ||
    getMessageCodedLinks(message).length > 0;
  const onlyGif = embeds.length > 0 && message.content === embeds[0].url && embeds[0].type === 'gifv';
  const hasContent = message.type !== MessageType.Default || (!onlyGif && message.content !== '');
  const system = isSystemMessage(message);
  let label = system
    ? ''
    : `${isReply ? getMessageReplyContextId(message) : getMessageUsernameId(message)} ${ARIA_LABELS.comma}`;
  if (hasContent) label += ` ${getMessageContentId(message)}`;
  if (hasAccessories) label += ` ${getMessageAccessoriesId(message)}`;
  if (!system) label += ` ${ARIA_LABELS.commaTimestamp} ${getMessageTimestampId(message)}`;
  return label.trim();
};

export const getMessageDescribedBy = (message: APIMessage) =>
  (message.reactions?.length ?? 0) === 0 ? undefined : `${REACTIONS_LABEL_ID} ${getMessageReactionsId(message)}`;

export interface MessageProps {
  /** The message, as the REST API or gateway sends it. */
  message: APIMessage;
  /** Markdown renderer for the content and Text Displays; without one the raw text shows. */
  renderMarkdown?: RenderMessageMarkdown;
  /** Markdown renderer for rich embeds' titles, descriptions and field values. */
  renderEmbedMarkdown?: RenderEmbedMarkdown;
  /** Called when a button is clicked or a select changes; see `OnMessageComponentInteraction`. */
  onInteraction?: OnMessageComponentInteraction<APIMessage>;
  /** Users, roles, channels, emoji and avatar URLs the client would read from its stores. */
  resolvers?: MessageResolvers;
  /** Link buttons, premium buttons and "Dismiss message". */
  actions?: Partial<MessageActions>;
  /** Shows the remove-embeds button (the author's own message, or with Manage Messages). */
  onSuppressEmbeds?: MouseEventHandler<HTMLElement>;
  /** Clicking a reaction (the client adds or removes the viewer's reaction). */
  onReactionClick?: ReactionsProps['onReactionClick'];
  /** Clicking the reply bar (the client jumps to the replied message). */
  onClickReply?: MouseEventHandler<HTMLElement>;
  /** The viewer's id: highlights the message when it mentions them. */
  currentUserId?: string;
  /** Starts a group (avatar and header); set false for follow-up messages from the same author. */
  isGroupStart?: boolean;
  /** Disables buttons and selects, as in message previews. */
  shouldDisableInteractiveComponents?: boolean;
  /** "Now" for the timestamps' "Today" and the interaction timeout (defaults to the current time). */
  now?: Date;
  className?: string;
  /** Replaces the content (e.g. an inline editor). */
  children?: ReactNode;
  /** Replaces the embeds and components (e.g. editable ones); attachments, reactions and notices still render. */
  accessories?: ReactNode;
  onClickUsername?: MouseEventHandler<HTMLElement>;
  onClickAvatar?: MouseEventHandler<HTMLImageElement>;
  /**
   * The thread started from the message, shown as a card under it (defaults to the API's `message.thread`).
   * Clicking it calls `MessageActions.onOpenThread`.
   */
  thread?: APIThreadChannel | null;
  /** The thread's last message on the card (defaults to the `getThreadMostRecentMessage` resolver). */
  threadMostRecentMessage?: APIMessage | null;
  /**
   * The buttons over the message's top right corner (e.g. `MessageHoverBarButtons`), shown while it's hovered,
   * focused with the keyboard, selected, or one of the bar's popouts is open.
   */
  hoverBar?: ReactNode;
  /** Highlights the message as hovered, e.g. while it's being edited or its context menu is open. */
  selected?: boolean;
  /** Marks the message the chat input is replying to. */
  replying?: boolean;
  /**
   * Draws the message like the client's compact message display (time, name and content on one line, no
   * avatar). Defaults to `MessageDisplayCompactContext`, the list-wide setting.
   */
  compact?: boolean;
  /**
   * Draws the cards the client shows for invite, server template and build override links in the content (on by
   * default). Their data comes from the `getInvite`, `getGuildTemplate` and `getBuildOverride` resolvers; links
   * whose resolver is missing stay plain links.
   */
  renderCodedLinks?: boolean;
}

const isMentioned = (message: APIMessage, currentUserId: string | undefined) =>
  currentUserId != null &&
  (message.mention_everyone === true || (message.mentions ?? []).some((user) => user.id === currentUserId));

type AccessoriesProps = Pick<
  MessageProps,
  | 'message'
  | 'renderEmbedMarkdown'
  | 'onInteraction'
  | 'onSuppressEmbeds'
  | 'shouldDisableInteractiveComponents'
  | 'onReactionClick'
  | 'accessories'
  | 'now'
  | 'threadMostRecentMessage'
  | 'currentUserId'
> & { isMessageSnapshot?: boolean; thread?: APIThreadChannel | null; compact?: boolean };

const MessageAccessories = (props: AccessoriesProps) => {
  const {
    message,
    renderEmbedMarkdown,
    onInteraction,
    onSuppressEmbeds,
    shouldDisableInteractiveComponents,
    onReactionClick,
    accessories,
    now,
    thread,
    threadMostRecentMessage,
    compact = false,
    currentUserId,
  } = props;
  const renderCodedLinks = useContext(CodedLinksEnabledContext);
  const actions = useMessageActions();
  const resolvers = useMessageResolvers();
  const isComponentsV2 = hasFlag(message.flags, MessageFlags.IsComponentsV2);
  const attachments = message.attachments ?? [];
  const embeds: APIEmbed[] = message.embeds ?? [];
  const components = message.components ?? [];
  // The API drops embeds of messages with SUPPRESS_EMBEDS; system messages never show theirs.
  const renderEmbeds = !isSystemMessage(message) && !hasFlag(message.flags, MessageFlags.SuppressEmbeds);
  const isEphemeral = hasFlag(message.flags, MessageFlags.Ephemeral);
  return (
    <div id={getMessageAccessoriesId(message)} className={accessoriesStyles.container}>
      {isForwardedMessage(message) ? (
        <ForwardedMessage
          message={message}
          renderAccessories={(snapshot) => (
            <MessageAccessories
              {...props}
              accessories={undefined}
              thread={undefined}
              message={snapshot}
              isMessageSnapshot
            />
          )}
        />
      ) : null}
      {renderCodedLinks ? (
        <MessageCodedLinks
          message={message}
          channelType={resolvers.resolveChannel?.(message.channel_id)?.type}
          currentUserId={currentUserId}
        />
      ) : null}
      {attachments.length > 0 && message.poll == null && !isComponentsV2 ? (
        <MessageAttachments attachments={attachments} message={message} />
      ) : null}
      {accessories === undefined && message.poll != null ? <MessagePoll poll={message.poll} now={now} /> : null}
      {accessories !== undefined ? accessories : null}
      {accessories === undefined && embeds.length > 0 && renderEmbeds ? (
        <MessageEmbeds
          embeds={embeds}
          message={message}
          renderMarkdown={renderEmbedMarkdown}
          onSuppressEmbeds={isEphemeral ? undefined : onSuppressEmbeds}
        />
      ) : null}
      {accessories === undefined && components.length > 0 ? (
        <MessageComponents
          components={components}
          message={message}
          onInteraction={onInteraction}
          shouldDisableInteractiveComponents={shouldDisableInteractiveComponents}
        />
      ) : null}
      <MessageEditedTag message={message} compact={compact} location={EDITED_LOCATION.AFTER_ACCESSORIES} />
      {(message.reactions?.length ?? 0) > 0 ? <Reactions message={message} onReactionClick={onReactionClick} /> : null}
      {isEphemeral ? <EphemeralMessageFooter onDismiss={actions.onDismissMessage} /> : null}
      {thread != null ? (
        <ThreadMessageAccessory
          thread={thread}
          mostRecentMessage={
            threadMostRecentMessage !== undefined
              ? threadMostRecentMessage
              : resolvers.getThreadMostRecentMessage?.(thread.id)
          }
          isSystemMessage={isSystemMessage(message)}
          now={now}
          compact={compact}
        />
      ) : null}
    </div>
  );
};

MessageAccessories.displayName = 'MessageAccessories';

const MessageBody = ({
  message,
  renderEmbedMarkdown,
  onInteraction,
  onSuppressEmbeds,
  currentUserId,
  onClickReply,
  onReactionClick,
  isGroupStart = true,
  shouldDisableInteractiveComponents,
  now,
  className,
  children,
  accessories,
  onClickUsername,
  onClickAvatar,
  thread: threadProp,
  threadMostRecentMessage,
  hoverBar,
  selected = false,
  replying = false,
  compact: compactProp,
}: Omit<MessageProps, 'renderMarkdown' | 'resolvers' | 'actions'>) => {
  const compact = useMessageDisplayCompact(compactProp);
  const i18n = useMessageI18n();
  useAriaLabels(i18n.REACTIONS);
  const resolver = createResolver(useMessageResolvers(), message.resolved);
  const guildId = message.guild_id ?? resolver.channel(message.channel_id)?.guild_id;
  const author = useMemo(
    () => getMessageAuthor(resolver.user(message.author.id) ?? message.author, resolver, message.member, guildId),
    [resolver, message.author, message.member, guildId],
  );
  const displayNameStylesEnabled = useDisplayNameStylesEnabled();
  const [animate, setAnimate] = useState(false);
  const animationContext = useMemo(() => ({ animate }), [animate]);
  const content = useMessageRenderedContent(message, now);
  const isReply = message.type === MessageType.Reply;
  // System messages (joins, pins, boosts…) have no header; their renderer replaces the content.
  const system = isSystemMessage(message);
  const thread = threadProp !== undefined ? threadProp : message.thread;
  const { keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  const [hasHovered, setHasHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hasFocused, setHasFocused] = useState(false);
  const [openPopouts, setOpenPopouts] = useState<ReadonlySet<string>>(() => new Set());
  const setPopoutOpen = useCallback(
    (key: string, open: boolean) =>
      setOpenPopouts((previous) => {
        if (previous.has(key) === open) return previous;
        const next = new Set(previous);
        if (open) next.add(key);
        else next.delete(key);
        return next;
      }),
    [],
  );
  const hoverBarContext = useMemo(() => ({ message, setPopoutOpen }), [message, setPopoutOpen]);
  const isSelected = selected || openPopouts.size > 0 || (keyboardModeEnabled && focused);
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const active = event.currentTarget.ownerDocument.activeElement;
    if (event.target === event.currentTarget || event.currentTarget.contains(active)) {
      setHasFocused(true);
      setFocused(true);
    }
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const active = event.currentTarget.ownerDocument.activeElement;
    if (event.target === event.currentTarget || !event.currentTarget.contains(active)) setFocused(false);
  };
  // The client skips the bar on ephemeral messages.
  const showHoverBar =
    hoverBar != null &&
    !hasFlag(message.flags, MessageFlags.Ephemeral) &&
    (hasHovered || hasFocused || openPopouts.size > 0);
  const article = (
    <FocusRing offset={{ left: 4, right: 4 }}>
      <div
        className={clsx(
          className,
          listItemStyles.message,
          { [listItemStyles.cozyMessage]: !compact },
          {
            [listItemStyles.mentioned]: isMentioned(message, currentUserId),
            [listItemStyles.ephemeral]: hasFlag(message.flags, MessageFlags.Ephemeral),
            [listItemStyles.systemMessage]: system,
            [listItemStyles.groupStart]: isGroupStart || isReply,
            [listItemStyles.selected]: isSelected,
            [listItemStyles.replying]: replying,
          },
          {
            [styles.withDisplayNameStyles]:
              displayNameStylesEnabled && author.displayNameStyles != null && author.guildId == null,
            [styles.wrapper]: true,
            [styles.compact]: compact,
            [styles.cozy]: !compact,
            [styles.zalgo]: true,
            [styles.hasThread]: thread != null,
            [styles.hasReply]: isReply,
            [styles.isSystemMessage]: system,
          },
        )}
        aria-setsize={-1}
        aria-roledescription={i18n.MESSAGE}
        aria-labelledby={getMessageLabelledBy(message)}
        aria-describedby={getMessageDescribedBy(message)}
        role="article"
        onFocus={onFocus}
        onBlur={onBlur}
        onMouseMove={hasHovered ? undefined : () => setHasHovered(true)}
        onMouseEnter={() => setAnimate(true)}
        onMouseLeave={() => setAnimate(false)}
      >
        {isReply && message.message_reference != null ? (
          <RepliedMessage
            message={message}
            referencedMessage={message.referenced_message}
            onClickReply={onClickReply}
            compact={compact}
          />
        ) : null}
        <ExecutedCommand message={message} compact={compact} />
        <div className={styles.contents}>
          {system ? null : isGroupStart || isReply || compact ? (
            <MessageHeader
              message={message}
              author={author}
              compact={compact}
              showTimestampOnHover={!isGroupStart && compact && !isReply}
              onClickUsername={onClickUsername}
              onClickAvatar={onClickAvatar}
              ariaDescribedBy={
                isReply && message.referenced_message != null ? getMessageReplyContextId(message) : undefined
              }
            />
          ) : (
            <MessageTimestamp
              compact
              timestamp={message.timestamp}
              isInline={false}
              id={getMessageTimestampId(message)}
              isVisibleOnlyOnHover
              cozyAlt
            />
          )}
          {system && hasSystemMessageRenderer(message) ? (
            <MessageContent message={message} content={null} compact={compact}>
              <SystemMessageContent message={message} currentUserId={currentUserId} compact={compact} />
            </MessageContent>
          ) : (
            <MessageContent message={message} content={content} compact={compact}>
              {children}
            </MessageContent>
          )}
        </div>
        <MessageAccessories
          message={message}
          now={now}
          renderEmbedMarkdown={renderEmbedMarkdown}
          onInteraction={onInteraction}
          onSuppressEmbeds={onSuppressEmbeds}
          shouldDisableInteractiveComponents={shouldDisableInteractiveComponents}
          onReactionClick={onReactionClick}
          accessories={accessories}
          thread={thread}
          threadMostRecentMessage={threadMostRecentMessage}
          compact={compact}
          currentUserId={currentUserId}
        />
        {showHoverBar ? (
          <div className={styles.buttonContainer}>
            <MessageHoverBarContext.Provider value={hoverBarContext}>
              <MessageListHoverBar
                isHeader={!compact && (isGroupStart || isReply) && !system}
                isReply={!compact && isReply && message.message_reference != null}
              >
                {hoverBar}
              </MessageListHoverBar>
            </MessageHoverBarContext.Provider>
          </div>
        ) : null}
      </div>
    </FocusRing>
  );
  return <MessageAnimationContext value={animationContext}>{article}</MessageAnimationContext>;
};

MessageBody.displayName = 'MessageBody';

/**
 * A chat message drawn like the client's cozy message: avatar, header (name, app tag, time), content, then the
 * accessories (attachments, embeds, components, edited tag, ephemeral notice). Wrap it in `MessageListItem`
 * inside a list to get the chat's `li`.
 */
export const Message = ({ renderMarkdown, resolvers, actions, renderCodedLinks, ...props }: MessageProps) => {
  const parentResolvers = useMessageResolvers();
  const parentActions = useMessageActions();
  const mergedResolvers = useMemo(
    () => (resolvers != null ? { ...parentResolvers, ...resolvers } : parentResolvers),
    [parentResolvers, resolvers],
  );
  const mergedActions = useMemo(
    () => (actions != null ? { ...DEFAULT_MESSAGE_ACTIONS, ...parentActions, ...actions } : parentActions),
    [parentActions, actions],
  );
  let body = (
    <MessageResolversContext.Provider value={mergedResolvers}>
      <MessageActionsContext.Provider value={mergedActions}>
        <MessageBody {...props} />
      </MessageActionsContext.Provider>
    </MessageResolversContext.Provider>
  );
  if (renderCodedLinks != null)
    body = <CodedLinksEnabledContext.Provider value={renderCodedLinks}>{body}</CodedLinksEnabledContext.Provider>;
  return renderMarkdown != null ? (
    <MessageMarkdownRendererContext.Provider value={renderMarkdown}>{body}</MessageMarkdownRendererContext.Provider>
  ) : (
    body
  );
};

Message.displayName = 'Message';

/** The chat list's `li` around a message (put it in a list with `list-style: none`, like the chat's `ol`). */
export const MessageListItem = ({
  message,
  children,
}: {
  message: Pick<APIMessage, 'id' | 'channel_id'>;
  children: ReactNode;
}) => (
  <FocusRing offset={{ left: 4, right: 4 }}>
    <li
      id={`chat-messages-${message.channel_id}-${message.id}`}
      className={listItemStyles.messageListItem}
      aria-setsize={-1}
    >
      {children}
    </li>
  </FocusRing>
);

MessageListItem.displayName = 'MessageListItem';
