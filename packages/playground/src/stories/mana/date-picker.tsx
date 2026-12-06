import { useCallback, useState } from 'react';
import { endOfMonth, getLocalTimeZone, startOfMonth, today, type DateValue } from '@internationalized/date';
import { format } from 'date-fns';
import { Button, DatePicker, Stack } from '@discord-mana/components';
import type { StoryGroup } from '../../types';

interface DatePickerStoryProps {
  label: string;
  description: string;
  errorMessage: string;
  disabled: boolean;
  required: boolean;
  showMinMax: boolean;
}

const DatePickerStory = ({
  label,
  description,
  errorMessage,
  disabled,
  required,
  showMinMax,
}: DatePickerStoryProps) => {
  const [value, setValue] = useState<DateValue | null>(today(getLocalTimeZone()));
  const onChange = useCallback((next: DateValue | null) => {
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
      <DatePicker
        label={label}
        description={description !== '' ? description : undefined}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        minValue={showMinMax ? startOfMonth(now) : undefined}
        maxValue={showMinMax ? endOfMonth(now.add({ months: 1 })) : undefined}
        errorMessage={errorMessage !== '' ? errorMessage : undefined}
        helperText={value != null ? format(value.toDate(getLocalTimeZone()), 'MMMM d, yyyy') : ''}
      />
      <Stack direction="horizontal" gap="sm">
        <Button variant="secondary" size="sm" text="Clear" onClick={clear} disabled={disabled} />
        <Button variant="secondary" size="sm" text="Set Today" onClick={setToday} disabled={disabled} />
        <Button variant="secondary" size="sm" text="Set Dec 25" onClick={setChristmas} disabled={disabled} />
      </Stack>
    </Stack>
  );
};

DatePickerStory.displayName = 'DatePickerStory';

const datePicker: StoryGroup = {
  title: 'DatePicker',
  stories: [
    {
      id: 'date-picker',
      name: 'DatePicker',
      component: DatePickerStory,
      controls: {
        label: { type: 'text', label: 'Label', defaultValue: 'Select a date' },
        description: { type: 'text', label: 'Description', defaultValue: 'Choose your preferred date' },
        errorMessage: { type: 'text', label: 'Error message', defaultValue: '' },
        disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
        required: { type: 'boolean', label: 'Required', defaultValue: false },
        showMinMax: { type: 'boolean', label: 'Limit to this month and next', defaultValue: false },
      },
    },
  ],
};

export default datePicker;
