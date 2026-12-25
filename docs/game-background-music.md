# Game background music — design note (not in the theme)

Requested in the Discord support thread (raiz): a track per game that plays while the game is
selected, like console menus.

## Why it is not part of the theme

- A Millennium **theme** is CSS plus scripts running inside Steam's pages
  (`https://steamloopback.host`). Those pages cannot read the user's disk: `file://` URLs are
  blocked, and there is no file picker that keeps access between sessions.
- Theme options (`skin.json` Conditions) are fixed choices — there is no text field where a user
  could enter a path or a URL per game.
- Shipping or downloading soundtracks is out of the question (copyright).

Anything a theme could do here would be a workaround that breaks on the next Steam update.

## How it can be done properly: a small Millennium plugin

A Millennium **plugin** has a backend (Python / Lua) with disk access and can expose calls to the
frontend. Proposed shape:

1. **Backend**
   - A folder per user, e.g. `<Steam>/millennium/music/<appid>.(ogg|mp3|m4a)`, or a JSON map
     `appid → path` edited from a small settings page.
   - A call `get_track(appid)` that returns a short-lived `data:`/blob payload or streams the file
     through Millennium's IPC; files are never uploaded anywhere.
2. **Frontend (runs next to the theme)**
   - Listens to the theme's selection: the theme can emit a DOM event on Home,
     `ps5:selected` with `{ appid }` (one line in `js/ps5.js`), so the plugin needs no Steam hooks.
   - One `<audio>` element; on a new selection waits ~600 ms (fast scrolling plays nothing), asks
     the backend for the track, fades the previous one out and the new one in (Web Audio gain
     ramps, ~400 ms).
   - Stops on game launch (`SteamClient.Apps.RegisterForGameActionStart`), when the window is
     hidden or loses focus, when the user leaves Home / the game hub, and while a store trailer
     plays (a `play` event on any `<video>`).
   - Options: on/off (default off), volume, fade length.
3. **Theme side** — only the `ps5:selected` event; no audio code in the theme.

If someone builds the plugin, the event can be added to the theme in a patch release.
