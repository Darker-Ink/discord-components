import { ProgressBar, type ProgressBarSize } from '@discord-mana/components';
import type { StoryGroup } from '../../types';

interface ProgressBarStoryProps {
  value: number;
  isIndeterminate: boolean;
  size: ProgressBarSize;
  animate: boolean;
}

const ProgressBarStory = ({ value, isIndeterminate, size, animate }: ProgressBarStoryProps) =>
  isIndeterminate ? (
    <ProgressBar isIndeterminate size={size} animate={animate} aria-label="Progress" />
  ) : (
    <ProgressBar value={value} size={size} animate={animate} aria-label="Progress" />
  );

ProgressBarStory.displayName = 'ProgressBarStory';

const progressBar: StoryGroup = {
  title: 'ProgressBar',
  stories: [
    {
      name: 'ProgressBar',
      id: 'progress-bar',
      component: ProgressBarStory,
      controls: {
        value: {
          label: 'Value',
          type: 'slider',
          defaultValue: 50,
          minValue: 0,
          maxValue: 100,
          isVisible: (props) => props.isIndeterminate !== true,
        },
        isIndeterminate: { label: 'Indeterminate', type: 'boolean', defaultValue: false },
        size: {
          label: 'Size',
          type: 'select',
          defaultValue: 'lg',
          options: [
            { label: 'xs (2px)', value: 'xs' },
            { label: 'sm (4px)', value: 'sm' },
            { label: 'md (6px)', value: 'md' },
            { label: 'lg (8px)', value: 'lg' },
          ],
        },
        animate: {
          label: 'Animate',
          hint: 'Eases the bar between values, or runs the indeterminate sweep.',
          type: 'boolean',
          defaultValue: true,
        },
      },
    },
  ],
};

export default progressBar;
