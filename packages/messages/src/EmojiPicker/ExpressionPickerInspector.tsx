import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Text } from '@discord-mana/components';
import styles from './ExpressionPickerInspector.module.css';

export interface ExpressionPickerInspectorProps {
  className?: string;
  graphicPrimary?: ReactNode;
  graphicSecondary?: ReactNode;
  titlePrimary?: ReactNode;
  titleSecondary?: ReactNode;
}

/** The bar under the expression pickers' lists that names the hovered (or focused) expression. */
export const ExpressionPickerInspector = ({
  className,
  graphicPrimary,
  graphicSecondary,
  titlePrimary,
  titleSecondary,
}: ExpressionPickerInspectorProps) => (
  <div className={clsx(styles.inspector, className)}>
    <div className={styles.graphicPrimary} aria-hidden>
      {graphicPrimary}
    </div>
    <div className={styles.textWrapper}>
      <Text className={styles.titlePrimary} variant="body-md/semibold">
        {titlePrimary}
      </Text>
      {titleSecondary != null && (
        <Text className={styles.titleSecondary} variant="body-xs/normal">
          {titleSecondary}
        </Text>
      )}
    </div>
    {graphicSecondary != null && (
      <div className={styles.graphicSecondary} aria-hidden>
        {graphicSecondary}
      </div>
    )}
  </div>
);

ExpressionPickerInspector.displayName = 'ExpressionPickerInspector';
