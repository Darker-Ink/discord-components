import { useMemo, useState } from 'react';
import {
  Anchor,
  ClearPermissionsButton,
  countPermissions,
  filterPermissionSections,
  getDiscordPermissionSections,
  overwriteToValues,
  PermissionOverwriteToggle,
  PermissionRow,
  PermissionsEmptyState,
  PermissionsForm,
  PermissionsList,
  PermissionsSearch,
  permissionsToValues,
  PermissionWarning,
  Stack,
  Text,
  valuesToOverwrite,
  valuesToPermissions,
  type DiscordChannelType,
  type DiscordPermissionSectionsOptions,
  type Permission,
  type PermissionOverwriteValue,
  type PermissionsFormType,
  type PermissionValues,
} from '@discord-mana/components';
import type { StoryGroup } from '../../types';
import { noop, valueOptions } from './shared';

const CHANNEL_TYPES: DiscordChannelType[] = [
  'GUILD_TEXT',
  'GUILD_VOICE',
  'GUILD_CATEGORY',
  'GUILD_ANNOUNCEMENT',
  'GUILD_STAGE_VOICE',
  'GUILD_FORUM',
  'GUILD_MEDIA',
];

const CANNOT_GRANT = 'You cannot modify this permission because none of your roles have it.';
const WOULD_REMOVE = 'You cannot modify this permission because removing it would remove it from you.';

// A role that can read, chat and talk, as the API sends its bitfield.
const MEMBER_PERMISSIONS = valuesToPermissions({
  VIEW_CHANNEL: true,
  SEND_MESSAGES: true,
  READ_MESSAGE_HISTORY: true,
  ADD_REACTIONS: true,
  CONNECT: true,
  SPEAK: true,
}).toString();

interface DiscordRoleStoryProps {
  community: boolean;
  locked: boolean;
  showClear: boolean;
  cannotGrant: boolean;
}

const DiscordRoleStory = ({ community, locked, showClear, cannotGrant }: DiscordRoleStoryProps) => {
  const [query, setQuery] = useState('');
  const [permissions, setPermissions] = useState(() => BigInt(MEMBER_PERMISSIONS));
  const sections = useMemo(
    () => getDiscordPermissionSections({ community, onPriorityKeybindClick: noop }),
    [community],
  );
  const values = useMemo(() => permissionsToValues(permissions), [permissions]);
  const filtered = filterPermissionSections(sections, query);
  return (
    <div style={{ width: 660, maxWidth: '100%' }}>
      <PermissionsSearch query={query} onChange={setQuery} resultCount={countPermissions(filtered)} />
      <PermissionsList
        sections={filtered}
        values={values}
        locked={locked}
        permissionRender={(permission) =>
          cannotGrant
            ? permission.id === 'ADMINISTRATOR'
              ? CANNOT_GRANT
              : permission.id === 'MANAGE_ROLES' && WOULD_REMOVE
            : null
        }
        onChange={(id, value) => setPermissions((bits) => valuesToPermissions({ [id]: value }, undefined, bits))}
        onClear={showClear ? () => setPermissions(0n) : undefined}
        clearDisabled={permissions === 0n}
      />
    </div>
  );
};

DiscordRoleStory.displayName = 'DiscordRoleStory';

interface DiscordChannelStoryProps {
  channelType: DiscordChannelType;
  everyone: boolean;
  showRemove: boolean;
  automod: boolean;
}

const DiscordChannelStory = ({ channelType, everyone, showRemove, automod }: DiscordChannelStoryProps) => {
  const [query, setQuery] = useState('');
  const [overwrite, setOverwrite] = useState({ allow: 1024n, deny: 2048n });
  const values = useMemo(() => overwriteToValues(overwrite), [overwrite]);
  const sections = useMemo(
    () =>
      getDiscordPermissionSections({
        channelType,
        everyone,
        createPostsDisabled: values.SEND_MESSAGES === 'deny',
        sendMessagesDisabled: values.SEND_MESSAGES === 'deny',
        readMessageHistoryDisabled: values.READ_MESSAGE_HISTORY === 'deny',
        onPriorityKeybindClick: noop,
        onSetUpAutomod: automod ? noop : undefined,
      }),
    [channelType, everyone, automod, values],
  );
  const filtered = filterPermissionSections(sections, query);
  return (
    <div style={{ width: 660, maxWidth: '100%' }}>
      <PermissionsSearch type="overwrite" query={query} onChange={setQuery} resultCount={countPermissions(filtered)} />
      <PermissionsList
        type="overwrite"
        sections={filtered}
        values={values}
        onChange={(id, value) => setOverwrite((bits) => valuesToOverwrite({ [id]: value }, undefined, bits))}
        onRemove={showRemove && !everyone ? noop : undefined}
        overwriteName={everyone ? '@everyone' : 'Moderators'}
      />
    </div>
  );
};

DiscordChannelStory.displayName = 'DiscordChannelStory';

