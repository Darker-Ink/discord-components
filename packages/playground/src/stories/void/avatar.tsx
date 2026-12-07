import { useEffect, useState } from 'react';
import {
  AnimatedAvatar,
  Avatar,
  AvatarSizes,
  Stack,
  Status,
  StatusBackdropColors,
  StatusTypes,
  Text,
  type AnimatedAvatarProps,
  type AvatarProps,
  type AvatarSize,
  type StatusBackdropColor,
  type StatusProps,
  type StatusType,
} from '@discord-mana/components';
import type { StoryGroup } from '../../types';
import { valueOptions } from '../components/shared';

// Discord's story shows the signed-in user's avatar; without an account this is the first default avatar.
export const SAMPLE_AVATAR_URL = '/void/default-avatar-0.png';

// The deprecated sizes and SIZE_152 have no status masks, so they can't show a status.
const NO_STATUS_SIZES: AvatarSize[] = [
  AvatarSizes.SIZE_152,
  AvatarSizes.DEPRECATED_SIZE_30,
  AvatarSizes.DEPRECATED_SIZE_60,
  AvatarSizes.DEPRECATED_SIZE_100,
];

const canShowStatus = (props: Record<string, unknown>) => !NO_STATUS_SIZES.includes(props.size as AvatarSize);

// Mobile and VR only change the online status.
const isOnline = (props: Record<string, unknown>) => canShowStatus(props) && props.status === StatusTypes.ONLINE;

interface AvatarStoryProps {
  size?: AvatarSize;
  status?: StatusType | null;
  isVR?: boolean;
  isMobile?: boolean;
  src?: string;
}

const AvatarStory = ({
  size = AvatarSizes.SIZE_48,
  status,
  isVR = false,
  isMobile = false,
  src = SAMPLE_AVATAR_URL,
}: AvatarStoryProps) => (
  <Avatar
    src={src}
    size={size}
    aria-label="Sample User"
    status={NO_STATUS_SIZES.includes(size) ? null : status}
    isVR={isVR}
    isMobile={isMobile}
  />
);

AvatarStory.displayName = 'AvatarStory';

// Sizes that have status masks (the deprecated sizes and SIZE_152 can't show a status).
const STATUS_AVATAR_SIZES = [
  AvatarSizes.SIZE_16,
  AvatarSizes.SIZE_20,
  AvatarSizes.SIZE_24,
  AvatarSizes.SIZE_32,
  AvatarSizes.SIZE_40,
  AvatarSizes.SIZE_44,
  AvatarSizes.SIZE_48,
  AvatarSizes.SIZE_56,
  AvatarSizes.SIZE_72,
  AvatarSizes.SIZE_80,
  AvatarSizes.SIZE_96,
  AvatarSizes.SIZE_120,
];

const STATUSES: StatusType[] = [
  StatusTypes.ONLINE,
  StatusTypes.IDLE,
  StatusTypes.DND,
  StatusTypes.STREAMING,
  StatusTypes.OFFLINE,
  StatusTypes.INVISIBLE,
];

const STATUS_NAMES: Record<StatusType, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  streaming: 'Streaming',
  offline: 'Offline',
  invisible: 'Invisible',
  unknown: 'Unknown',
};

const statusOptions = STATUSES.map((status) => ({ label: STATUS_NAMES[status], value: status }));

const Label = ({ children }: { children: string }) => (
  <Text variant="body-sm/medium" color="text-subtle" style={{ width: 120 }}>
    {children}
  </Text>
);

Label.displayName = 'Label';

interface AnimatedAvatarStoryProps {
  size: AvatarSize;
  status: StatusType;
  cycleStatuses: boolean;
  isMobile: boolean;
  isVR: boolean;
  isTyping: boolean;
  pulseStatusIcon: boolean;
  statusTooltip: boolean;
  statusBackdropColor: StatusBackdropColor | null;
}

// Cycling steps through every status (and mobile) so each transition can be watched.
const CYCLE: { status: StatusType; isMobile: boolean }[] = [
  { status: StatusTypes.ONLINE, isMobile: false },
  { status: StatusTypes.IDLE, isMobile: false },
  { status: StatusTypes.DND, isMobile: false },
  { status: StatusTypes.STREAMING, isMobile: false },
  { status: StatusTypes.OFFLINE, isMobile: false },
  { status: StatusTypes.ONLINE, isMobile: true },
];

const useCycle = (enabled: boolean) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => setIndex((value) => (value + 1) % CYCLE.length), 1500);
    return () => clearInterval(interval);
  }, [enabled]);
  return enabled ? CYCLE[index] : null;
};

const AnimatedAvatarStory = ({
  size,
  status,
  cycleStatuses,
  isMobile,
  isVR,
  isTyping,
  pulseStatusIcon,
  statusTooltip,
  statusBackdropColor,
}: AnimatedAvatarStoryProps) => {
  const cycle = useCycle(cycleStatuses);
  // Hidden controls keep their values; only pass them on while they apply.
  const online = cycle == null && status === StatusTypes.ONLINE;
  return (
    <AnimatedAvatar
      src={SAMPLE_AVATAR_URL}
      size={size}
      aria-label="Sample User"
      status={cycle?.status ?? status}
      isMobile={cycle?.isMobile ?? (online && isMobile)}
      isVR={online && isVR}
      isTyping={isTyping}
      pulseStatusIcon={pulseStatusIcon}
      statusTooltip={statusTooltip}
      statusBackdropColor={statusBackdropColor}
    />
  );
};

