import { memo, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { Popout, Text, type PopoutRenderProps } from '@discord-mana/components';
import {
  ArrowAngleLeftUpIcon,
  ArrowAngleRightUpIcon,
  MoreHorizontalIcon,
  PencilIcon,
  ReactionIcon,
  ThreadIcon,
  TrashIcon,
} from '@discord-mana/icons';
import { createResolver, useMessageResolvers } from '../MessageComponents/resolvers';
import { EMOJI_SIZES } from '../Emoji/Emoji';
import { useMessageI18n } from '../Message/messageI18n';
import { HoverBarButton, HoverBarSeparator, type HoverBarButtonProps } from './HoverBar';
import { useHoverBarPopout, useMessageHoverBar } from './MessageHoverBar';
import styles from './MessageHoverBar.module.css';

/** An emoji the quick reactions offer: a custom emoji (`id`) or a unicode one (`surrogates`). */
export interface HoverBarEmoji {
  id?: string | null;
  /** The custom emoji's name, or the unicode emoji's shortcode ("100", "thumbsup"). */
  name: string;
  /** The unicode emoji itself ("💯"). */
  surrogates?: string;
  animated?: boolean;
}

/** The client's fallback quick reactions, for users without frequently used emojis. */
export const DEFAULT_QUICK_REACTIONS: readonly HoverBarEmoji[] = [
  { name: '100', surrogates: '💯' },
  { name: 'laughing', surrogates: '😆' },
  { name: 'sparkling_heart', surrogates: '💖' },
];

export type HoverBarReactionType = 'add' | 'remove';

// The client draws these with its emoji component in its non-selectable form: a background image, not an <img>.
const QuickReactionEmoji = ({ emoji }: { emoji: HoverBarEmoji }) => {
  const resolver = createResolver(useMessageResolvers(), null);
  const emojiName = emoji.id == null ? (emoji.surrogates ?? emoji.name) : emoji.name;
  const url =
    emoji.id != null
      ? resolver.emojiURL({ id: emoji.id, name: emoji.name, animated: false, size: EMOJI_SIZES.reaction })
      : resolver.emojiURL({ name: emojiName, size: EMOJI_SIZES.reaction });
  const data = emoji.id != null && emoji.id !== '' ? { 'data-id': emoji.id } : { 'data-name': emojiName };
  if (url == null || url === '')
    return (
      <span className="emoji emoji-text" data-type="emoji" {...data}>
        {emoji.surrogates ?? emojiName}
      </span>
    );
  return (
    <div
      className={clsx('emoji', styles.emoji)}
      data-type="emoji"
      {...data}
      role="img"
      aria-label=""
      style={{
        backgroundImage: `url(${url})`,
        backgroundSize: 'contain',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center center',
      }}
    />
  );
};

QuickReactionEmoji.displayName = 'QuickReactionEmoji';

export interface HoverBarQuickReactionsProps {
  /** Up to three are shown; the client offers the viewer's most used emojis. */
  emojis?: readonly HoverBarEmoji[];
  /** Adds the reaction, or removes it when the viewer already reacted with it. */
  onReact?: (emoji: HoverBarEmoji, type: HoverBarReactionType) => void;
}

/** One-click reactions at the start of the bar. */
export const HoverBarQuickReactions = memo(
  ({ emojis = DEFAULT_QUICK_REACTIONS, onReact }: HoverBarQuickReactionsProps) => {
    const i18n = useMessageI18n();
    const { message } = useMessageHoverBar();
    const mine = (message?.reactions ?? []).filter((reaction) => reaction.me);
    return (
      <>
        {emojis.slice(0, 3).map((emoji) => {
          const reacted = mine.some((reaction) =>
            emoji.id != null
              ? reaction.emoji.id === emoji.id
              : reaction.emoji.id == null && reaction.emoji.name === (emoji.surrogates ?? emoji.name),
          );
          return (
            <HoverBarButton
              key={`${emoji.id ?? 0}:${emoji.name}`}
              tooltipText={
                <>
                  <Text variant="body-sm/medium" color="text-strong" className={styles.emojiTooltipText}>
                    {`:${emoji.name}:`}
                  </Text>
                  <Text variant="body-xs/normal" color="text-default" className={styles.emojiTooltipText}>
                    {reacted ? i18n.CLICK_TO_REMOVE : i18n.CLICK_TO_REACT}
                  </Text>
                </>
              }
              label={reacted ? i18n.CLICK_TO_REMOVE_EMOJI(emoji.name) : i18n.CLICK_TO_REACT_WITH(emoji.name)}
              onClick={() => onReact?.(emoji, reacted ? 'remove' : 'add')}
            >
              <QuickReactionEmoji emoji={emoji} />
            </HoverBarButton>
          );
        })}
      </>
    );
  },
);

HoverBarQuickReactions.displayName = 'HoverBarQuickReactions';

export interface HoverBarAddReactionButtonProps {
  /** The emoji picker, opened to the bar's left. Without it the button only calls `onClick`. */
  renderEmojiPicker?: (props: PopoutRenderProps) => ReactNode;
  onClick?: () => void;
}

/** "Add Reaction": opens the emoji picker. */
export const HoverBarAddReactionButton = ({ renderEmojiPicker, onClick }: HoverBarAddReactionButtonProps) => {
  const i18n = useMessageI18n();
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useHoverBarPopout();
  const toggle = () => {
    onClick?.();
    if (renderEmojiPicker != null) setOpen((value) => !value);
  };
  return (
    <Popout
      targetElementRef={ref}
      animation={Popout.Animation.FADE}
      renderPopout={renderEmojiPicker}
      shouldShow={open}
      onRequestClose={() => setOpen(false)}
      position="left"
      align="top"
      clickTrap
    >
      {() => <HoverBarButton ref={ref} label={i18n.ADD_REACTION} icon={ReactionIcon} onClick={toggle} />}
    </Popout>
  );
};

HoverBarAddReactionButton.displayName = 'HoverBarAddReactionButton';

export interface HoverBarMoreButtonProps {
  /** The popout the button opens to the bar's left, usually the message's context menu. */
  renderPopout?: (props: PopoutRenderProps) => ReactNode;
  onClick?: () => void;
}

/** "More": opens the message's menu. */
export const HoverBarMoreButton = ({ renderPopout, onClick }: HoverBarMoreButtonProps) => {
  const i18n = useMessageI18n();
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useHoverBarPopout();
  const toggle = () => {
    onClick?.();
    if (renderPopout != null) setOpen((value) => !value);
  };
  return (
    <Popout
      targetElementRef={ref}
      renderPopout={renderPopout}
      shouldShow={open}
      onRequestClose={() => setOpen(false)}
      position="left"
      align="top"
      animation={Popout.Animation.NONE}
    >
      {({ onClick: _onClick, ...props }, { isShown }) => (
        <HoverBarButton
          ref={ref}
          label={i18n.MORE}
          icon={MoreHorizontalIcon}
          selected={isShown}
          onClick={toggle}
          {...props}
        />
      )}
    </Popout>
  );
};

HoverBarMoreButton.displayName = 'HoverBarMoreButton';

type ActionButtonProps = Omit<HoverBarButtonProps, 'label' | 'icon'> & { label?: string };

/** "Reply". */
export const HoverBarReplyButton = (props: ActionButtonProps) => (
  <HoverBarButton label={useMessageI18n().REPLY} icon={ArrowAngleLeftUpIcon} {...props} />
);

HoverBarReplyButton.displayName = 'HoverBarReplyButton';

/** "Edit", on the viewer's own messages. */
export const HoverBarEditButton = (props: ActionButtonProps) => (
  <HoverBarButton label={useMessageI18n().EDIT} icon={PencilIcon} {...props} />
);

HoverBarEditButton.displayName = 'HoverBarEditButton';

/** "Forward". */
export const HoverBarForwardButton = (props: ActionButtonProps) => (
  <HoverBarButton label={useMessageI18n().FORWARD} icon={ArrowAngleRightUpIcon} {...props} />
);

HoverBarForwardButton.displayName = 'HoverBarForwardButton';

/** "Create Thread". */
export const HoverBarCreateThreadButton = (props: ActionButtonProps) => (
  <HoverBarButton label={useMessageI18n().CREATE_THREAD} icon={ThreadIcon} {...props} />
);

HoverBarCreateThreadButton.displayName = 'HoverBarCreateThreadButton';

/** "Delete", in red (the client shows it while Shift is held). */
export const HoverBarDeleteButton = (props: ActionButtonProps) => (
  <HoverBarButton label={useMessageI18n().DELETE} icon={TrashIcon} dangerous {...props} />
);

HoverBarDeleteButton.displayName = 'HoverBarDeleteButton';

export interface MessageHoverBarButtonsProps {
  /** Shows the quick reactions and Add Reaction (the client checks the Add Reactions permission). */
  canReact?: boolean;
  quickReactions?: readonly HoverBarEmoji[];
  onReact?: (emoji: HoverBarEmoji, type: HoverBarReactionType) => void;
  renderEmojiPicker?: HoverBarAddReactionButtonProps['renderEmojiPicker'];
  /** Shows Reply (on other people's messages, where Edit isn't shown). */
  onReply?: () => void;
  /** Shows Edit (the viewer's own messages). */
  onEdit?: () => void;
  onForward?: () => void;
  /** Shows Create Thread (where Forward isn't shown). */
  onCreateThread?: () => void;
  /** Shows More, with this popout. */
  renderMoreMenu?: HoverBarMoreButtonProps['renderPopout'];
}

/**
 * The client's buttons for a message, in its order: quick reactions, Add Reaction, Reply or Edit, Forward or
 * Create Thread, More. A button shows when its handler is given.
 */
export const MessageHoverBarButtons = ({
  canReact = true,
  quickReactions,
  onReact,
  renderEmojiPicker,
  onReply,
  onEdit,
  onForward,
  onCreateThread,
  renderMoreMenu,
}: MessageHoverBarButtonsProps) => (
  <>
    {canReact ? (
      <>
        <HoverBarQuickReactions emojis={quickReactions} onReact={onReact} />
        <HoverBarSeparator />
        <HoverBarAddReactionButton renderEmojiPicker={renderEmojiPicker} />
      </>
    ) : null}
    {onReply != null && onEdit == null ? <HoverBarReplyButton onClick={onReply} /> : null}
    {onEdit != null ? <HoverBarEditButton onClick={onEdit} /> : null}
    {onForward != null ? <HoverBarForwardButton onClick={onForward} /> : null}
    {onCreateThread != null && onForward == null ? <HoverBarCreateThreadButton onClick={onCreateThread} /> : null}
    {renderMoreMenu != null ? <HoverBarMoreButton renderPopout={renderMoreMenu} /> : null}
  </>
);

MessageHoverBarButtons.displayName = 'MessageHoverBarButtons';