const CUSTOM_PERMISSIONS: Permission[] = [
  {
    id: 'edit-pages',
    title: 'Edit Pages',
    description: 'Lets members change the wiki pages they can see.',
    section: 'Wiki',
  },
  {
    id: 'publish-pages',
    title: 'Publish Pages',
    description: (
      <>
        Lets members publish drafts. <Anchor href="https://example.com/publishing">Read the publishing guide</Anchor>.
      </>
    ),
    section: 'Wiki',
  },
  {
    id: 'delete-pages',
    title: 'Delete Pages',
    description: 'Lets members delete pages and their history.',
    section: 'Wiki',
    disabled: 'Only the workspace owner can grant this.',
  },
  { id: 'run-builds', title: 'Run Builds', description: 'Lets members start a build from any branch.', section: 'CI' },
  {
    id: 'manage-secrets',
    title: 'Manage Secrets',
    description: 'Lets members read and change build secrets.',
    section: 'CI',
    disabled: true,
  },
];

interface CustomStoryProps {
  type: PermissionsFormType;
  query: string;
}

const CustomStory = ({ type, query }: CustomStoryProps) => {
  const [values, setValues] = useState<PermissionValues>({
    'edit-pages': type === 'role' ? true : 'allow',
    'run-builds': type === 'role' ? false : 'deny',
  });
  return (
    <div style={{ width: 660, maxWidth: '100%' }}>
      <PermissionsList
        type={type}
        permissions={CUSTOM_PERMISSIONS}
        values={values}
        query={query}
        onChange={(id, value) => setValues((previous) => ({ ...previous, [id]: value }))}
      />
    </div>
  );
};

CustomStory.displayName = 'CustomStory';

interface PermissionRowStoryProps {
  type: PermissionsFormType;
  title: string;
  description: string;
  disabled: boolean;
  reason: string;
}

const PermissionRowStory = ({ type, title, description, disabled, reason }: PermissionRowStoryProps) => {
  const [checked, setChecked] = useState(true);
  const [overwrite, setOverwrite] = useState<PermissionOverwriteValue>('passthrough');
  const disabledProp = reason !== '' ? reason : disabled;
  return (
    <div style={{ width: 660, maxWidth: '100%' }}>
      {type === 'overwrite' ? (
        <PermissionRow
          type="overwrite"
          title={title}
          description={description}
          disabled={disabledProp}
          value={overwrite}
          onChange={setOverwrite}
        />
      ) : (
        <PermissionRow
          title={title}
          description={description}
          disabled={disabledProp}
          value={checked}
          onChange={setChecked}
        />
      )}
    </div>
  );
};

PermissionRowStory.displayName = 'PermissionRowStory';

const PermissionsFormStory = ({
  type,
  title,
  locked,
}: {
  type: PermissionsFormType;
  title: string;
  locked: boolean;
}) => {
  const [values, setValues] = useState<PermissionValues>({});
  return (
    <div style={{ width: 660, maxWidth: '100%' }}>
      <PermissionsForm
        type={type}
        title={title}
        permissions={CUSTOM_PERMISSIONS.slice(0, 3)}
        values={values}
        locked={locked}
        onChange={(id, value) => setValues((previous) => ({ ...previous, [id]: value }))}
      />
    </div>
  );
};

PermissionsFormStory.displayName = 'PermissionsFormStory';

const PartsStory = ({ disabled }: { disabled: boolean }) => {
  const [value, setValue] = useState<PermissionOverwriteValue>('allow');
  return (
    <Stack gap={24}>
      <Stack gap={8}>
        <Text variant="body-sm/medium" color="text-muted">
          Override toggle
        </Text>
        <PermissionOverwriteToggle
          value={value}
          onChange={setValue}
          disabled={disabled}
          permissionName="Send Messages"
        />
      </Stack>
      <div style={{ position: 'relative', width: 400, height: 24 }}>
        <ClearPermissionsButton
          onClick={noop}
          disabled={disabled}
          tooltip={
            disabled ? 'You cannot clear permissions because it would remove one or more permissions from you.' : null
          }
        />
      </div>
      <div style={{ width: 400 }}>
        <PermissionWarning>We recommend you keep this permission enabled.</PermissionWarning>
      </div>
      <PermissionsEmptyState />
    </Stack>
  );
};

PartsStory.displayName = 'PartsStory';

// Fixtures shared with scripts/compare-messages.mjs (scripts/fixtures/permissions/reference.js renders the client's).
interface PermissionsFixtureData {
  type: PermissionsFormType;
  options?: Omit<DiscordPermissionSectionsOptions, 'onPriorityKeybindClick' | 'onSetUpAutomod'> & { automod?: boolean };
  permissions?: string;
  allow?: string;
  deny?: string;
  disabled?: Record<string, string | boolean>;
  locked?: boolean;
  query?: string;
  clear?: boolean;
  clearDisabled?: boolean;
  clearTooltip?: string;
  removeName?: string;
  width?: number;
}

const fixtureFiles = import.meta.glob<{ data: PermissionsFixtureData }>(
  '../../../../../scripts/fixtures/permissions/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles).map(([file, fixture]) => [
    `permissions/${file
      .split('/')
      .pop()!
      .replace(/\.json$/, '')}`,
    fixture.data,
  ]),
);

