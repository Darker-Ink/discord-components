import { getIconSize, resolveIconColor, type IconProps } from '../icon';

/** The arrow on arrow keys in a key combo, pointing up; rotate it with `className`. */
export const KeybindArrowIcon = ({
  size = 'custom',
  width = 10,
  height = 10,
  color = '#FFFFFF',
  className,
  ...props
}: IconProps<'color'>) => {
  const dimensions = getIconSize(size);
  return (
    <svg
      {...props}
      width={dimensions?.width ?? width}
      height={dimensions?.height ?? height}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <g fill={resolveIconColor(color)}>
        <polygon
          transform="translate(5.025000, 5.000000) scale(1, -1) translate(-5.025000, -5.000000) "
          points="4.16666667 10 4.16666672 3.33333333 1.25 6.25 0.05 5 5.00000005 0 9.99999967 5 8.75 6.25 5.83333338 3.33333333 5.83333333 10"
        />
      </g>
    </svg>
  );
};

KeybindArrowIcon.displayName = 'KeybindArrowIcon';
