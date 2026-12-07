---
'@discord-mana/tokens': patch
'@discord-mana/components': patch
---

Put Discord's full theme classes on the root. `themeClassName` (and so `AppRoot` and `getThemeClassName`) now returns `theme-dark theme-darker images-dark` for Dark, `theme-dark theme-midnight images-dark` for Onyx, `theme-dark images-dark` for Ash and `theme-light images-light` for Light, as the client does, so styles keyed off `.theme-dark` (message hover and selected backgrounds, for one) apply in Dark and Onyx. `ThemeProvider` also passes a gradient's theme to the theme context, like the client.