const PermissionsFixture = ({ data }: { data: PermissionsFixtureData }) => {
  const { automod, ...options } = data.options ?? {};
  const sections = getDiscordPermissionSections({
    ...options,
    onPriorityKeybindClick: noop,
    onSetUpAutomod: automod ? noop : undefined,
  });
  const query = data.query ?? '';
  const filtered = filterPermissionSections(sections, query);
  const values =
    data.type === 'overwrite'
      ? overwriteToValues({ allow: data.allow ?? '0', deny: data.deny ?? '0' })
      : permissionsToValues(data.permissions ?? '0');
  return (
    <div style={{ width: data.width ?? 660 }}>
      <PermissionsSearch type={data.type} query={query} onChange={noop} resultCount={countPermissions(filtered)} />
      <PermissionsList
        type={data.type}
        sections={filtered}
        values={values}
        locked={data.locked}
        permissionRender={(permission) => data.disabled?.[permission.id] ?? false}
        onChange={noop}
        onClear={data.clear ? noop : undefined}
        clearDisabled={data.clearDisabled}
        clearTooltip={data.clearTooltip}
        onRemove={data.removeName != null ? noop : undefined}
        overwriteName={data.removeName}
      />
    </div>
  );
};

PermissionsFixture.displayName = 'PermissionsFixture';

const PermissionsFixtureStory = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  return data == null ? null : <PermissionsFixture key={fixture} data={data} />;
};

PermissionsFixtureStory.displayName = 'PermissionsFixtureStory';

const typeControl = {
  label: 'Type',
  type: 'select' as const,
  defaultValue: 'role',
  options: [
    { label: 'Role (switches)', value: 'role' },
    { label: 'Channel override (deny / passthrough / allow)', value: 'overwrite' },
  ],
};

const permissions: StoryGroup = {
  title: 'Permissions',
  stories: [
    {
      id: 'permissions-discord-role',
      name: 'Discord Role Permissions',
      component: DiscordRoleStory,
      docs: 'getDiscordPermissionSections() with a role bitfield turned into values by permissionsToValues().',
      controls: {
        community: { label: 'Community server', type: 'boolean', defaultValue: true },
        locked: { label: 'Locked', type: 'boolean', defaultValue: false },
        showClear: { label: 'Clear permissions button', type: 'boolean', defaultValue: true },
        cannotGrant: {
          label: 'Permissions you can’t grant',
          hint: 'Disables Administrator and Manage Roles with the client’s reasons.',
          type: 'boolean',
          defaultValue: true,
        },
      },
    },
    {
      id: 'permissions-discord-channel',
      name: 'Discord Channel Overrides',
      component: DiscordChannelStory,
      docs: 'getDiscordPermissionSections({ channelType }) with an overwrite turned into values by overwriteToValues().',
      controls: {
        channelType: {
          label: 'Channel type',
          type: 'select',
          defaultValue: 'GUILD_TEXT',
          options: valueOptions(CHANNEL_TYPES),
        },
        everyone: { label: '@everyone', type: 'boolean', defaultValue: false },
        showRemove: { label: 'Remove button', type: 'boolean', defaultValue: true },
        automod: { label: 'AutoMod links', type: 'boolean', defaultValue: true },
      },
    },
    {
      id: 'permissions-custom',
      name: 'Custom Permissions',
      component: CustomStory,
      controls: {
        type: typeControl,
        query: { label: 'Search', type: 'text', defaultValue: '' },
      },
    },
    {
      id: 'permissions-form',
      name: 'Permissions Form',
      component: PermissionsFormStory,
      controls: {
        type: typeControl,
        title: { label: 'Heading', type: 'text', defaultValue: 'Wiki' },
        locked: { label: 'Locked', type: 'boolean', defaultValue: false },
      },
    },
    {
      id: 'permission-row',
      name: 'Permission Row',
      component: PermissionRowStory,
      controls: {
        type: typeControl,
        title: { label: 'Title', type: 'text', defaultValue: 'Send Messages' },
        description: {
          label: 'Description',
          type: 'text',
          defaultValue: 'Allows members to send messages in this channel.',
        },
        disabled: { label: 'Disabled', type: 'boolean', defaultValue: false },
        reason: { label: 'Disabled reason (empty for none)', type: 'text', defaultValue: '' },
      },
    },
    {
      id: 'permissions-parts',
      name: 'Parts',
      component: PartsStory,
      controls: { disabled: { label: 'Disabled', type: 'boolean', defaultValue: false } },
    },
    {
      id: 'permissions-fixtures',
      name: 'Fixtures',
      component: PermissionsFixtureStory,
      docs: 'The data scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: {
          label: 'Fixture',
          type: 'select',
          defaultValue: Object.keys(fixtures)[0],
          options: Object.keys(fixtures).map((name) => ({ label: name, value: name })),
        },
      },
    },
  ],
};

export default permissions;
