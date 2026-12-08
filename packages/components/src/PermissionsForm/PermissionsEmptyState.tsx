import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Text } from '../Text';
import imageStyles from './EmptyStateImage.module.css';
import styles from './PermissionsEmptyState.module.css';

export interface PermissionsEmptyStateProps {
  text?: ReactNode;
}

/** The picture and "No permissions found" the client shows when a permission search matches nothing. */
export const PermissionsEmptyState = ({ text = 'No permissions found' }: PermissionsEmptyStateProps) => (
  <div className={styles.container}>
    <div className={clsx(imageStyles.image, styles.image)} />
    <Text variant="body-sm/normal">{text}</Text>
  </div>
);

PermissionsEmptyState.displayName = 'PermissionsEmptyState';
