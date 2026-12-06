import { Avatar, AvatarSizes, StatusTypes, type AvatarSize, type StatusType } from '@discord-mana/components';
import type { StoryGroup } from '../../types';

// Discord's story shows the signed-in user's avatar; without an account this is the first default avatar.
export const SAMPLE_AVATAR_URL = '/void/default-avatar-0.png';

// The deprecated sizes and SIZE_152 have no status masks, so they can't show a status.
const NO_STATUS_SIZES: AvatarSize[] = [
  AvatarSizes.SIZE_152,
  AvatarSizes.DEPRECATED_SIZE_30,
  AvatarSizes.DEPRECATED_SIZE_60,
  AvatarSizes.DEPRECATED_SIZE_100,
];

const STATUS_LABELS: Partial<Record<StatusType, string>> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  streaming: 'Streaming',
  offline: 'Offline',
  invisible: 'Invisible',
};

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
          options: [
            { label: 'None', value: null },
            ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ label, value })),
          ],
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
  ],
};

export default avatar;
