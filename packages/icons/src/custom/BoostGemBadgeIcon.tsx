import { getIconSize, type IconProps } from '../icon';

/** The boost gem on boosted servers' badges, with its drop shadow. */
export const BoostGemBadgeIcon = ({ size = 'custom', width = 10, height = 10, ...props }: IconProps) => {
  const dimensions = getIconSize(size);
  return (
    <svg
      {...props}
      aria-hidden
      role="img"
      width={dimensions?.width ?? width}
      height={dimensions?.height ?? height}
      viewBox="0 0 17 22"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g filter="url(#filter0_d_1296_1706)">
        <path
          opacity="0.55"
          d="M8.49999 3.7998L4.85999 7.4398V12.5598L8.49999 16.1998L12.14 12.5598V7.4398L8.49999 3.7998ZM10.32 11.7998L8.49999 13.6265L6.67999 11.8065V8.19314L8.49999 6.37314L10.32 8.19314V11.7998Z"
          fill="white"
        />
        <path
          opacity="0.8"
          d="M6.67999 8.19354V11.8069L8.49999 13.6269L10.32 11.8069V8.19354L8.49999 6.37354L6.67999 8.19354Z"
          fill="white"
        />
        <path d="M8.5 3.7998V6.37314L10.32 8.19314L12.14 7.4398L8.5 3.7998Z" fill="white" />
      </g>
      <defs>
        <filter
          id="filter0_d_1296_1706"
          x="-3.5"
          y="-1"
          width="24"
          height="24"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="1" />
          <feGaussianBlur stdDeviation="2" />
          <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.14 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_1296_1706" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_1296_1706" result="shape" />
        </filter>
      </defs>
    </svg>
  );
};

BoostGemBadgeIcon.displayName = 'BoostGemBadgeIcon';
