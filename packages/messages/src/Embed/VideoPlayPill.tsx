import { useContext, type MouseEventHandler } from 'react';
import clsx from 'clsx';
import { Clickable } from '@discord-mana/components';
import { ExternalLinkIcon, PlayIcon } from '@discord-mana/icons';
import { useEmbedI18n } from './embedI18n';
import { useMediaContext } from '../media/MediaContext';
import { MediaInteractionContext } from '../media/MediaInteractionContext';
import type { RenderLinkComponent } from './renderProps';
import styles from './VideoPlayPill.module.css';

export interface VideoPlayPillProps {
  onPlay?: MouseEventHandler<HTMLElement> | null;
  externalURL?: string;
  className?: string;
  renderLinkComponent: RenderLinkComponent;
  /** Shows a non-interactive play icon when there's nothing to play. */
  inactive?: boolean;
  messageId?: string;
  channelId?: string;
}

/** The dark pill over a video thumbnail: a play button and/or a link to the video's page. */
export const VideoPlayPill = ({
  onPlay,
  externalURL,
  className,
  renderLinkComponent,
  inactive,
  messageId,
  channelId,
}: VideoPlayPillProps) => {
  const { disableInteractions } = useContext(MediaInteractionContext);
  const i18n = useEmbedI18n();
  const mediaI18n = useMediaContext().i18n;
  return (
    <div className={clsx(className, styles.wrapper, { [styles.disableInteractions]: disableInteractions })}>
      {inactive && onPlay == null ? (
        <div className={styles.iconWrapper}>
          <PlayIcon size="xs" color="currentColor" className={clsx(styles.iconPlay, styles.icon)} />
        </div>
      ) : null}
      {onPlay != null ? (
        <Clickable
          onClick={onPlay}
          className={clsx(styles.iconWrapperActive, styles.iconWrapper)}
          tabIndex={inactive ? -1 : 0}
          aria-label={mediaI18n.PLAY}
        >
          <PlayIcon size="xs" color="currentColor" className={clsx(styles.iconPlay, styles.icon)} />
        </Clickable>
      ) : null}
      {externalURL != null
        ? renderLinkComponent({
            href: externalURL,
            target: '_blank',
            rel: 'noreferrer noopener',
            className: clsx(styles.iconWrapperActive, styles.iconWrapper),
            children: (
              <ExternalLinkIcon
                aria-label={i18n.OPEN_LINK}
                className={
                  onPlay != null
                    ? clsx(styles.iconExternalMargins, styles.icon)
                    : clsx(styles.iconExternal, styles.icon)
                }
              />
            ),
            messageId,
            channelId,
          })
        : null}
    </div>
  );
};

VideoPlayPill.displayName = 'VideoPlayPill';
