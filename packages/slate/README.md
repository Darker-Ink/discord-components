# @discord-mana/slate

Discord's chat input: the rich text editor from the message bar, with live markdown, mentions, emoji and the buttons next to it. It also has `InlineEditor`, which edits text in place where it's shown.

```bash
npm i @discord-mana/slate
```

```tsx
import { ChannelTextArea } from '@discord-mana/slate';

<ChannelTextArea placeholder="Message #general" onSubmit={(text) => console.log(text)} />;
```

`onSubmit` gets the text in message format (`<@id>` for mentions, `<:name:id>` for custom emoji). Pass `resolvers` (the same ones `Message` uses) so mentions and emoji show as pills.

Slash commands come in as API objects. Typing `/` opens the command picker, and a sent command reaches `onSubmit` with its options:

```tsx
<ChannelTextArea
  applicationCommands={commands} // APIApplicationCommand[]
  applications={applications} // { id, name, icon, bot }[]
  resolvers={{ getApplicationCommandAutocomplete: ({ option, query }) => fetchChoices(option.name, query) }}
  onSubmit={(text, command) => {
    if (command != null) runCommand(command.command.rootCommand, command.options);
    else sendMessage(text);
  }}
/>
```

An attachment option (type 11) shows a tile above the input where a file can be dropped or picked. The files arrive in `command.attachments` as `{ id, optionName, file, filename }`, and the option's `value` in `command.options` is the `id` of its file, the way an interaction's option points into `resolved.attachments`:

```tsx
onSubmit={(text, command) => {
  // options: [{ name: 'image', type: 11, value: '0' }]
  // attachments: [{ id: '0', optionName: 'image', file: File, filename: 'cat.png' }]
  const files = Object.fromEntries(command?.attachments.map((attachment) => [attachment.id, attachment.file]) ?? []);
}}
```

Wrap your app in `AppRoot` from `@discord-mana/components`. Part of [discord-mana](https://github.com/Darker-Ink/discord-components).
