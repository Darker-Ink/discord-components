import { useState } from 'react';
import { Button, FloatingLayer, Text, type FloatingLayerPlacement } from '@discord-mana/components';
import type { StoryGroup } from '../../types';
import styles from './floating-layer.module.css';

interface FloatingLayerStoryProps {
  placement: FloatingLayerPlacement;
  spacing: number;
  autoFlip: boolean;
  autoShift: boolean;
}

const FloatingLayerStory = ({ placement, spacing, autoFlip, autoShift }: FloatingLayerStoryProps) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.stage}>
      <FloatingLayer
        open={open}
        onOpenChange={setOpen}
        placement={placement}
        spacing={spacing}
        autoFlip={autoFlip}
        autoShift={autoShift}
        renderLayer={() => (
          <div className={styles.layer}>
            <Text variant="body-sm/medium">FloatingLayer Content</Text>
          </div>
        )}
      >
        {({ ref, props }) => (
          <Button variant="primary" text="Target Element" onClick={() => setOpen(!open)} {...props} buttonRef={ref} />
        )}
      </FloatingLayer>
    </div>
  );
};

FloatingLayerStory.displayName = 'FloatingLayerStory';

const floatingLayer: StoryGroup = {
  title: 'FloatingLayer',
  stories: [
    {
      name: 'FloatingLayer',
      id: 'popover-layer',
      component: FloatingLayerStory,
      controls: {
        placement: {
          label: 'Placement',
          type: 'select',
          defaultValue: 'bottom',
          options: [
            { label: 'Top', value: 'top' },
            { label: 'Top Start', value: 'top-start' },
            { label: 'Top End', value: 'top-end' },
            { label: 'Bottom', value: 'bottom' },
            { label: 'Bottom Start', value: 'bottom-start' },
            { label: 'Bottom End', value: 'bottom-end' },
            { label: 'Left', value: 'left' },
            { label: 'Left Start', value: 'left-start' },
            { label: 'Left End', value: 'left-end' },
            { label: 'Right', value: 'right' },
            { label: 'Right Start', value: 'right-start' },
            { label: 'Right End', value: 'right-end' },
          ],
        },
        spacing: { label: 'Spacing (px)', type: 'number', defaultValue: 8 },
        autoFlip: {
          label: 'Flip to fit',
          hint: 'Moves to the opposite side when there is no room, like at phone width.',
          type: 'boolean',
          defaultValue: true,
        },
        autoShift: {
          label: 'Shift to fit',
          hint: 'Slides along the target to stay on screen.',
          type: 'boolean',
          defaultValue: true,
        },
      },
    },
  ],
};

export default floatingLayer;
