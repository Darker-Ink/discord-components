import { useRef, useState, type KeyboardEvent } from 'react';
import { IconButton, Select, Text, useFocusLock } from '@discord-mana/components';
import { XSmallIcon } from '@discord-mana/icons';
import styles from './Playground.module.css';
import { StorySidebar } from './StorySidebar';
import type { Collection } from './types';

interface NavigationDrawerProps {
  collections: Collection[];
  selectedCollection: string;
  selectedStory: string | null;
  onStorySelect: (collection: string, story: string) => void;
  onClose: () => void;
}

// The narrow layout's collection switcher and story list, over the story. Switching collections here only
// browses them; picking a story opens it and closes the drawer.
export const NavigationDrawer = ({
  collections,
  selectedCollection,
  selectedStory,
  onStorySelect,
  onClose,
}: NavigationDrawerProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [browsedCollection, setBrowsedCollection] = useState(selectedCollection);
  const collection = collections.find((c) => c.id === browsedCollection) ?? collections[0];
  useFocusLock(panelRef);
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onClose();
  };
  return (
    <div className={styles.drawerLayer} onKeyDown={handleKeyDown}>
      <div className={styles.drawerBackdrop} onClick={onClose} aria-hidden />
      <div ref={panelRef} className={styles.drawer} role="dialog" aria-modal aria-label="Stories">
        <div className={styles.drawerHeader}>
          <Text variant="heading-md/semibold" color="text-strong">
            Stories
          </Text>
          <IconButton size="md" variant="icon-only" icon={XSmallIcon} aria-label="Close" onClick={onClose} />
        </div>
        <div className={styles.drawerBody}>
          <Select
            label="Collection"
            selectionMode="single"
            fullWidth
            value={browsedCollection}
            onSelectionChange={(value) => {
              if (value != null) setBrowsedCollection(value);
            }}
            options={collections.map((c) => ({ id: c.id, value: c.id, label: c.name }))}
          />
          <div className={styles.drawerStories}>
            <StorySidebar
              key={collection.id}
              groups={collection.groups}
              selectedStory={collection.id === selectedCollection ? selectedStory : null}
              onStorySelect={(story) => onStorySelect(collection.id, story)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

NavigationDrawer.displayName = 'NavigationDrawer';
