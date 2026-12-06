import { useId, useLayoutEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Clickable, Text } from '@discord-mana/components';
import { ChevronSmallDownIcon, ChevronSmallUpIcon } from '@discord-mana/icons';
import { ControlsPanel } from './ControlsPanel';
import { ControlsLayout, playgroundStore, type ControlsLayoutType } from './playgroundStore';
import styles from './Playground.module.css';
import { getInitialProps } from './storyProps';
import type { Story } from './types';

type Props = Record<string, unknown>;

const useNoDefaultOverrides = () => null;

interface StoryViewProps {
  story: Story;
  controlsLayout: ControlsLayoutType;
  /** Puts the controls in a sheet under the story that opens and closes, whatever the layout setting. */
  narrow?: boolean;
}

// The story on its canvas, with its controls on the right, at the bottom or hidden.
export const StoryView = ({ story, controlsLayout, narrow = false }: StoryViewProps) => {
  const controlsId = useId();
  const [sheetOpen, setSheetOpen] = useState(false);
  const controlOverrides = playgroundStore.useField('controlOverrides');
  const useDefaultOverrides = story.useDefaultOverrides ?? useNoDefaultOverrides;
  const defaults = useDefaultOverrides();
  const defaultsKey = useMemo(() => JSON.stringify(defaults), [defaults]);
  const key = `${story.id}:${defaultsKey}`;
  const [propsKey, setPropsKey] = useState(key);
  const [props, setProps] = useState<Props>(() => getInitialProps(story, controlOverrides, defaults));
  // Start over from the defaults when they change.
  if (propsKey !== key) {
    setPropsKey(key);
    setProps(getInitialProps(story, controlOverrides, defaults));
  }
  useLayoutEffect(() => {
    playgroundStore.setState({ currentProps: props, currentDefaults: defaults, controlOverrides: null });
    // Only when the story or its defaults change; later prop changes are published as they happen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const Component = story.component;
  const layout = narrow ? ControlsLayout.BOTTOM : controlsLayout;
  const hasControls = story.controls != null || story.ControlsExtension != null;
  const showControls = layout !== ControlsLayout.HIDDEN && hasControls && (!narrow || sheetOpen);

  return (
    <div
      className={clsx(styles.main, {
        [styles.mainBottomLayout]: layout === ControlsLayout.BOTTOM,
        [styles.mainRightLayout]: layout === ControlsLayout.RIGHT,
      })}
    >
      <div className={styles.canvas}>
        <div className={styles.storyContent}>
          <Component key={story.id} {...props} />
        </div>
      </div>
      {narrow && hasControls && (
        <Clickable
          tag="button"
          className={styles.controlsToggle}
          aria-expanded={sheetOpen}
          aria-controls={controlsId}
          onClick={() => setSheetOpen((open) => !open)}
        >
          <Text variant="body-md/semibold" color="text-strong">
            Controls
          </Text>
          {sheetOpen ? (
            <ChevronSmallDownIcon size="md" color="currentColor" />
          ) : (
            <ChevronSmallUpIcon size="md" color="currentColor" />
          )}
        </Clickable>
      )}
      {showControls && (
        <div
          id={controlsId}
          className={clsx(styles.controls, {
            [styles.controlsBottom]: layout === ControlsLayout.BOTTOM,
            [styles.controlsRight]: layout === ControlsLayout.RIGHT,
            [styles.controlsSheet]: narrow,
          })}
        >
          {story.ControlsExtension != null && <story.ControlsExtension />}
          {story.controls != null && (
            <ControlsPanel
              controls={story.controls}
              props={props}
              onPropsChange={(next) => {
                setProps(next);
                playgroundStore.setState({ currentProps: next });
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

StoryView.displayName = 'StoryView';
