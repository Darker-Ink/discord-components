import { Fragment, type KeyboardEvent } from 'react';
import chroma from 'chroma-js';
import { Checkbox, Select, Slider, Stack, Text, TextInput, type ListboxOption } from '@discord-mana/components';
import styles from './Playground.module.css';
import { getSliderStep, snapSliderValue, type Control, type Controls, type SelectOption } from './types';

type Props = Record<string, unknown>;

const DEFAULT_COLOR = '#000000';

export const getDefaultProps = (controls: Controls | undefined): Props =>
  Object.fromEntries(Object.entries(controls ?? {}).map(([key, control]) => [key, control.defaultValue]));

const withDefaults = (controls: Controls, props: Props): Props =>
  Object.fromEntries(Object.entries(controls).map(([key, control]) => [key, props[key] ?? control.defaultValue]));

// The native color input only takes #rrggbb.
const toSwatchColor = (value: unknown) => {
  if (value == null || value === '') return DEFAULT_COLOR;
  try {
    return chroma(value as string).hex();
  } catch {
    return DEFAULT_COLOR;
  }
};

// Controls' options are plain label/value pairs; the select gets them as listbox options.
const formatOption = (option: ListboxOption) => {
  const { label, value } = option as SelectOption;
  return { id: value as string, value, label };
};

const formatSliderValue = (value: number) => String(Math.round(1000 * value) / 1000);

const ARROW_KEY_DIRECTIONS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

type SliderControlConfig = Extract<Control, { type: 'slider' }>;

interface SliderControlProps {
  control: SliderControlConfig;
  value: number;
  onChange: (value: number) => void;
}

// A slider has one step for dragging and the arrow keys. A fine step would make the arrow keys crawl, so they
// move by 5% of the range here instead.
const SliderControl = ({ control, value, onChange }: SliderControlProps) => {
  const { label, minValue, maxValue, markers } = control;
  const range = maxValue - minValue;
  const step = getSliderStep(control);
  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = ARROW_KEY_DIRECTIONS[event.key];
    if (markers != null || direction == null || step >= range * 0.05) return;
    event.preventDefault();
    event.stopPropagation();
    onChange(snapSliderValue(control, value + direction * range * 0.05));
  };
  return (
    <div onKeyDownCapture={handleKeyDownCapture}>
      <Slider
        label={label}
        value={value}
        minValue={minValue}
        maxValue={maxValue}
        step={markers != null ? 1 : step}
        marks={markers}
        snapToMarks={markers != null}
        onChange={(next) => onChange(snapSliderValue(control, next))}
        formatValue={formatSliderValue}
      />
    </div>
  );
};

SliderControl.displayName = 'SliderControl';

interface ControlsPanelProps {
  controls: Controls;
  props: Props;
  onPropsChange: (props: Props) => void;
}

export const ControlsPanel = ({ controls, props, onPropsChange }: ControlsPanelProps) => {
  const setProp = (key: string, value: unknown) => {
    const next = { ...props, [key]: value };
    const nextResolved = withDefaults(controls, next);
    // A select whose options depend on other props falls back to its first option when its value disappears.
    for (const [name, control] of Object.entries(controls)) {
      if (control.type !== 'select' || control.getOptions == null) continue;
      const options = control.getOptions(nextResolved);
      if (options.length > 0 && !options.some((o) => o.value === nextResolved[name])) next[name] = options[0].value;
    }
    onPropsChange(next);
  };

  const resolved = withDefaults(controls, props);
  const visible = Object.entries(controls).filter(([, control]) => control.isVisible?.(resolved) ?? true);
  if (visible.length === 0) return null;

  return (
    <div className={styles.controlsSection}>
      <Stack gap={16}>
        {visible.map(([key, control]) => {
          const value = props[key] ?? control.defaultValue;
          return (
            <Fragment key={String(key)}>
              {control.type === 'select' && control.options != null && (
                <Select
                  label={control.label}
                  value={value}
                  onSelectionChange={(next) => setProp(key, next)}
                  options={(control.getOptions?.(resolved) ?? control.options) as ListboxOption[]}
                  formatOption={formatOption}
                  selectionMode="single"
                  fullWidth
                />
              )}
              {control.type === 'boolean' && (
                <Checkbox checked={value as boolean} onChange={(next) => setProp(key, next)} label={control.label} />
              )}
              {control.type === 'text' && (
                <TextInput value={value as string} onChange={(next) => setProp(key, next)} label={control.label} />
              )}
              {control.type === 'number' && (
                <TextInput
                  type="number"
                  value={String(value)}
                  min={control.minValue}
                  onChange={(next) => setProp(key, Number(next))}
                  label={control.label}
                />
              )}
              {control.type === 'slider' && (
                <SliderControl
                  control={control}
                  value={value != null ? Number(value) : 0}
                  onChange={(next) => setProp(key, next)}
                />
              )}
              {control.type === 'color' && (
                <div className={styles.colorControl}>
                  <Text variant="body-md/medium" color="text-strong" tag="label">
                    {control.label}
                  </Text>
                  <div className={styles.colorControlInput}>
                    <input
                      type="color"
                      className={styles.colorSwatch}
                      value={toSwatchColor(value)}
                      onChange={(event) => setProp(key, event.target.value)}
                    />
                    <TextInput value={(value as string | undefined) ?? ''} onChange={(next) => setProp(key, next)} />
                  </div>
                </div>
              )}
              {control.hint == null ? null : (
                <Text variant="body-xs/normal" color="text-muted" className={styles.controlHint}>
                  {control.hint}
                </Text>
              )}
            </Fragment>
          );
        })}
      </Stack>
    </div>
  );
};

ControlsPanel.displayName = 'ControlsPanel';
