import type { ReactNode } from 'react';
import { Text } from '@discord-mana/components';
import { RoleSubscriptionBadgeIllustration, ShopPurchaseThankYouIllustration } from '@discord-mana/icons';
import thankYouStyles from './ThankYouCard.module.css';
import welcomeStyles from './WelcomeCard.module.css';
import badgeStyles from './WelcomeCardBadge.module.css';

// The cards under role subscription purchases and server shop purchases, with illustrations drawn around the
// user's avatar.

const WelcomeCardBadge = ({ avatar, className }: { avatar: string; className?: string }) => (
  <div className={className}>
    <RoleSubscriptionBadgeIllustration
      avatar={avatar}
      className={badgeStyles.svg}
      avatarClassName={badgeStyles.userAvatar}
    />
  </div>
);

WelcomeCardBadge.displayName = 'WelcomeCardBadge';

/** The name under "Welcome," or "Thank you,", clamped to three lines. */
export const cardNameHook = (children: ReactNode, key: string) => (
  <Text key={key} tag="span" color="status-positive-text" variant="heading-xxl/semibold" lineClamp={3}>
    {children}
  </Text>
);

export interface PurchaseCardProps {
  /** The buyer's avatar (56px). */
  avatar: string;
  /** "A special access badge containing …" */
  label: string;
  /** "Welcome,\n<name>" or "Thank you,\n<name>". */
  children: ReactNode;
}

/** The welcome badge under a new role subscription. */
export const WelcomeCard = ({ avatar, label, children }: PurchaseCardProps) => (
  <div className={welcomeStyles.welcomeCard} role="img" aria-label={label}>
    <WelcomeCardBadge avatar={avatar} className={welcomeStyles.welcomeCardBadge} />
    <div className={welcomeStyles.welcomeCardText}>
      <Text tag="p" className={welcomeStyles.welcomeCardText} color="status-positive-text" variant="heading-xl/medium">
        {children}
      </Text>
    </div>
  </div>
);

WelcomeCard.displayName = 'WelcomeCard';

/** The thank-you card under a server shop purchase. */
export const ThankYouCard = ({ avatar, label, children }: PurchaseCardProps) => (
  <div className={thankYouStyles.thankYouCard} role="img" aria-label={label}>
    <ShopPurchaseThankYouIllustration avatar={avatar} avatarClassName={thankYouStyles.userAvatar} />
    <Text className={thankYouStyles.thankYouText} tag="p" color="status-positive-text" variant="heading-xl/medium">
      {children}
    </Text>
  </div>
);

ThankYouCard.displayName = 'ThankYouCard';