AnimatedAvatarStory.displayName = 'AnimatedAvatarStory';

const AnimatedAvatarStatesStory = ({ size, isTyping }: { size: AvatarSize; isTyping: boolean }) => {
  const rows: { label: string; status: StatusType; isMobile?: boolean; isVR?: boolean }[] = [
    ...STATUSES.map((status) => ({ label: STATUS_NAMES[status], status })),
    { label: 'Mobile', status: StatusTypes.ONLINE, isMobile: true },
    { label: 'VR', status: StatusTypes.ONLINE, isVR: true },
  ];
  return (
    <Stack gap={16}>
      {rows.map(({ label, ...props }) => (
        <Stack key={label} direction="horizontal" gap={16} align="center">
          <Label>{label}</Label>
          <AnimatedAvatar src={SAMPLE_AVATAR_URL} size={size} aria-label="Sample User" isTyping={isTyping} {...props} />
        </Stack>
      ))}
    </Stack>
  );
};

AnimatedAvatarStatesStory.displayName = 'AnimatedAvatarStatesStory';

interface StatusStoryProps {
  status: StatusType;
  cycleStatuses: boolean;
  size: number;
  isMobile: boolean;
  isVR: boolean;
  color: string | undefined;
}

const StatusStory = ({ status, cycleStatuses, size, isMobile, isVR, color }: StatusStoryProps) => {
  const cycle = useCycle(cycleStatuses);
  const online = cycle == null && status === StatusTypes.ONLINE;
  return (
    <Status
      status={cycle?.status ?? status}
      size={size}
      isMobile={cycle?.isMobile ?? (online && isMobile)}
      isVR={online && isVR}
      color={color || undefined}
    />
  );
};

StatusStory.displayName = 'StatusStory';

const STATUS_SIZES = [8, 10, 12, 16, 24, 32];

const AllStatusesStory = () => {
  const rows: { label: string; props: Omit<StatusProps, 'size'> }[] = [
    ...STATUSES.map((status) => ({ label: STATUS_NAMES[status], props: { status } })),
    { label: 'Mobile', props: { status: StatusTypes.ONLINE, isMobile: true } },
    { label: 'VR', props: { status: StatusTypes.ONLINE, isVR: true } },
  ];
  return (
    <Stack gap={16}>
      {rows.map(({ label, props }) => (
        <Stack key={label} direction="horizontal" gap={16} align="center">
          <Label>{label}</Label>
          {STATUS_SIZES.map((size) => (
            <Status key={size} size={size} {...props} />
          ))}
        </Stack>
      ))}
    </Stack>
  );
};

AllStatusesStory.displayName = 'AllStatusesStory';

// Fixtures shared with scripts/compare-messages.mjs; "{{assets}}" is the playground's /messages folder.
interface AvatarFixtureData {
  component: 'Avatar' | 'AnimatedAvatar' | 'Status';
  props: Record<string, unknown>;
  steps?: { after: number; props: Record<string, unknown> }[];
  variants?: Record<string, unknown>[];
}

const fixtureFiles = import.meta.glob<{ data: AvatarFixtureData }>('../../../../../scripts/fixtures/avatar/*.json', {
  eager: true,
  import: 'default',
});

const ASSETS = `${window.location.origin}/messages`;

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles).map(([file, fixture]) => [
    `avatar/${file
      .split('/')
      .pop()!
      .replace(/\.json$/, '')}`,
    JSON.parse(JSON.stringify(fixture.data).replaceAll('{{assets}}', ASSETS)) as AvatarFixtureData,
  ]),
);

// Mirrors scripts/fixtures/avatar/reference.js: each step merges its props in `after` ms after the last.
const AvatarFixture = ({ data }: { data: AvatarFixtureData }) => {
  const [props, setProps] = useState(data.props);
  useEffect(() => {
    let canceled = false;
    let timer: ReturnType<typeof setTimeout>;
    const run = (index: number) => {
      const step = data.steps?.[index];
      if (step == null) return;
      timer = setTimeout(() => {
        if (canceled) return;
        setProps((previous) => ({ ...previous, ...step.props }));
        run(index + 1);
      }, step.after);
    };
    run(0);
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [data]);
  const render = (merged: Record<string, unknown>, key?: number) => {
    if (data.component === 'Status') return <Status key={key} {...(merged as unknown as StatusProps)} />;
    if (data.component === 'Avatar') return <Avatar key={key} {...(merged as unknown as AvatarProps)} />;
    return <AnimatedAvatar key={key} {...(merged as unknown as AnimatedAvatarProps)} />;
  };
  if (data.variants == null) return render(props);
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      {data.variants.map((variant, index) => render({ ...props, ...variant }, index))}
    </div>
  );
};

