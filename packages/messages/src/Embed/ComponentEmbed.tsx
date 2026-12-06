import type { MouseEventHandler } from 'react';
import clsx from 'clsx';
import { Clickable } from '@discord-mana/components';
import { XSmallIcon } from '@discord-mana/icons';
import {
  AutoMeasuredNestedContainer,
  ComponentLayoutRoot,
  useMeasuredWidth,
} from '../MessageComponents/ComponentLayout';
import { ComponentStateProvider } from '../MessageComponents/ComponentState';
import { renderComponents } from '../MessageComponents/MessageComponents';
import type { MessageComponent } from '../MessageComponents/types';
import { useEmbedI18n } from './embedI18n';
import type { EmbedMessage } from './types';
import messageComponentsStyles from '../MessageComponents/MessageComponents.module.css';
import styles from './ComponentEmbed.module.css';

export interface ComponentEmbedProps {
  /** The embed's components (the client's records): one Container. */
  components: readonly MessageComponent[];
  message?: EmbedMessage;
  /** Shows the "remove all embeds" button and handles it. */
  onSuppressEmbed?: MouseEventHandler<HTMLElement>;
  /** Blurs the embed while its spoiler or content warning is up. */
  hiddenSpoiler?: boolean;
}

/**
 * A `components` embed: a website's link preview built from Components v2 (a single Container). It is laid
 * out like a Components v2 message, display-only: link buttons open, every other action component is disabled.
 */
export const ComponentEmbed = ({
  components,
  message,
  onSuppressEmbed,
  hiddenSpoiler = false,
}: ComponentEmbedProps) => {
  const i18n = useEmbedI18n();
  const [ref, outerWidth] = useMeasuredWidth();
  if (components.length === 0) return null;
  return (
    <ComponentStateProvider
      components={components}
      message={message ?? {}}
      channelId={message?.channel_id}
      shouldDisableInteractiveComponents
    >
      <ComponentLayoutRoot containerInnerWidth={outerWidth}>
        <div style={{ width: '100%' }} ref={ref}>
          <AutoMeasuredNestedContainer>
            {(innerRef) => (
              <div
                ref={innerRef}
                aria-hidden={hiddenSpoiler}
                className={clsx(
                  styles.componentEmbedContainer,
                  messageComponentsStyles.container,
                  messageComponentsStyles.isComponentsV2,
                  { [styles.isHidden]: hiddenSpoiler },
                )}
              >
                {onSuppressEmbed != null ? (
                  <Clickable
                    focusProps={{ offset: { bottom: 4 } }}
                    className={styles.embedSuppressButton}
                    onClick={onSuppressEmbed}
                    aria-label={i18n.REMOVE_ALL_EMBEDS}
                  >
                    <XSmallIcon size="xs" color="currentColor" />
                  </Clickable>
                ) : null}
                {renderComponents(components)}
              </div>
            )}
          </AutoMeasuredNestedContainer>
        </div>
      </ComponentLayoutRoot>
    </ComponentStateProvider>
  );
};

ComponentEmbed.displayName = 'ComponentEmbed';
