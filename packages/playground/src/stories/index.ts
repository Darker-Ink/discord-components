import { EmojiProvider, loadEmojiResolvers } from '@discord-mana/emoji';
import type { Collection, StoryGroup } from '../types';

// Groups appear in the same order as in Discord's playground.
const MANA_GROUP_ORDER = [
  'Text',
  'Badges',
  'Indicator Dot',
  'Buttons',
  'Toolbar',
  'Calendar',
  'Checkbox',
  'CheckboxGroup',
  'DatePicker',
  'DateRangePicker',
  'RadioGroup',
  'RangeCalendar',
  'Switch',
  'Modal',
  'InlineNotice',
  'GlobalBanner',
  'Countdown',
  'Input Components',
  'Select',
  'Slider',
  'Popover',
  'ProgressBar',
  'Toast',
  'Tooltip',
  'Tabs',
  'TagGroup',
  'Forms',
  'FloatingLayer',
  'Rive Animations',
];

const byOrder = (order: string[]) => (a: StoryGroup, b: StoryGroup) => {
  const rank = (group: StoryGroup) => (order.includes(group.title) ? order.indexOf(group.title) : order.length);
  return rank(a) - rank(b);
};

const manaGroups = Object.values(import.meta.glob<StoryGroup>('./mana/*.tsx', { eager: true, import: 'default' }));

// Not part of Discord's playground: message rendering (embeds, attachments, components) has no Mana stories.
const MESSAGE_GROUP_ORDER = [
  'Message',
  'Message List',
  'System messages',
  'Markdown',
  'Embeds',
  'Link Embeds',
  'Media Mosaic',
  'Media Viewer',
  'Components',
  'Builder',
  'User Profile',
  'Server Profile',
  'Member List',
  'Forum Posts',
  'Emoji',
];

const messageGroups = Object.values(
  import.meta.glob<StoryGroup>('./messages/*.tsx', { eager: true, import: 'default' }),
);

// Discord's older component collection, kept for app components that predate Mana.
const VOID_GROUP_ORDER = ['Avatar', 'Badges', 'VoidInputs', 'Menu', 'Stacked Avatars', 'Stacked Guild Icons'];

const voidGroups = Object.values(import.meta.glob<StoryGroup>('./void/*.tsx', { eager: true, import: 'default' }));

// Every other component the packages export, so each can be seen on its own.
const COMPONENTS_GROUP_ORDER = [
  'Layout',
  'Typography',
  'Buttons',
  'Feedback',
  'Overlays',
  'Forms',
  'Permissions',
  'Navigation',
  'Media',
  'Message Parts',
  'Icons',
  'Legacy',
  'Utilities',
];

const componentsGroups = Object.values(
  import.meta.glob<StoryGroup>('./components/*.tsx', { eager: true, import: 'default' }),
);

// Loads the Twemoji lookup while the playground starts, so message stories don't show emoji as text first.
void loadEmojiResolvers('twemoji');

export const collections: Collection[] = [
  { id: 'mana', name: 'Mana', groups: manaGroups.sort(byOrder(MANA_GROUP_ORDER)) },
  { id: 'void', name: 'Void', groups: voidGroups.sort(byOrder(VOID_GROUP_ORDER)) },
  // Unicode emoji in the message stories are drawn with Twemoji, like the client's.
  {
    id: 'messages',
    name: 'Messages',
    groups: messageGroups.sort(byOrder(MESSAGE_GROUP_ORDER)),
    Provider: EmojiProvider,
  },
  { id: 'components', name: 'Components', groups: componentsGroups.sort(byOrder(COMPONENTS_GROUP_ORDER)) },
];
