import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import clsx from 'clsx';
import { AppRoot, BlobMask, HeaderBar, IconButton, NavItem, ScrollerThin, Tooltip } from '@discord-mana/components';
import { MenuIcon } from '@discord-mana/icons';
import { MessageDisplayCompactContext } from '@discord-mana/messages';
import { ThemeTypes, type Theme } from '@discord-mana/tokens';
import { useAppSettings, type ThemeSetting } from './appSettings';
import { dynamicGraphicComponents } from './dynamicGraphics';
import { getDefaultProps } from './ControlsPanel';
import { CopyLinkButton } from './CopyLinkButton';
import { NavigationDrawer } from './NavigationDrawer';
import { playgroundStore } from './playgroundStore';
import frameStyles from './PlaygroundFrame.module.css';
import styles from './Playground.module.css';
import { SettingsButton } from './SettingsButton';
import { StorySidebar } from './StorySidebar';
import { getChangedProps } from './storyProps';
import { StoryView } from './StoryView';
import type { Collection, Story } from './types';
import { parseOverrides, readLocation, writeLocation } from './url';

// Renders a single story with no chrome, laid out exactly like the reference server's story page,
// so the two can be screenshotted and diffed.
const EmbeddedStory = ({ story, overrides }: { story: Story; overrides: Record<string, string> }) => {
  const Component = story.component;
  const props = { ...getDefaultProps(story.controls), ...parseOverrides(story.controls, overrides) };
  return (
    <div data-story={story.id} style={{ padding: 24 }}>
      <Component {...props} />
    </div>
  );
};

EmbeddedStory.displayName = 'EmbeddedStory';

const initialLocation = readLocation();

// Keeps the address in step with what's shown, changed controls included, so a reload restores it. A component
// of its own so that changing a control doesn't re-render the whole playground.
const LocationSync = ({ collection, story, theme }: { collection?: string; story: Story | null; theme: Theme }) => {
  const currentProps = playgroundStore.useField('currentProps');
  const currentDefaults = playgroundStore.useField('currentDefaults');
  useEffect(() => {
    const changed = story != null ? getChangedProps(story, currentProps, currentDefaults) : {};
    writeLocation(collection, story?.id ?? null, theme, changed);
  }, [collection, story, theme, currentProps, currentDefaults]);
  return null;
};

LocationSync.displayName = 'LocationSync';

// The app components Discord's client registers for dynamic graphics (only its demo one exists here).
const MANA_CONTEXT = { dynamicGraphicComponents };

playgroundStore.setState({
  selectedCollection: initialLocation.collection,
  selectedStory: initialLocation.story,
  controlOverrides: Object.keys(initialLocation.overrides).length > 0 ? initialLocation.overrides : null,
});

// Like the client's body, the page itself never scrolls; the root's top offset would otherwise let it.
if (!initialLocation.embed) document.body.style.overflow = 'hidden';

const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );

// Below this width the sidebar and controls don't fit beside the story: the story list moves into a drawer and
// the controls into a sheet under the story. Keep in sync with Playground.module.css.
const NARROW_QUERY = '(max-width: 900px)';

const useResolvedTheme = (setting: ThemeSetting): Theme => {
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  if (setting !== 'system') return setting;
  return systemDark ? ThemeTypes.DARK : ThemeTypes.LIGHT;
};

const selectCollection = (id: string) =>
  playgroundStore.setState({ selectedCollection: id, selectedStory: null, controlOverrides: null, currentProps: null });

const selectStory = (id: string) =>
  playgroundStore.setState({ selectedStory: id, controlOverrides: null, currentProps: null });

const selectCollectionStory = (collection: string, story: string) =>
  playgroundStore.setState({
    selectedCollection: collection,
    selectedStory: story,
    controlOverrides: null,
    currentProps: null,
  });

