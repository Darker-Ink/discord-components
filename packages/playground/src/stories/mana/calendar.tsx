import { useCallback, useState } from 'react';
import { endOfMonth, getLocalTimeZone, startOfMonth, today, type DateValue } from '@internationalized/date';
import { format } from 'date-fns';
import { Button, Calendar, Stack, Text } from '@discord-mana/components';
import type { StoryGroup } from '../../types';

interface CalendarStoryProps {
  disabled: boolean;
  readOnly: boolean;
  showMinMax: boolean;
}

const CalendarStory = ({ disabled, readOnly, showMinMax }: CalendarStoryProps) => {
  const [value, setValue] = useState<DateValue | null>(today(getLocalTimeZone()));
  const onChange = useCallback((next: DateValue) => {
    setValue(next);
  }, []);
  const clear = useCallback(() => {
    setValue(null);
  }, []);
  const setToday = useCallback(() => {
    setValue(today(getLocalTimeZone()));
  }, []);
  const setChristmas = useCallback(() => {
    setValue(today(getLocalTimeZone()).set({ month: 12, day: 25 }));
  }, []);
  const now = today(getLocalTimeZone());
  return (
    <Stack direction="vertical" gap="md">
      <Calendar
        value={value}
        onChange={onChange}
        disabled={disabled}
        readOnly={readOnly}
        minValue={showMinMax ? startOfMonth(now) : undefined}
        maxValue={showMinMax ? endOfMonth(now.add({ months: 1 })) : undefined}
        aria-label="Select a date"
      />
      <Text variant="body-sm/normal">
        Selected date: {value != null ? format(value.toDate(getLocalTimeZone()), 'MMMM d, yyyy') : 'None'}
      </Text>
      <Stack direction="horizontal" gap="sm">
        <Button variant="secondary" size="sm" text="Clear" onClick={clear} disabled={disabled || readOnly} />
        <Button variant="secondary" size="sm" text="Set Today" onClick={setToday} disabled={disabled || readOnly} />
        <Button
          variant="secondary"
          size="sm"
          text="Set Dec 25"
          onClick={setChristmas}
          disabled={disabled || readOnly}
        />
      </Stack>
    </Stack>
  );
};

CalendarStory.displayName = 'CalendarStory';

const calendar: StoryGroup = {
  title: 'Calendar',
  stories: [
    {
      id: 'calendar',
      name: 'Calendar',
      component: CalendarStory,
      controls: {
        disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
        readOnly: { type: 'boolean', label: 'Read only', defaultValue: false },
        showMinMax: { type: 'boolean', label: 'Limit to this month and next', defaultValue: false },
      },
    },
  ],
};

export default calendar;
