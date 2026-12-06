import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  Anchor,
  H,
  Heading,
  HeadingLevel,
  KeyCombo,
  MarqueeText,
  Stack,
  Text,
  TextVariants,
  type TextVariant,
} from '@discord-mana/components';
import type { StoryGroup } from '../../types';
import styles from './components.module.css';
import { valueOptions } from './shared';

const variantOptions = valueOptions(TextVariants);

interface HeadingStoryProps {
  variant: TextVariant;
  text: string;
  forceLevel: number | undefined;
}

// Shows which element (h1–h6) the heading inside it rendered, since the level isn't visible otherwise.
const LevelTag = ({ children }: { children: ReactNode }) => {
  const [tag, setTag] = useState<string | null>(null);
  return (
    <Stack direction="horizontal" gap={12} align="baseline">
      <Text variant="mono-md/normal" color="text-muted" className={styles.levelTag}>
        {tag}
      </Text>
      <div ref={(element) => setTag(element?.querySelector('h1, h2, h3, h4, h5, h6')?.tagName.toLowerCase() ?? null)}>
        {children}
      </div>
    </Stack>
  );
};

LevelTag.displayName = 'LevelTag';

// Each HeadingLevel nests the next heading one level deeper (h1 → h2 → h3).
const HeadingStory = ({ variant, text, forceLevel }: HeadingStoryProps) => (
  // An emptied number field reads as 0, which isn't a level.
  <HeadingLevel forceLevel={forceLevel != null && forceLevel >= 1 ? Math.floor(forceLevel) : undefined}>
    <Stack gap={12}>
      <LevelTag>
        <Heading variant={variant}>{text}</Heading>
      </LevelTag>
      <HeadingLevel
        component={
          <LevelTag>
            <Heading variant="heading-md/semibold">Nested section</Heading>
          </LevelTag>
        }
      >
        <LevelTag>
          <Heading variant="heading-sm/semibold">Deeper section</Heading>
        </LevelTag>
        <LevelTag>
          <H style={{ color: 'var(--text-default)', margin: 0 }}>Plain H at the same level</H>
        </LevelTag>
      </HeadingLevel>
    </Stack>
  </HeadingLevel>
);

HeadingStory.displayName = 'HeadingStory';

interface AnchorStoryProps {
  text: string;
  href: string;
  useDefaultUnderlineStyles: boolean;
  inText: boolean;
}

const AnchorStory = ({ text, inText, ...props }: AnchorStoryProps) => {
  const anchor = (
    <Anchor {...props} target="_blank">
      {text}
    </Anchor>
  );
  return inText ? (
    <Text variant="body-md/normal">Read the {anchor} before you post.</Text>
  ) : (
    <Text variant="body-md/normal">{anchor}</Text>
  );
};

AnchorStory.displayName = 'AnchorStory';

const SHORTCUTS = ['mod+k', 'ctrl+shift+i', 'alt+up', 'shift+return', 'esc', 'mod+backspace', 'pageup', 'left+right'];

const KeyComboStory = ({ shortcut, dim }: { shortcut: string; dim: boolean }) => (
  <Stack gap={12}>
    <KeyCombo shortcut={shortcut} dim={dim} />
    {SHORTCUTS.map((keys) => (
      <Stack key={keys} direction="horizontal" gap={12} align="center">
        <Text variant="body-sm/normal" color="text-subtle" style={{ width: 120 }}>
          {keys}
        </Text>
        <KeyCombo shortcut={keys} dim={dim} />
      </Stack>
    ))}
  </Stack>
);

KeyComboStory.displayName = 'KeyComboStory';

interface MarqueeTextStoryProps {
  variant: TextVariant;
  text: string;
  width: number;
}

// The text scrolls on hover when it doesn't fit its container.
const MarqueeTextStory = ({ variant, text, width }: MarqueeTextStoryProps) => (
  <div
    className={clsx(styles.frame, MarqueeText.rowClassName)}
    style={{ width, maxWidth: '100%', padding: 8, color: 'var(--text-default)' }}
  >
    <MarqueeText variant={variant}>{text}</MarqueeText>
  </div>
);

MarqueeTextStory.displayName = 'MarqueeTextStory';

const typography: StoryGroup = {
  title: 'Typography',
  stories: [
    {
      name: 'Heading',
      id: 'heading',
      component: HeadingStory,
      controls: {
        variant: { label: 'Variant', type: 'select', defaultValue: 'heading-xl/semibold', options: variantOptions },
        text: { label: 'Text', type: 'text', defaultValue: 'Server Settings' },
        forceLevel: { label: 'Force Level', type: 'number', defaultValue: undefined, minValue: 1 },
      },
    },
    {
      name: 'Anchor',
      id: 'anchor',
      component: AnchorStory,
      controls: {
        text: { label: 'Text', type: 'text', defaultValue: 'Community Guidelines' },
        href: { label: 'Href', type: 'text', defaultValue: 'https://discord.com/guidelines' },
        useDefaultUnderlineStyles: { label: 'Default Underline Styles', type: 'boolean', defaultValue: true },
        inText: { label: 'Inside Text', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: 'KeyCombo',
      id: 'key-combo',
      component: KeyComboStory,
      controls: {
        shortcut: { label: 'Shortcut', type: 'text', defaultValue: 'mod+shift+k' },
        dim: { label: 'Dim', type: 'boolean', defaultValue: false },
      },
    },
    {
      name: 'MarqueeText',
      id: 'marquee-text',
      component: MarqueeTextStory,
      controls: {
        variant: { label: 'Variant', type: 'select', defaultValue: 'body-sm/medium', options: variantOptions },
        text: {
          label: 'Text',
          type: 'text',
          defaultValue: 'Listening to a song with a very long title that does not fit',
        },
        width: { label: 'Width', type: 'slider', defaultValue: 200, minValue: 80, maxValue: 600 },
      },
    },
  ],
};

export default typography;
