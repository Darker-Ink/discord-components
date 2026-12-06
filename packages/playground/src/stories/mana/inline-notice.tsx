import { useState } from 'react';
import { Anchor, Button, InlineNotice, Stack, type InlineNoticeType } from '@discord-mana/components';
import type { Controls, StoryGroup } from '../../types';

// Discord's English copy for its keyboard-navigation string, which the story uses as real copy with a
// link. Its `$link` tag renders an Anchor to the `keyboardNavArticle` URL.
const keyboardNavMessage = (keyboardNavArticle: string) => [
  'This key is used for ',
  <Anchor key="link" href={keyboardNavArticle}>
    keyboard navigation
  </Anchor>,
  '. It will no longer activate Keyboard Mode.',
];

const controls: Controls = {
  type: {
    label: 'Type',
    type: 'select',
    defaultValue: 'critical',
    options: [
      { label: 'Info', value: 'info' },
      { label: 'Success', value: 'success' },
      { label: 'Warning', value: 'warning' },
      { label: 'Critical', value: 'critical' },
    ],
  },
  text: {
    label: 'Message',
    type: 'text',
    defaultValue: 'Something went wrong. Please try again, or reach out to support if it keeps happening.',
    isVisible: (props) => props.withLink !== true,
  },
  withLink: {
    label: 'Use a message with a link',
    hint: 'Replaces the message with one of Discord’s notices that links to a help article.',
    type: 'boolean',
    defaultValue: false,
  },
  hidden: { label: 'Hidden', type: 'boolean', defaultValue: false },
  title: { label: 'Title (empty for none)', type: 'text', defaultValue: 'Notice title' },
  dismissable: { label: 'Dismissable', type: 'boolean', defaultValue: true },
  ctaText: { label: 'Button text (empty for none)', type: 'text', defaultValue: 'Take action' },
  ctaLoading: {
    label: 'Button loading',
    type: 'boolean',
    defaultValue: false,
    isVisible: (props) => props.ctaText !== '',
  },
};

interface InlineNoticeStoryProps {
  type: InlineNoticeType;
  text: string;
  withLink: boolean;
  hidden: boolean;
  title: string;
  dismissable: boolean;
  ctaText: string;
  ctaLoading: boolean;
}

const InlineNoticeStory = ({
  type,
  text,
  withLink,
  hidden,
  title,
  dismissable,
  ctaText,
  ctaLoading,
}: InlineNoticeStoryProps) => {
  const [dismissed, setDismissed] = useState(false);
  const message = withLink ? keyboardNavMessage('https://support.discord.com') : text;
  if (dismissed)
    return (
      <Stack direction="horizontal">
        <Button text="Reset dismissed notice" variant="secondary" size="sm" onClick={() => setDismissed(false)} />
      </Stack>
    );
  return (
    <InlineNotice
      type={type}
      hidden={hidden}
      message={message}
      title={title === '' ? undefined : title}
      onDismiss={dismissable ? () => setDismissed(true) : undefined}
      action={ctaText === '' ? undefined : { text: ctaText, onClick: () => {}, loading: ctaLoading }}
      role="alert"
    />
  );
};

InlineNoticeStory.displayName = 'InlineNoticeStory';

const inlineNotice: StoryGroup = {
  title: 'InlineNotice',
  stories: [{ name: 'InlineNotice', id: 'inline-notice', component: InlineNoticeStory, controls }],
};

export default inlineNotice;
