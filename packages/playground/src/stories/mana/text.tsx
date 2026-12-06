import { Card, ScrollerAuto, Text, TextVariants, type TextProps } from '@discord-mana/components';
import type { StoryGroup } from '../../types';
import styles from './text.module.css';

const TypographyScales = (props: Omit<TextProps, 'variant'>) => (
  <ScrollerAuto className={styles.variants}>
    {TextVariants.map((variant) => (
      <Card key={variant} className={styles.card}>
        <Text {...props} variant={variant}>
          {props.children}
        </Text>
        <Text variant="body-xs/normal" color="text-subtle">
          {variant}
        </Text>
      </Card>
    ))}
  </ScrollerAuto>
);

TypographyScales.displayName = 'TypographyScales';

const text: StoryGroup = {
  title: 'Text',
  stories: [
    {
      name: 'Text',
      id: 'text',
      component: Text,
      controls: {
        variant: {
          label: 'Variant',
          type: 'select',
          defaultValue: 'body-sm/normal',
          options: TextVariants.map((variant) => ({ label: variant, value: variant })),
        },
        color: {
          label: 'Color',
          type: 'select',
          defaultValue: 'text-strong',
          options: [
            { label: 'Strong', value: 'text-strong' },
            { label: 'Default', value: 'text-default' },
            { label: 'Subtle', value: 'text-subtle' },
            { label: 'Muted', value: 'text-muted' },
            { label: 'Positive', value: 'text-feedback-positive' },
            { label: 'Critical', value: 'text-feedback-critical' },
            { label: 'Warning', value: 'text-feedback-warning' },
            { label: 'Info', value: 'text-feedback-info' },
          ],
        },
        children: { label: 'Text', type: 'text', defaultValue: 'Hello, world!' },
      },
    },
    {
      name: 'Typography Scales',
      id: 'text-scales',
      component: TypographyScales,
      controls: { children: { label: 'Text', type: 'text', defaultValue: 'Hello, world!' } },
    },
  ],
};

export default text;
