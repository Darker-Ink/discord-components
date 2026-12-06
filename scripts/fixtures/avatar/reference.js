// Renders the client's avatar module (97808: eu Avatar, Js AnimatedAvatar) or its status module (935154: nW
// Status) with the fixture's props:
//   component   "Avatar", "AnimatedAvatar" or "Status"
//   props       the first render's props
//   steps       [{ after, props }]: each step waits `after` ms after the previous one, then merges its props
//               in (status changes, typing), so animated avatars can be compared mid-animation and at rest
// Our story (avatar-fixtures in the components collection) renders the same data with ours.
async (ref, data) => {
  await ref.boot(['97808', '935154']);
  const React = ref.React;
  const avatar = ref.req('97808');
  const components = { Avatar: avatar.eu, AnimatedAvatar: avatar.Js, Status: ref.req('935154').nW };
  const Component = components[data.component];
  const Steps = () => {
    const [props, setProps] = React.useState(data.props);
    React.useEffect(() => {
      let canceled = false;
      let timer;
      const run = (index) => {
        const step = data.steps?.[index];
        if (step == null) return;
        timer = setTimeout(() => {
          if (canceled) return;
          setProps((previous) => ({ ...previous, ...step.props }));
          run(index + 1);
        }, step.after);
      };
      run(0);
      return () => {
        canceled = true;
        clearTimeout(timer);
      };
    }, []);
    return React.createElement(Component, props);
  };
  return React.createElement(Steps);
};