AvatarFixture.displayName = 'AvatarFixture';

const AvatarFixtureStory = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  return data == null ? null : <AvatarFixture key={fixture} data={data} />;
};

AvatarFixtureStory.displayName = 'AvatarFixtureStory';

// Mobile and VR only change the online status (and cycling covers mobile on its own).
const isOnlineStatus = (props: Record<string, unknown>) => !props.cycleStatuses && props.status === StatusTypes.ONLINE;

const sizeControl = {
  type: 'select' as const,
  label: 'Size',
  defaultValue: AvatarSizes.SIZE_80,
  options: STATUS_AVATAR_SIZES.map((size) => ({ label: size.replace('SIZE_', ''), value: size })),
};

const avatar: StoryGroup = {
  title: 'Avatar',
  stories: [
    {
      id: 'avatar',
      name: 'Avatar',
      component: AvatarStory,
      controls: {
        size: {
          type: 'select',
          label: 'Size',
          defaultValue: AvatarSizes.SIZE_48,
          options: Object.values(AvatarSizes).map((size) => ({
            label: size.startsWith('DEPRECATED_')
              ? `${size.replace('DEPRECATED_SIZE_', '')} (deprecated)`
              : size.slice(5),
            value: size,
          })),
        },
        status: {
          type: 'select',
          label: 'Status',
          defaultValue: null,
          options: [{ label: 'None', value: null }, ...statusOptions],
          isVisible: canShowStatus,
        },
        isVR: { type: 'boolean', label: 'VR', defaultValue: false, isVisible: isOnline },
        isMobile: {
          type: 'boolean',
          label: 'Mobile',
          defaultValue: false,
          isVisible: (props) => isOnline(props) && !props.isVR,
        },
      },
    },
    {
      id: 'animated-avatar',
      name: 'AnimatedAvatar',
      component: AnimatedAvatarStory,
      docs: 'Change the status (or turn on cycling) to see it morph; typing grows it into the typing indicator.',
      controls: {
        size: sizeControl,
        cycleStatuses: { type: 'boolean', label: 'Cycle statuses', defaultValue: false },
        status: {
          type: 'select',
          label: 'Status',
          defaultValue: StatusTypes.ONLINE,
          options: statusOptions,
          isVisible: (props) => !props.cycleStatuses,
        },
        isVR: { type: 'boolean', label: 'VR', defaultValue: false, isVisible: isOnlineStatus },
        isMobile: {
          type: 'boolean',
          label: 'Mobile',
          defaultValue: false,
          isVisible: (props) => isOnlineStatus(props) && !props.isVR && !props.isTyping,
        },
        isTyping: { type: 'boolean', label: 'Typing', defaultValue: false },
        // VR statuses never animate, so they can't pulse either.
        pulseStatusIcon: {
          type: 'boolean',
          label: 'Pulse on status change',
          defaultValue: false,
          isVisible: (props) => !(props.isVR && isOnlineStatus(props)),
        },
        statusTooltip: { type: 'boolean', label: 'Status tooltip', defaultValue: false },
        statusBackdropColor: {
          type: 'select',
          label: 'Status backdrop',
          defaultValue: null,
          options: [
            { label: 'None', value: null },
            { label: 'Black', value: StatusBackdropColors.BLACK },
            { label: 'White', value: StatusBackdropColors.WHITE },
          ],
        },
      },
    },
    {
      id: 'animated-avatar-states',
      name: 'AnimatedAvatar States',
      component: AnimatedAvatarStatesStory,
      controls: {
        size: { ...sizeControl, defaultValue: AvatarSizes.SIZE_40 },
        isTyping: { type: 'boolean', label: 'Typing', defaultValue: false },
      },
    },
    {
      id: 'status',
      name: 'Status',
      component: StatusStory,
      controls: {
        cycleStatuses: { type: 'boolean', label: 'Cycle statuses', defaultValue: false },
        status: {
          type: 'select',
          label: 'Status',
          defaultValue: StatusTypes.ONLINE,
          options: statusOptions,
          isVisible: (props) => !props.cycleStatuses,
        },
        size: { type: 'select', label: 'Size', defaultValue: 16, options: valueOptions(STATUS_SIZES) },
        isVR: { type: 'boolean', label: 'VR', defaultValue: false, isVisible: isOnlineStatus },
        isMobile: {
          type: 'boolean',
          label: 'Mobile',
          defaultValue: false,
          isVisible: (props) => isOnlineStatus(props) && !props.isVR,
        },
        color: { type: 'color', label: 'Color', defaultValue: undefined },
      },
    },
    {
      id: 'all-statuses',
      name: 'All Statuses',
      component: AllStatusesStory,
    },
    {
      id: 'avatar-fixtures',
      name: 'Fixtures',
      component: AvatarFixtureStory,
      docs: 'The props scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: {
          label: 'Fixture',
          type: 'select',
          defaultValue: Object.keys(fixtures)[0],
          options: Object.keys(fixtures).map((name) => ({ label: name, value: name })),
        },
      },
    },
  ],
};

export default avatar;
