---
'@discord-mana/messages': minor
---

Draw profile frames around the user popout and the profile modal's profile column (`ProfileFrame`, with the frame's layers from `getProfileFrame` or the `profileFrame` prop), and show profile widgets: a Board tab in the profile modal with games widgets (favorite game, games in rotation, want to play, games I like) and app widgets, and widget previews in the popout. Games and apps come from the `widgetGames` and `widgetApplications` props or the `getWidgetGame`, `getWidgetApplication`, `getApplicationWidgetConfig` and `getApplicationIdentity` resolvers.
