import type { SVGProps } from 'react';

/** The legacy external link icon the client draws on video embeds' play pill. */
export const ExternalLinkIcon = ({
  width = 16,
  height = 16,
  color = 'currentColor',
  foreground,
  ...props
}: Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> & { width?: number; height?: number; foreground?: string }) => (
  <svg
    {...props}
    aria-hidden={props['aria-hidden'] ?? props['aria-label'] == null}
    role={props.role ?? 'img'}
    width={width}
    height={height}
    viewBox="0 0 24 24"
  >
    <path
      className={foreground}
      fill={color}
      transform="translate(3.000000, 4.000000)"
      d="M16 0H2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4v-2H2V4h14v10h-4v2h4c1.1 0 2-.9 2-2V2a2 2 0 0 0-2-2zM9 6l-4 4h3v6h2v-6h3L9 6z"
    />
  </svg>
);

ExternalLinkIcon.displayName = 'ExternalLinkIcon';
