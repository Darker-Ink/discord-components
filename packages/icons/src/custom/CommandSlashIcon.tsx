import { getIconSize, resolveIconColor, type IconProps } from '../icon';

/** The slash in front of an executed command's name. */
export const CommandSlashIcon = ({
  size = 'custom',
  width = 6,
  height = 10,
  color = 'currentColor',
  ...props
}: IconProps<'color'>) => {
  const dimensions = getIconSize(size);
  return (
    <svg
      {...props}
      width={dimensions?.width ?? width}
      height={dimensions?.height ?? height}
      viewBox="0 0 6 10"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M4.61241 0L6 0.845294L1.38759 10L0 9.15471L4.61241 0Z" fill={resolveIconColor(color)} />
    </svg>
  );
};

CommandSlashIcon.displayName = 'CommandSlashIcon';
