import type { CSSProperties } from 'react';
import clsx from 'clsx';
import { Mask } from '../Mask';
import { getStatusMask, getStatusSize, StatusTypes, useStatusColor, type StatusType } from './statusUtils';
import styles from './Status.module.css';

export interface StatusProps {
  status: StatusType;
  /** Shows the phone shape when the user is online on mobile. */
  isMobile?: boolean;
  /** Shows the wide VR shape when the user is online in VR. */
  isVR?: boolean;
  /** The dot's height in pixels; mobile and VR shapes are 1.5 times as tall or wide. */
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Replaces the status's own color. */
  color?: string | null;
}

/** A user's status on its own: the shape and color an avatar shows in its corner. */
export const Status = ({ status, isMobile = false, isVR = false, size = 8, className, style, color }: StatusProps) => {
  const options = {
    isMobile: status === StatusTypes.ONLINE && isMobile,
    isTyping: false,
    isVR: status === StatusTypes.ONLINE && isVR,
  };
  const fill = useStatusColor(status, color);
  return (
    <Mask
      mask={getStatusMask(status, options)}
      className={clsx(styles.mask, className)}
      style={style}
      {...getStatusSize(size, status, options)}
    >
      <div style={{ backgroundColor: fill }} className={styles.status} />
    </Mask>
  );
};

Status.displayName = 'Status';
