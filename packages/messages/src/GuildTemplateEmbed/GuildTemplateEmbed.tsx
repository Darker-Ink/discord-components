import { useState } from 'react';
import { Button } from '@discord-mana/components';
import { ServerTemplateIcon } from '@discord-mana/icons';
import { useMessageActions } from '../MessageComponents/MessageActions';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { useLinkEmbedI18n } from '../CodedLinks/linkEmbedI18n';
import type { APIGuildTemplate } from '../CodedLinks/types';
import { InviteButton } from '../InviteEmbed/InviteButton';
import inviteStyles from '../InviteEmbed/InviteEmbed.module.css';
import styles from './GuildTemplateEmbed.module.css';

export interface GuildTemplateEmbedProps {
  /** The template code from the link. */
  code: string;
  /**
   * The template; overrides `getGuildTemplate`. `undefined` defers to the resolver (and shows the placeholder while
   * it loads), `null` is an invalid template.
   */
  template?: APIGuildTemplate | null;
  /** View Template; defaults to `MessageActions.onUseGuildTemplate`. Without it there's no button. */
  onUseGuildTemplate?: (template: APIGuildTemplate) => unknown;
  /** Shows the disabled "Available in App" button instead (the client's in-game overlay). */
  availableInAppOnly?: boolean;
}

/** The card under a message for a server template link: loading, invalid, or the template with View Template. */
export const GuildTemplateEmbed = ({
  code,
  template: templateProp,
  onUseGuildTemplate: onUseGuildTemplateProp,
  availableInAppOnly = false,
}: GuildTemplateEmbedProps) => {
  const i18n = useLinkEmbedI18n();
  const resolvers = useMessageResolvers();
  const actions = useMessageActions();
  const onUseGuildTemplate = onUseGuildTemplateProp ?? actions.onUseGuildTemplate;
  const [accepting, setAccepting] = useState(false);
  const template = templateProp !== undefined ? templateProp : resolvers.getGuildTemplate?.(code);
  if (template === undefined)
    return (
      <InviteButton>
        <InviteButton.Header text={i18n.LOADING_SERVER_TEMPLATE} />
        <InviteButton.Body resolving />
      </InviteButton>
    );
  if (template === null)
    return (
      <InviteButton>
        <InviteButton.Header text={i18n.INVALID_SERVER_TEMPLATE} />
        <InviteButton.Body>
          <InviteButton.Icon expired />
          <InviteButton.Info expired title={i18n.INVALID_SERVER_TEMPLATE_BODY} />
        </InviteButton.Body>
      </InviteButton>
    );
  const onClick =
    onUseGuildTemplate != null
      ? async () => {
          setAccepting(true);
          try {
            await onUseGuildTemplate(template);
          } finally {
            setAccepting(false);
          }
        }
      : null;
  const button = availableInAppOnly ? (
    <Button disabled variant="secondary" text={i18n.AVAILABLE_IN_APP} />
  ) : onClick != null ? (
    <Button onClick={() => void onClick()} loading={accepting} variant="active" text={i18n.VIEW_TEMPLATE} />
  ) : null;
  return (
    <InviteButton>
      <InviteButton.Header text={i18n.SERVER_TEMPLATE} />
      <InviteButton.Body>
        <div className={inviteStyles.headerLine}>
          <ServerTemplateIcon className={styles.icon} />
          <InviteButton.Info title={template.name}>{i18n.TEMPLATE_USAGE(template.usage_count ?? 0)}</InviteButton.Info>
        </div>
        {button}
      </InviteButton.Body>
    </InviteButton>
  );
};

GuildTemplateEmbed.displayName = 'GuildTemplateEmbed';