export const Playground = ({ collections }: { collections: Collection[] }) => {
  const settings = useAppSettings();
  const theme = useResolvedTheme(settings.theme);
  const selectedCollection = playgroundStore.useField('selectedCollection');
  const selectedStory = playgroundStore.useField('selectedStory');
  const controlsLayout = playgroundStore.useField('controlsLayout');
  const narrow = useMediaQuery(NARROW_QUERY);
  const [drawerOpen, setDrawerOpen] = useState(false);
  if (drawerOpen && !narrow) setDrawerOpen(false);

  const { collection, group, story } = useMemo(() => {
    const found = selectedCollection != null ? collections.find((c) => c.id === selectedCollection) : collections[0];
    if (found == null) return { collection: null, group: null, story: null };
    const foundGroup = found.groups.find((g) => g.stories.some((s) => s.id === selectedStory));
    return {
      collection: found,
      group: foundGroup,
      story: foundGroup?.stories.find((s) => s.id === selectedStory) ?? null,
    };
  }, [selectedCollection, selectedStory, collections]);

  const Provider = collection?.Provider;

  if (initialLocation.embed) {
    if (story == null) return null;
    const embedded = <EmbeddedStory story={story} overrides={initialLocation.overrides} />;
    return (
      <AppRoot theme={theme} manaContext={MANA_CONTEXT}>
        {Provider != null ? <Provider>{embedded}</Provider> : embedded}
      </AppRoot>
    );
  }

  const collectionName = collection?.name ?? 'Design System';
  const storyName = story?.name;
  const view =
    story != null && group != null ? (
      <StoryView key={story.id} story={story} controlsLayout={controlsLayout} narrow={narrow} />
    ) : null;
  const HeaderControl = collection?.HeaderControl;

  return (
    <AppRoot
      theme={theme}
      manaContext={MANA_CONTEXT}
      reducedMotion={settings.reducedMotion}
      highContrastMode={settings.highContrastMode}
      saturation={settings.saturation}
      density={settings.uiDensity}
      switchIconsEnabled={settings.switchIconsEnabled}
    >
      <div
        className={clsx(styles.root, frameStyles.root, { [styles.narrow]: narrow })}
        data-testid="component-playground"
      >
        <LocationSync collection={collection?.id} story={story} theme={theme} />
        {!narrow && (
          <div className={styles.group}>
            {collections.map((c) => (
              <BlobMask key={c.id}>
                <Tooltip position="right" text={`${c.name} Design System`}>
                  <NavItem
                    name={c.name}
                    selected={(selectedCollection ?? collections[0]?.id) === c.id}
                    onClick={() => selectCollection(c.id)}
                  />
                </Tooltip>
              </BlobMask>
            ))}
          </div>
        )}
        <div className={clsx(styles.content, frameStyles.column)}>
          <HeaderBar className={styles.header}>
            {narrow && (
              <IconButton
                size="md"
                variant="icon-only"
                icon={MenuIcon}
                aria-label="Stories"
                aria-haspopup="dialog"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
              />
            )}
            {(!narrow || storyName == null) && <HeaderBar.Title>{collectionName}</HeaderBar.Title>}
            {storyName != null ? (
              <>
                {!narrow && <HeaderBar.Caret className={styles.headerDivider} />}
                <HeaderBar.Title>{storyName}</HeaderBar.Title>
              </>
            ) : null}
            {collection != null ? (
              <CopyLinkButton collection={collection} story={story} size={narrow ? 'md' : 'sm'} />
            ) : null}
            <div className={styles.headerRight}>
              {HeaderControl != null ? <HeaderControl /> : null}
              <SettingsButton narrow={narrow} />
            </div>
          </HeaderBar>
          <div className={clsx(styles.page, frameStyles.page)}>
            {!narrow && (
              <ScrollerThin fade className={styles.sidebar}>
                {collection != null ? (
                  <StorySidebar groups={collection.groups} selectedStory={selectedStory} onStorySelect={selectStory} />
                ) : null}
              </ScrollerThin>
            )}
            <div className={styles.content}>
              <MessageDisplayCompactContext.Provider value={settings.messageDisplayCompact}>
                {Provider != null ? <Provider>{view}</Provider> : view}
              </MessageDisplayCompactContext.Provider>
            </div>
          </div>
        </div>
        {narrow && drawerOpen && collection != null && (
          <NavigationDrawer
            collections={collections}
            selectedCollection={collection.id}
            selectedStory={story?.id ?? null}
            onStorySelect={(collectionId, storyId) => {
              selectCollectionStory(collectionId, storyId);
              setDrawerOpen(false);
            }}
            onClose={() => setDrawerOpen(false)}
          />
        )}
      </div>
    </AppRoot>
  );
};

Playground.displayName = 'Playground';
