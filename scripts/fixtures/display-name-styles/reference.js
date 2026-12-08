// Renders the client's display name with effects (16371 A, UserNameWithEffects) inside Text (834730), with the
// fixture's data:
//   name                 the display name
//   display_name_styles  { font_id, effect_id, colors } as the API sends them (501803 mT makes the record)
//   variant              the Text variant around the name (default heading-xl/semibold, the profile's)
//   width                the box's width (default 280)
//   props                extra props for UserNameWithEffects (effectDisplayType defaults to STATIC)
// Our story (display-name-styles-fixture) renders the same data with ours.
async (ref, data) => {
  await ref.boot(['16371', '834730', '501803']);
  const h = ref.React.createElement;
  const UserNameWithEffects = ref.req('16371').A;
  const Text = ref.req('834730').E;
  const displayNameStyles = ref.req('501803').mT(data.display_name_styles);
  return h(
    'div',
    { style: { width: data.width ?? 280 } },
    h(
      Text,
      { variant: data.variant ?? 'heading-xl/semibold', color: 'text-strong' },
      h(UserNameWithEffects, {
        userName: data.name,
        displayNameStyles,
        effectDisplayType: 1,
        ...data.props,
      }),
    ),
  );
};
