# PlayStation 5 — Millennium Theme for Steam

A PlayStation 5 style shell for Steam Desktop and Big Picture, built for
[Millennium](https://steambrew.app/). Not just recoloured Steam: a PS5 **Home Screen** with your
real games, a **Game Library**, a **Control Center**, PS5 **game hubs**, a PSN-style profile,
glass panels and smooth motion — while every Steam function keeps working underneath.

![PS5 Home Screen in a real Steam client](assets/real/home.jpg)

*The gallery shows earlier releases. Version 1.12.0 extends the desktop layout to Big Picture game pages.*

> Unofficial fan project. Not affiliated with or endorsed by Sony Interactive Entertainment or
> Valve. "PlayStation" and "PS5" are trademarks of Sony Interactive Entertainment. No Sony logos
> or assets are included. Game art in the real captures belongs to its publishers; harness renders use placeholder art.

**[⬇ Download the latest ZIP from GitHub Releases](https://github.com/Blackhagwag/PlayStation-5-Theme/releases/latest)**

## Screenshots

Real captures from a Steam client running the theme:

| PlayStation Store | Store product page |
|---|---|
| ![Store](assets/real/store.jpg) | ![Store product page](assets/real/store-game.jpg) |
| **Library game page** | **Control Center (profile)** |
| ![Library game page](assets/real/game-page.jpg) | ![Control Center](assets/real/control-center.jpg) |
| **Wishlist grid** | |
| ![Wishlist](assets/real/wishlist.jpg) | |

*Friends' names and avatars are blurred in the real captures.*

Rendered by the test harness (placeholder game art):

![Home Screen](assets/preview-home.jpg)

| Game Library | Control Center |
|---|---|
| ![Game Library](assets/preview-library.jpg) | ![Control Center](assets/preview-control-center.jpg) |
| **PlayStation Store** | **PS Store product page** |
| ![Store](assets/preview-store.jpg) | ![Store product page](assets/preview-store-hero.jpg) |
| **About this game + reviews + gallery** | **Wishlist grid** |
| ![About](assets/preview-store-about.jpg) | ![Wishlist](assets/preview-wishlist.jpg) |
| **Game actions menu ("…")** | **Store arrows** |
| ![Game menu](assets/preview-game-menu.jpg) | ![Arrows](assets/preview-store-arrows.jpg) |
| **Long titles (second game)** | **Purchase options** |
| ![Store hero 2](assets/preview-store-hero-2.jpg) | ![Buy](assets/preview-store-buy.jpg) |
| **Friends list (Game Base)** | **Chat** |
| ![Friends list](assets/preview-friends-list.jpg) | ![Chat](assets/preview-chat.jpg) |
| **Profile tab: Friends** | **Steam Settings** |
| ![Community friends](assets/preview-community-friends.jpg) | ![Settings](assets/preview-settings.jpg) |
| **Cart** | **Checkout (CSS only)** |
| ![Cart](assets/preview-cart.jpg) | ![Checkout](assets/preview-checkout.jpg) |
| **Sign in: "Who's playing?"** | **Signing in** |
| ![Account chooser](assets/preview-login-chooser.jpg) | ![Signing in](assets/preview-login.jpg) |
| **What's New + bottom bar** | **Profile panel over the Store** |
| ![What's New](assets/preview-whatsnew.jpg) | ![Profile panel](assets/preview-profile-store.jpg) |
| **Game hub** | **Steam menus** |
| ![Game hub](assets/preview-game.jpg) | ![Menus](assets/preview-menu.jpg) |

## Big Picture

Select PlayStation 5 in Millennium, then open Steam Big Picture from Steam's
View menu or from the theme's Control Center (Ctrl+Shift+Space → Settings).
In Millennium's theme settings, **Big Picture** has three options.

- **PlayStation 5** shows recent games as portrait covers, including the first
  featured game. Select a game to see its logo, description, last play date,
  time played, disk use, friends, achievements and latest event where available.
  Confirm to open Steam's game hub. Play, installation and updates remain on the
  native game page. With a mouse, click another cover to select it, click the
  selection to open it, or right-click for options.
  On a game page, move down from the main action to achievements, news and DLC
  when available, then continue down to the original Steam tabs. Use left and
  right within a row. Select the trophy panel to open Your Stuff. News and DLC
  open Steam pages. The additional Store request for the DLC catalogue is
  skipped in low bandwidth mode. Steam provides the game data and artwork.
- **Compact** uses the original shelf layout with the new colours and focus styles.
- **Steam default** turns off Big Picture styling independently of Desktop.

Reopen Big Picture after changing the option. Allow theme CSS and JavaScript in
Millennium for the full layout. With scripts disabled the native shelf stays in place.
Steam controls actions, button hints, tabs, shortcuts and the virtual keyboard.
Missing portrait artwork falls back to available artwork. Your controller layout determines the
prompts. No controller remapping or extra plugin is needed.

The theme targets the separate Steam Big Picture window. Some visual rules depend
on the client's current class names. When artwork or app information is missing,
the game name or original Steam UI remains available.

## Features

- **PS5 Home Screen** shows full 2:3 Steam covers, artwork-based lighting, a full-window
  hero and the latest news. Click a cover or use ← → to select a game. Press Enter for
  the current action. Steam handles launching, installing, stopping and updating.
  Click the short description to read the full text.
- **Collection folders** — your Steam collections as PS5 folders on Home (2×2 covers, game
  count, Open folder, quick launch) and a PS5 **Collections page** with filters; ↓ / ↑
  navigation between the rail, the actions and the cards; controller support (D-pad / stick,
  A / B); optional UI sounds and ambient particles.
- **Game Library** (`Ctrl+Shift+L`) — *Installed*, *Your Collection*, *Recently Played*;
  search, sort, Non-Steam / Hidden filters, covers, hover Play. Rendered in pages with lazy
  images, so thousands of games stay smooth.
- **Control Center** (`Ctrl+Shift+Space`) — Profile with status switcher, Game Base (online
  friends), Notifications, Voice Chat, Music, live Downloads, Settings, Power. Everything uses
  real Steam functions (`steam://` URLs and `SteamClient`), nothing is faked.
- **Game hub** opens from a double-click, the grid, the sidebar or Steam navigation.
  Scroll down to see available media, trading cards, news, DLC and community posts.
  The media section uses your Steam library. If the client cannot supply a section,
  use **… → Steam game page** for Steam's full set of controls and native content.
  **Back to game hub** restores the PS5 view.
- **PlayStation Store** — Steam's own store palette remapped to PS5 (classic and React pages),
  glass navigation bar, big banners, game cards with hover glow, pill tabs, compact arrows,
  correct discounts. **Product pages** open on a full-width PS Store hero: key art, logo,
  sale / reviews / date / developer chips, price, Add to Cart (Steam's own button), wishlist
  heart, editions and media shortcuts, screenshot viewer — Steam's gallery, editions,
  description and reviews below.
- **Game actions menu** — "…" on the Home Screen: Play, Game hub, Store page, Achievements,
  Screenshots, Community hub, Controller layout, Desktop shortcut, Properties, Uninstall — all
  real Steam actions.
- **Cart and checkout** — cart lines as cards, the total with a white "Continue to payment",
  checkout steps, fields and buttons in the PS5 look with a PS5 payment card; checkout is
  styled with CSS only (no script on payment pages, nothing typed is read).
- **Wishlist** — a PS5 grid on your real wishlist (Steam's Web API): covers, prices,
  discounts, reviews, date added, Add to Cart and remove through Steam, search, sorting,
  "On sale" filter; one click back to Steam's own list.
- **Address panel** — compact capsule at the top left: back, forward, reload, where you are.
- **Friends list as PS5 Game Base** — profile card, pill tabs, friends in game as cards with the
  game's art, round avatars with status dots, requests and group chats as cards, offline friends
  as faces (option); the **chat** keeps Steam's layout in PS5 colours.
- **Community** — hubs, Workshop, Discussions, Guides, Market and every profile tab (Activity,
  Friends, Groups, Badges, Inventory, Screenshots, Workshop items, Reviews) in the PS5 style;
  the profile page itself stays exactly as Steam (and its owner) draws it.
- **One profile button** — the PS5 avatar replaces Steam's account button; account details,
  wallet, store preferences, language, status and change account are in its panel. The panel
  works the same on every page, including on top of the Store (the native web view is hidden
  while it is open, exactly as Millennium does for its own panels).
- **What's New** as PS5 content cards; **bottom bar** (Downloads with live progress, Add a
  Game, Friends & Chat with online count) as PS5 pills; **every Steam menu** (Steam / View /
  Friends / Games / Help, right-click, account, notifications) as dark-blue rounded panels with
  blue highlight — all items and commands untouched.
- **Sign-in window** as the PS5 user select ("Who's playing?", white loading ring), **Steam
  Settings / game Properties** as PS5 Settings, menus that unfold.
- **Everywhere else** — PS5 top tabs with clock and avatar, glass game list, downloads page,
  friends & chat, notifications, settings and properties dialogs.
- **Options** in Millennium → Themes → PlayStation 5, in six tabs — *Home Screen*, *Look*,
  *Bars*, *Friends*, *Store & Web*, *Language* — and a *Colors* tab: accent colour (5 presets or your own),
  background (game art / PS5 waves / black), blur, reduced motion, boot animation, clock
  format, home layout, store styling, theme language (English / Русский).

## Compatibility

| | |
|---|---|
| Millennium | current releases (themes in `<Steam>/millennium/themes/`, `skin.json` Patches + Conditions) |
| Steam | the current desktop client (new library UI). Windows and Linux |
| Sections | Library, Home, What's New, game pages, Downloads, Store, Wishlist, Community, Profile, Workshop, Discussions, Friends & Chat, menus, notifications, dialogs, bottom bar |
| Big Picture | Dedicated Home, library, game controls, main menu and Quick Access styling. The in-game overlay has no Big Picture patch. |

The theme only adds CSS and one script to Steam's windows through Millennium. It does not
modify Steam's files, does not change login, purchases or downloads, and has no installer.

## Installation

**From the Millennium theme store** (once listed on [steambrew.app](https://steambrew.app/)): open
Millennium → Themes, find **PlayStation 5**, install, select it.

### Manual installation (ZIP)

No installer, no Node.js, no Python — just the ZIP.

1. Install [Millennium](https://docs.steambrew.app/users/getting-started/installation) if you
   haven't yet, and start Steam once.
2. Download **`PlayStation-5-Millennium-Theme-vX.Y.Z.zip`** from
   [Releases](https://github.com/Blackhagwag/PlayStation-5-Theme/releases/latest).
3. Open Millennium's themes folder (the Themes page in Millennium's settings links to it):
   - Windows: `C:\Program Files (x86)\Steam\millennium\themes\`
   - Linux: `~/.local/share/Steam/millennium/themes/` (or `~/.steam/steam/millennium/themes/`)
4. Extract the ZIP **into that folder**. You should end up with
   `themes/PlayStation-5-Millennium-Theme/skin.json` (one folder, `skin.json` directly inside it).
5. Back in **Millennium → Themes**, pick **PlayStation 5** and let Steam reload.
6. Optional: open the theme's settings (gear next to it) to choose accent, background,
   language and the rest.

**Updating:** delete the old `PlayStation-5-Millennium-Theme` folder, extract the new ZIP the same
way, reload Steam. **Removing:** pick another theme (or Default) and delete the folder.

## Shortcuts

| Key | Action |
|---|---|
| `Ctrl+Shift+Space` | Open / close Control Center |
| `Ctrl+Shift+L` | Open / close Game Library |
| `←` `→` | Switch games on Home (or sections in Control Center) |
| `Enter` | Play the selected game on Home |
| `Esc` | Close the description, game menu, Control Center or Game Library |

## Development

```
skin.json            Millennium manifest: patches per window, options (Conditions)
css/root.css         colours editable in Millennium's Colors tab
css/shared.css       tokens, font, buttons, inputs, dialogs (all desktop windows)
css/main.css         main window: top bar, game list, home shelves, game page, downloads
css/components.css   the PS5 components built by the script
css/friends.css      friends list & chat (Game Base)     css/menus.css   all Steam menus
css/toasts.css       notifications      css/login.css   sign-in window
css/settings.css     Settings / Properties windows      css/webkit/web.css  Store, Wishlist, Community, Profile
css/options/         one small file per option value
js/ps5.js            runtime for the main window (Home, Library, Control Center, game hub, bottom bar)
js/web.js            runtime for store / community pages (page detection, marks for web.css)
js/friends.js        friends window: game art on friends in game
fonts/inter/         Inter variable font (OFL)
tests/               mock Steam window + Playwright checks (not shipped)
scripts/             validate.mjs, package.sh (not shipped)
```

How it works: Millennium injects the CSS/JS listed in `skin.json` into matching Steam windows
(by window title or body class: `^Steam$` for the main window, `.friendsui-container` for chat,
`ContextMenuPopupBody` for menus, `ModalDialogBody` for dialogs, `DesktopToastContainer` for
notifications). Web pages get `css/webkit/web.css` and `js/web.js` through Millennium's global
`webkitCSS` / `webkitJS` hooks — URL patches are matched against the whole URL, and conditional
web CSS only applies once an option is saved, so the script itself picks store and community
pages and leaves every other site alone. `js/ps5.js` reads Steam's own stores
(`appStore`, `collectionStore`, `appDetailsStore`, `SteamUIStore`, `FriendStore`) and acts only
through Steam (`SteamClient.Apps.RunGame`, `SteamClient.Downloads`, `steam://…`).

Performance: one `MutationObserver` (on Steam's main panel) batched to one animation frame, a
2-second fallback tick that pauses while Steam is hidden, rebuilds only when the data actually
changes, lazy images, paged library grid, listeners released on close, and a full `destroy()`
on reload.

Checks (developer only, needs Node 18+ and Playwright):

```
node scripts/validate.mjs     # manifest, referenced files, CSS urls, JS syntax
node tests/run.mjs            # 259 checks: mock Steam window, menus, store/community pages
scripts/package.sh            # builds + verifies dist/PlayStation-5-Millennium-Theme-vX.Y.Z.zip
```

Releases: bump `version` in `skin.json`, add a section to `CHANGELOG.md`, push a `vX.Y.Z` tag (or
run the *Build & Release* workflow) — GitHub Actions validates, builds the ZIP, verifies it and
publishes the release with the ZIP attached.

Limits of the tests: there is no Steam client in CI, so the checks run against a faithful mock
of Steam's markup (the readable class names Millennium adds, Steam's stores and APIs, store
pages on their real hostnames). Steam changes its markup often.

**Maintenance.** The theme is actively maintained: when a Steam or Millennium update breaks
something, it gets fixed in a new release. It targets the readable class names that Millennium
provides (and remaps when Steam ships hashed ones), not Steam's hashed names; where Steam has no
stable names (the cart), `js/web.js` finds elements by page structure. After a breaking update
the test harness is updated to the new markup and every fix is checked against it.

Found something broken? [Open an issue](https://github.com/Blackhagwag/PlayStation-5-Theme/issues/new/choose)
with a screenshot, the theme and Millennium versions and whether you use the Steam beta.

## Credits

- **FieraHord** — ideas and prototype for collection folders, the Collections page, two-level
  and controller navigation, UI sounds, ambient particles and the overlay / notification polish
  ([issue #7](https://github.com/Blackhagwag/PlayStation-5-Theme/issues/7)).
- **LuminousCrystal** — MacTahoe window buttons
  ([PR #8](https://github.com/Blackhagwag/PlayStation-5-Theme/pull/8)); artwork from
  [vinceliuice/MacTahoe-gtk-theme](https://github.com/vinceliuice/MacTahoe-gtk-theme) (MIT,
  © 2021 WhiteSur Developers).
- Testers from the Millennium Discord: MarS, MG, Ksyoz, raiz and everyone who reports issues.

## License

MIT (code) · Inter font under SIL OFL 1.1 · MacTahoe button artwork under MIT (WhiteSur Developers). See [LICENSE](LICENSE).
