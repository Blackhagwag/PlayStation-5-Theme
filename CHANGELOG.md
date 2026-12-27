# Changelog

All notable changes to the PlayStation 5 Millennium Theme.
Versions follow [Semantic Versioning](https://semver.org/). Every version ships as one complete
ZIP on [GitHub Releases](https://github.com/Blackhagwag/PlayStation-5-Theme/releases).

## [1.13.1] — 2026-12-27 — Friends & Chat

### Fixed
- Pinned friends now wrap in content-sized rows at all three avatar sizes, including compact layouts. Large sets scroll within the strip. Thanks to MarS [DEAF] TL for reporting the overlap.

### Changed
- **Pinned friend names** controls the top strip separately from **Friend names** in the main list. To keep both hidden after upgrading, set the new option to **Hidden** too. Steam's compact quick access omits labels even with **Show**.

## [1.13.0] — 2026-12-25 — Collections & Customization Update

### Added
- **Collection folders on the Home Screen** — your real Steam collections (regular and dynamic)
  as glass PS5 folders after the recent games: a 2×2 grid of the first covers and the game
  count. Selecting a folder shows its name and count, an **Open folder** button, a background
  from its games and previews of the first four games with quick launch. Empty collections are
  handled; folders refresh when a collection changes. The Game Library tile stays pinned after
  the rail. Option *Home folders* (On / Off).
- **Collections page** — Steam's Collections page opens as a PS5 screen of 2×2 folders with
  *All / Non-empty / 10+ games* filters; a folder (or a collection opened in Steam) opens in the
  PS5 game grid (vertical covers, search, sort, hover Play). *Steam view* returns to Steam's own
  collections UI for that visit; option *Collections page* (PS5 / Steam default). Steam's tools
  for managing collections stay underneath, untouched.
- **Vertical navigation on Home** — ↓ from the rail to the main action (Play / Open folder), ↓
  again to the cards below (stats, achievements or a folder's previews), ← → inside a level,
  ↑ / Esc back up.
- **Controller navigation** — D-pad / left stick, A to confirm, B to go back, on Home, the
  Collections page and the Game Library. Polls only while a controller is connected, Steam has
  focus and such a screen is showing; when Steam Input already turns the pad into keys, the key
  wins (no double input). Big Picture keeps its own navigation.
- **UI sounds** (option, off by default) — short synthesised console-style sounds for move,
  select, confirm, open and back; only in answer to your input, never stacked, volume option.
- **Background particles** (option, on by default) — a soft particle layer over the Home
  background: one canvas, one loop at ~30 fps, paused when Steam is hidden, unfocused or on a
  web page, off with reduced motion.
- **In-game overlay as PS5 Trophies** — overlay panels (achievements, About this game, guides,
  clock) as rounded glass panels, a trophy banner on the achievements summary, card rows, accent
  progress bars, white selected tabs. Pinned widgets stay see-through; the overlay window itself
  is not touched.
- **Window buttons: MacTahoe** (option *Bars → Window buttons*, from PR #8 by LuminousCrystal) —
  macOS-style round close / minimise / maximise / restore buttons with hover and pressed states.
  The click areas keep their original size.
- **Friends & Chat options** — *Friend picture size* (Small / Normal / Big) and *Friend names*
  (Show / Hidden), independent of each other. Hidden names keep avatars, status dots, what
  friends play, game cards, Steam's hover card and a tooltip with the name.
- **Demos** get the PS5 game hub and Game Library cards; a demo without its own artwork uses the
  full game's. Install / play / uninstall act on the demo's own AppID.
- A second click on **Library** while already in the Library scrolls back to the top smoothly
  (the selected game stays selected).
- PS Store polish: an accent light behind the store, cards that lift with the white focus ring,
  the price block as one capsule — colours, corners and shadows only (no price-box layout
  changes, so the cut-off price fix stays).
- `docs/game-background-music.md`: why per-game background music needs a Millennium plugin
  rather than the theme, and how such a plugin would plug into the theme.

### Fixed
- **Back / forward (mouse side buttons, Alt+← / →) from a game hub's community pages broke the
  page**: the native web view could stay hidden or shown over the Library when a panel closed
  during the step, and a page rebuilt by Steam could end up with a second copy of the theme's
  Home or hub. The web view now heals itself whenever no theme panel is open, duplicates are
  removed, the page is re-checked as Steam's history settles, and store / community pages
  restored from the page cache rebuild their marks from scratch.
- **Horizontal streaks over store trailers**: the gallery's arrow discs and fullscreen button
  used a backdrop blur over the playing video, which makes Chromium read the video layer back
  every frame. No blur inside the gallery any more (denser fills instead).
- **"66/66100%" on the achievements card** — the count left, the percentage right, with a
  minimum gap, at every width.
- **Pinned friends were tiny** in the friends list: the list-row layout also reached the narrow
  pinned cells. Pins are a column again (full-size avatar, name under it).
- **Two blurred background layers drawn at once**: after a crossfade the old layer stayed on
  under the new one. It is now released when the fade ends (less GPU work on Home).
- One frame per notification and per nested menu (inner parts drew a frame inside the frame).

### Tests
- Mock Steam updated to the 1.12 Home layout (6 outdated checks rewritten), plus collections,
  demos, controller, sounds, particles, overlay, friends options, MacTahoe and back-navigation
  checks — 259 checks.

### Credits
- **FieraHord** — collection folders, the Collections page, two-level and controller navigation,
  UI sounds, ambient particles and the overlay / toast polish come from the ideas of the
  "PS5 Custom Mod" (issue #7). Implemented for the current architecture.
- **LuminousCrystal** — MacTahoe window buttons (PR #8). Artwork from
  vinceliuice/MacTahoe-gtk-theme, MIT, © 2021 WhiteSur Developers.
- Discord testers: MarS, MG, Ksyoz, raiz.

## [1.12.2] — Big Picture Library and window recovery

- Show a dedicated Library preview with recent covers, game counts when available and an Open Library action.
- Align the Library selection with the portrait row and suppress Steam's duplicate focus rectangle on the original shortcut.
- Refresh desktop Library bindings when the Steam window returns. Keep Big Picture handlers alive when a page is temporarily cached.

## [1.12.1] — Desktop Library compatibility (#6)

- Keep the library shortcut outside the scrolling list of games and place long titles to the left near the end of the row.
- Honor the selected sidebar mode even when Steam changes the outer Library container.
- Handle both string and object hero responses. Fall back to the selected game's header or cover when its hero is unavailable.

## [1.12.0] — Big Picture game pages

- Added a full-screen game page with a portrait cover, game logo, short description, play time, storage and achievement progress.
- Kept Steam's primary action, streaming controls, settings and original tabs in place.
- Added horizontal news and DLC rows with Steam links and localized dates. Empty rows disappear.
- Shared game statistics and event filtering between Home and game pages. Compact and Steam default retain their original layouts.

## [1.11.0] — Big Picture Home

- Replace the wide featured tile with a row of vertical covers, a larger selected game and artwork-based light. The original Steam carousel continues to handle controller navigation.
- Extend game artwork behind the entire Home view. Trim transparent logo padding and show the title once in the row.
- Show game descriptions, last-played dates, activity, storage, friends, achievements and the latest Steam event as available.
- Keep the native game page for launching, installing and managing games. Compact and Steam default remain available.

## [1.10.0] — 2026-12-21 — Steam Big Picture

- Add a dedicated Millennium patch for SP BPM and localized Big Picture window titles.
- Follow the selected game with full-width art, logo, localized status and position in the recent carousel. Fall back to the title when the logo is missing.
- Style library covers, tab strips, game actions, the Steam menu, Quick Access, dialogs and controller focus. Keep Steam Input, the controller glyphs and all game commands native.
- Add PlayStation 5, Compact and Steam default layouts for Big Picture. Support accent presets, reduced motion, interface scaling and short windows.
- Keep the desktop library, game hubs, friends and store runtimes from 1.9.0.

## [1.9.0] — 2026-12-21 — Library Home and game hubs

### Library
- Home shows up to 17 recent games as full 2:3 covers. The selected cover grows from its top edge. Its title sits under the adjacent row. Click a cover to select it, double-click for the hub or right-click for game actions.
- Cover lighting comes from a small sample of each image. The cache follows artwork changes. If the browser blocks pixel access, a blurred copy supplies the glow.
- Home and the game hub share a full-window Library Hero, transparent logo trimming, a three-line description with a full reader, last play time, Steam Cloud status and a contextual launch button.
- Separate panels show play time, disk use, friends and achievements when Steam provides them. Home can also show the latest event for the selected game.

### Game hub
- Steam's library routes, navigation history, sidebar and full-screen grid open the same game hub. Returning to Home restores the selection and horizontal position.
- Scroll for personal recordings and screenshots, trading cards, news, additional content and community posts. Availability depends on the client, account and game. Purchases stay in Steam.
- The community feed uses Steam's own loader and report checks, limits the number of retained pages and keeps warnings and spoilers covered. Missing permissions or unsupported client builds fall back to Steam.
- Choose **More → Steam game page** for the original client view. Use **Back to game hub** to switch back.

### Compatibility
- Support the December client’s singular hero accessor and alternate navigation history. Retain the previous selector handling, language and appearance options, store pricing fixes and shortcut support.
- Cancel pending work on game changes, defer lower sections until visible and limit concurrent data requests. Respect reduced motion and pause optional work while hidden.

## [1.8.6] — 2026-12-21 — December Steam Library compatibility and Store prices

### Fixed
- Keep the 1.8.3.1 Home Screen, Game Library, Control Center and game menu. Fix a startup syntax error during Millennium selector processing that left only the native Steam shelves visible.
- Restore PS5 Home, artwork, the game list toggle and Collections styling on the December Steam layout. Thanks to FieraHord for identifying the window and selector changes in #5.
- Translate the PS5 theme editor labels and descriptions in Russian without changing saved option keys (#3). Steam and Millennium keep their own interface languages.
- **Store > All New Releases and search results** now use the full price column. Long prices and discount badges are no longer cropped by the theme.
- **Library** can now recognize game pages from the visible play bar or overview when Steam's navigation history is unavailable. Updated the background and game list selectors for the new Library layout.

If you installed the temporary PS5 Theme Auto-Fix plugin, disable it before testing this release.

## [1.8.3.1] — 2026-11-29 — Bare top tabs (small patch)

### Changed
- **Store / Library / Community / profile tabs are bare labels** on the background: no
  translucent pill behind each of them any more (Steam wraps each tab in its own `.MenuWrapper`,
  so the capsule drawn on it gave every tab its own pill). The selected tab is still the white
  pill; hovering a tab shows a thin white outline where the pill will be. Labels get a soft
  shadow so they stay readable on light art.

## [1.8.3] — 2026-11-29 — Logo margins

### Fixed
- **Game logos on the Home Screen slid away from the text under them**: many Steam logos carry
  wide transparent margins inside the PNG (GTA VI: a broad empty strip on the left), and with
  `object-fit: contain; object-position: left bottom` that strip pushed the visible logo to the
  right. When a logo loads, its opaque bounds are found on a small canvas and the image is cropped
  to them with `object-view-box` (Chromium), so the logo starts exactly where the text starts and
  `max-width` / `max-height` work on the visible part. A cross-origin logo is measured through a
  CORS copy; if the CDN refuses that, the logo stays as it was (nothing breaks). Results are
  cached per image. (Idea and approach from a user report.)

## [1.8.2] — 2026-11-29 — Fixes from a user report

### Fixed
- **Home Screen shade and PS5 waves were never drawn** (since 1.2.0): twelve value lines in
  `css/components.css` carried a stray selector fragment, so the browser dropped those
  declarations — the shade behind the Home text (hence an invisible white Play button on light
  hero art), the waves background, the Game Library and "…" menu backgrounds, the lightbox close
  icon. Restored; `scripts/validate.mjs` now rejects such lines. The Play button and the Home text
  also get a soft edge on light art.
- **Tabs moved when switching pages**: the address capsule changed width with the page name and
  pushed Store / Library / Community around. It has one fixed width now.
- **Game Library: "Installed", "Your Collection", "Recently Played" and ✕ did not react** to clicks
  on their text: Steam's window-drag area lay under them. The theme's panels are now outside it.
- **Game Library covers on hover**: a stray line under the cover and square top corners (the card's
  paint containment cut the zoomed cover). The hover now stays inside the cover (white ring, a
  touch brighter) and the corners are subtle (8 px).
- **Accent colour now tints the whole theme, backgrounds included**: the dark grounds were
  hard-coded PS blue (window ground, Control Center, Game Library, menus, dialogs, friends, chat,
  store panels…). They are now three tones mixed from the accent (`--ps5-tint-deep / -panel /
  -dark / -mid`): with the default PS blue everything looks as before, with Cosmic Red the grounds
  turn deep red, and so on. The *Accent color* option also reaches the sign-in window and
  checkout. The Colors tab loses "Background top" and "Glass" (the accent sets them now).

### Changed
- **Home icons use the vertical 600×900 art**, cropped to its top where the game's title usually
  is; the wide capsule only when a game has no vertical one. New option *Home icons* (Home Screen
  tab): *Vertical art* or *Wide art* (the wide capsule, where the name is usually fully readable).
- **The selected game's title sits to the right of its icon**, as on PS5; the next icons move
  over by exactly the title's width (no empty gap after a short title).

## [1.8.1] — 2026-11-28 — Friends List Fixes

From screenshots of a real friends list.

### Fixed
- **"Online friends" slid to the right and the +/– sat below the title**: the collapse icon
  pushed the title away; group titles now start at the left with the icon on the same line.
- **The white plate around "Friends" and its buttons**: Steam keeps the search / requests / add
  buttons inside the Friends tab, so the white active pill covered them (white icons on white).
  Now only the caption is the pill; the buttons stay round glass buttons beside it.
- **"Drag favourite friends and chats here"** sat crooked with Steam's "Got it" button sticking
  out of it: now a tidy dashed box with "Got it" as a small pill inside; it closes properly.
- **Window buttons** (minimise / maximise / close): soft rounded buttons, close turns red on
  hover, and the profile card starts below them instead of under them.
- **Avatar frame**: Steam's square avatar frame clashed with the round avatar in the profile
  card — hidden there (the ring is the frame).
- Status dots stay on when chats are docked into the friends list window.

## [1.8.0] — 2026-11-27 — Cart & Checkout

### Added
- **Cart in the PS5 look**: every line a rounded card with the white focus ring on hover,
  rounded capsules, the total as a glass card with the accent light and **"Continue to
  payment" as the white PS5 button**, pill buttons and dropdowns, the "digital item" notice
  as an accent card, Steam's full-width background art removed. The cart is a React page
  whose class names change with Steam updates, so `js/web.js` finds the lines, the total box
  and the background layer by structure (only attributes are added; Steam's buttons and their
  handlers are untouched); the class names captured by Aika stay as a fallback.
- **Checkout in the PS5 look** (`checkout.steampowered.com` — payment info, review, receipt),
  **CSS only**: no theme script runs on payment pages and nothing reads, shows or changes what is
  typed. Steps as pills (current one white, Steam's PNG notches gone), panels and side blocks as
  glass cards, pill fields with the PS5 focus ring, pill dropdowns, Steam's lime buttons as the
  white PS5 button, centred review rows, totals, Steam Points banner, receipt.
- **A PS5 payment card** over the card form: it lights up while the card number is focused and
  swings to its back ("CVC •••") for the security code — placeholders only, no field value is
  read or drawn.
- *Store and Community → Steam default* now also switches checkout back to Steam's look (a CSS
  style query on the option's variable; a browser without style queries keeps Steam's look).
- Tests: cart and checkout pages — 222 checks.

## [1.7.0] — 2026-11-27 — Chat Redo, Sign-in & Settings Windows

Following the Aika theme's approach (studied, not copied: Aika has no licence), adapted to PS5.

### Fixed
- **Chat window rebuilt** — 1.6.0 forced bubbles, heights and margins onto Steam's chat boxes
  and the window fell apart. Now Steam's own layout stays exactly as it is and only the look
  changes: PS5 ground with a soft accent light, tabs as soft pills (active one with a white
  hairline), header and entry row without Steam's grey strips (hairlines instead), plain
  readable messages with stronger names, game invites and link previews as small cards,
  fading lines around the day, a rounded field with the white PS5 focus ring, Send in the
  accent, round avatars without Steam's status strip, a quiet member list in group chats.
  Status dots are now only drawn in the friends list.

### Added
- **"Sign in to Steam" window as the PS5 user select** (`css/login.css`, matched by the window
  title in every Steam language): deep-blue ground with slow light waves over Steam's dimmed
  cover grid, a white PS5 loading ring instead of Steam's blue spinner, a white progress bar,
  the account as a pill; the account chooser as "Who's playing?" with big round avatars and the
  white ring on hover; the sign-in form as a glass card with pill fields and a white button.
- **Steam Settings and game Properties windows as PS5 Settings** (`css/settings.css`): a quiet
  category column with a white pill for the selected page, every setting a rounded card with
  the PS5 focus ring, pill dropdowns, fields and buttons, accent toggles and sliders, storage
  bar, betas, DLC grid, the launch-option picker.
- **Menus unfold**: the panel opens from its top edge and its rows rise in one after another
  (off with reduced motion).
- **Store search page**: no blue band, capsule search field with a white button, filters as
  glass cards with rounded checkboxes, accent price slider, rounded result rows, pill paging.
- New options: *Privacy blur* (wallet balance blurred until hovered), *Steam news button*
  (hide the megaphone), *Offline friends* (a grid of round faces with the name on hover —
  new *Friends* tab).
- Tests: sign-in window, account chooser, Settings window, the new options — 215 checks.

## [1.6.0] — 2026-11-27 — Friends & Profile Tabs

### Added
- **Friends list rebuilt as PS5 "Game Base"** (`css/friends.css` rewritten, new `js/friends.js`):
  your profile card on top (big round avatar with a white ring, name, status, menu button);
  tabs as pills (current one white) and round icon buttons for search, requests and add friend;
  the search opens as a pill field; groups with a count chip instead of caps headers.
- **Friends in game as Game Base cards**: the game's art fills the card (taken from the game's
  icon address — Steam's CDN library art, store header as a fallback), the game's title on it,
  the friend's avatar, name and what they do below. A game with two friends or more gets one
  banner over its group. Non-Steam games stay plain rows.
- Every avatar round, with a PS5 status dot: online blue, in game green, away amber, offline a
  grey ring (Steam's 2 px strip is hidden). Hover is the PS5 white focus ring.
- Friend requests as cards with a white ✓ and a glass ✕; group chats as cards; favourites strip,
  "unread messages" pill, hover card, "Create group chat" dialog in the same style.
- **Chat window**: tabs as pills, the header as a glass card, messages as bubbles (yours in the
  accent), day dividers as pills, a pill entry field with a round accent Send button, round voice
  and emoji buttons, member list for group chats.
- **Profile tabs now themed** (the profile page itself stays exactly as Steam draws it):
  *Activity* (event cards, day pills, side boxes), *Friends / Groups / Followed* (pill menu with
  counts, friends as a grid of cards with round avatars and status rings, group cards),
  *Badges* (level bar, badges as a grid of cards, card sets), *Inventory* (game tabs as pills,
  rounded item tiles, filters, paging), *Screenshots / Artwork / Videos / Workshop / Reviews*
  (pill tabs, rounded wall, dropdowns, review cards); PS5 pills for the site's buttons and fields.
- Tests: mock friends list and chat windows and five profile tabs — 205 checks.

Reference: the class names of Steam's friends UI and community pages were studied in the Aika
theme; the code here is written from scratch for the PS5 design.

## [1.5.3] — 2026-11-27 — Repository renamed

### Changed
- The repository is now **`Blackhagwag/PlayStation-5-Theme`** (GitHub redirects the old
  address). `skin.json`'s `github` block, `source`, `header_image` / `splash_image` and all links
  in the README point to the new name, as the Millennium theme store requires. The ZIP keeps its
  name (`PlayStation-5-Millennium-Theme-vX.Y.Z.zip`) and its folder, so updating works as before.

## [1.5.2] — 2026-11-27 — Real Library & Control Center Screenshots

### Added
- Real captures of the **library game page** (Portal 2) and the **Control Center** profile
  panel (`assets/real/game-page.jpg`, `assets/real/control-center.jpg`) in the README gallery;
  friends' names and avatars are blurred.

### Fixed
- **Wishlist grid width, belt and braces**: on top of 1.5.1's fix, the grid now also breaks out
  of Steam's column by itself (window width up to 1400 px, centred), so it fills the window even
  where Steam holds the column with a fixed grid/flex track or clips overflow. Wrappers are
  re-checked on every re-render and when switching views. The test mock now has such a stubborn
  wrapper (fixed 720 px grid track + overflow hidden).

## [1.5.1] — 2026-11-27 — Real Screenshots & Wishlist Width

### Added
- **Real screenshots everywhere**: the Millennium store's big preview (`splash_image`) is now the
  PS5 Home Screen captured in a real Steam client (`assets/real/home.jpg`); the README gallery
  opens with real captures of the Home Screen, the Store and a Store product page
  (`assets/real/`). Test-harness renders stay below, labelled as such.

### Fixed
- **Wishlist grid squeezed into a narrow column** in the real client (3 columns, empty sides):
  Steam caps the wishlist inside page wrappers ~940 px wide higher up than the list's own
  section. Grid mode now widens every narrower wrapper up to the page, so the grid uses the
  window (6–7 columns at 1440–1920 px) and stays centred. "Steam list" restores Steam's layout.
- Test mock now wraps the wishlist the way Steam does, so this regression is caught (175 checks).

## [1.5.0] — 2026-11-27 — Millennium Store Release

### Added
- **Millennium's own interface in the PS5 design** (`css/millennium.css`): the settings route
  (Themes, Plugins, Updates, Logs…), the library-manager sidebar where theme options are edited
  (rows as PS5 cards, label and control on one line, description below, white tab pills), colour
  swatches of the Colors tab, the Quick CSS window.
- **Theme options reorganised** for the store release: five tabs — *Home Screen* (Layout,
  Background, Steam shelves), *Look* (Colours, Background, Motion), *Bars* (Top bar, Bottom bar),
  *Store & Web*, *Language* — with rewritten descriptions. Option keys and values are unchanged,
  so saved settings carry over.
- **Real preview image**: `header_image` / `splash_image` now show a capture of the theme in a real
  Steam client (`assets/real/header.jpg`); the README opens with it.
- **Store listing files**: `PUBLISHING.md` (the ThemeDatabase pull request, step by step);
  `scripts/validate.mjs` now checks the store's rules (github block, https images that exist).

## [1.4.0] — 2026-11-27 — Library Game Page Rebuild & Store Fixes

Based on the screenshots sent with the report (Cyberpunk 2077 in the library, an "over the hill"
store page) — the first real captures of the theme in a live client.

### Fixed
- **Library game page rebuilt** (any game opened from the list / outside the Home row):
  - Install / Play / Update had no visible label — the white pill was painted on the button
    while Steam keeps the words in `.ButtonText` (white). The text is dark now in every state;
    Stop / Cancel get a quiet translucent pill.
  - The play-bar stats ("Space required", "Last played", "You played", achievements) were boxed
    into pills — Steam lays them in a superimposed grid it swaps by state; they are plain text now.
  - The play bar is one flat dark card; settings / info / favourite are round ghost buttons.
  - "Featured" update spilled out of its frame — Steam frames it with a square blue
    border-image; it is restyled itself now (12 px, accent gradient header).
  - The game art no longer washes over the whole page (the yellow background): the header keeps
    the art, the page sits on the PS5 ground.
  - One surface and one radius (12 px) for every section, links row without a frame, the
    "would you recommend it?" card in the theme.
  The Home Screen (recent games row) is unchanged.
- **Store "Add to Cart" overlapping the next edition** — Steam hangs the price/button row
  17 px below each purchase box; it now sits inside the card, right-aligned, with the sale
  countdown on its own small line.
- **Store arrows: disc off-centre from the chevron** — the disc was drawn in the middle of the
  45×108 hit area while Steam's chevron sits elsewhere in it. The chevron's own box is the disc
  now (legacy carousels); React carousel buttons draw disc and chevron at the same centre.
- **Home background blur not visible** — the slider used the old key whose saved value could be
  0 from earlier versions; it has a new key ("Home art blur", default 10 px).

### Changed
- **Store game page:** media on the left, About this game + User reviews stacked on the right.
- **Community profiles** are left exactly as Steam draws them (theme layer off on /id/ and
  /profiles/ pages), as requested.
- Tests: 174 checks.

## [1.3.0] — 2026-11-27 — Visual Polish & Store Redesign

### Fixed
- **Navigation tabs had uneven sizes** — Steam fixes each tab at ~101 px with its own type
  size; the icon, padding and longer labels (Сообщество, a long user name) were squeezed into
  that box. Tabs now size to their label: one height (32 px), one type size (13.5 px), one
  capsule, white active pill with a small blue dot; icons drop first in narrow windows.
- **Store arrows: the white circles** — v1.2.0 only covered the legacy carousel. The React
  carousels (`.CarouselBtnLeft/Right`) and the game gallery's paging arrows (Steam's own white
  50 % discs) and thumbnail-scrollbar arrows are now marked by the script (with a structural
  fallback) and all draw the same 36 px glass disc, blue on hover, unchanged in active/focus;
  hit areas keep Steam's size.
- **Wishlist and store home pushed to the left** — a `max-width` added in v1.2.0 without
  centring. Removed.
- **Profile text cut off** — v1.1.0 enlarged the nickname to 32 px and gave text blocks
  `overflow: hidden` with large radii and 1 px borders that add width to Steam's fixed-pixel
  layout. Steam's own sizes are back, no clipping, 12 px radius, hairlines drawn as inset shadows
  (no extra width) across store and community, long names wrap.
- **Settings icon** — now the standard cog (Lucide "settings"), same size as the other icons,
  rotates and turns blue on hover.
- Library game pages: one glass layer per section (nested panels were doubled), room under the
  last section above the bottom bar.

### Added
- **Address panel** (top left): back · forward · reload (web pages) · where you are — "Library ·
  Home", "Library · <game>", or host › path on web pages (click copies the URL). It presses
  Steam's own arrows and reload, replacing Steam's wide address strip over web pages.
- **Store game page redesign** — hero tuned (lower, aligned to the page column, smaller logo,
  long titles reduced to three lines, thumbnails only when there are at least two); new **About
  this game** card in two balanced columns (release date · developer · publisher | genres ·
  tags, with icons; rows without data are not drawn); a compact **User reviews** card (share,
  label, count, recent score, link); Steam's glance box steps back and the **gallery** (Steam's
  own carousel, trailers included) takes the full column in a PS5 frame with rounded media,
  lit thumbnails, slim scrollbar and a full-screen viewer.
- **Wishlist grid** — a PS5 grid on Steam's real wishlist: covers, name, reviews, date added,
  Steam's prices and discount, Add to Cart (Steam's own `addToCart`) and remove (Steam's
  `/api/removefromwishlist`, with confirmation), search, 7 sort orders, "On sale" filter, count,
  and a button back to Steam's list. Data from Steam's Web API (GetWishlist + GetItems); built
  only when that list matches the rows Steam renders, otherwise Steam's list stays.
- **Home background blur** — the selected game's art is softly blurred (12 px by default,
  slider 0–40) with a crossfade; tiles and covers stay sharp.
- Tests: 166 checks (was 116) — tabs, address panel, blur, all arrow kinds and states, the about
  and reviews cards, a second game (long title, no logo, one screenshot, no reviews), wishlist
  grid actions and fallback, long nicknames.

### Notes
- The two videos mentioned for this version did not reach the session (no video file was
  attached), so fixes follow the written report and an audit of the code.

## [1.2.0] — 2026-11-27 — Major UI Rework & Bug Fixes

### Fixed (each one traced to its cause)
- **Black strip at the top of the library** — Steam keeps an empty placeholder,
  `.LocalContentContainer > .URLBarReplacement`, as tall as the web pages' address bar and
  paints it dark. It has no content or function; it now leaves the layout. Also added the
  opaque Steam layers that were missing from the transparency list (`.Wrapper`, the home's
  `.Body.InnerContainer`, the game page's scroll containers) and dropped a `.TitleBar` drag
  override.
- **"…" on a game opened several conflicting views** (Steam's game page + the theme's injected
  strip with screenshots + a second scroller + the game list) — the button navigated to Steam's
  page and the theme then inserted its own block under the play bar while the sidebar came back.
  Now "…" opens a **PS5 game actions menu**: Play / Stop / Install, Game hub, Store page,
  Achievements, Screenshots, Community hub, Controller layout, Desktop shortcut, Properties,
  Uninstall — all real Steam calls (`SteamClient.Apps.OpenAppSettingsDialog`, `ShowStore`,
  `BrowseScreenshotsForApp`, `ShowControllerConfigurator`, `CreateDesktopShortcutForApp`,
  `Installs.OpenUninstallWizard`). One instance, kept inside the window, closes on Esc, outside
  click, action or navigation. The injected game strip is gone: Steam's own game page is the
  single view, styled as a PS5 hub. The game list stays hidden on Home *and* game pages (option).
- **Game page rules leaking onto the library home** — the home lives inside `.AppDetailsMain`
  too; every game page rule is now scoped to the game page route.
- **What's New** overlapped, clipped and overflowed — Steam measures and positions that shelf
  itself, and v1.1.0 changed padding, borders, display and heights on its boxes. Rewritten to
  change paint only (radius, clipping, colour, shadows, image zoom inside its frame). The PS5
  Home is now mounted *above* the shelf (it sat under it).
- **Giant Downloads button in the middle of the bottom bar** — Steam stretches `.DownloadStatus`
  across the bar and widens it to ~720 px while downloading; the pill was painted on that box.
  Downloads, Add a Game and Friends & Chat are now compact capsules sized by their content
  (Downloads stays centred, with icon, status, percent and a thin blue progress line). Steam's own
  `.Icon` boxes carry the PS5 icons (no duplicate icons).
- **Settings icon looked like a sun** — replaced by a real cog, rotates on hover.
- **Double discounts** (e.g. -55% plus -10%) — `.bundle_base_discount` is Steam's small,
  struck-through note of a bundle's usual discount, not a second discount; v1.0/1.1 gave it the
  same blue badge as the sale percent. It is shown again as Steam means it. Prices and percents
  are never computed by the theme; the store hero reads only `.discount_pct` of the base edition.
- **Huge white circles on the store arrows** — Steam's carousel arrow is a 45×108 px hit area
  (and the slider arrows 38 px strips); v1.0/1.1 made those boxes round, white and scaled on
  hover. Hit areas now stay transparent and unchanged; a compact 38 px glass disc with Steam's
  chevron turns blue on hover. Slider rail and thumb restyled to match.

### Added
- **PlayStation Store product page**: a full-width hero with the game's key art (library hero,
  else first screenshot), logo, chips (sale + Steam's countdown, review score, release date,
  developer), short description, Steam's price of the base edition, a primary button that
  clicks Steam's own Add to Cart / Play / Install, a wishlist heart driving Steam's wishlist
  links, All editions and Media shortcuts, screenshot thumbnails (background swap + full-screen
  viewer with arrow keys). Steam's release / developer / tag nodes are moved into a facts strip.
  Steam's gallery (trailers included), editions, description, reviews stay below, restyled.
- **Store palette remap**: Steam's own colour variables for both store engines (classic v6 and
  the React v7 pages: `--color-greyneutral-*`, `--color-blue-*`, `--light-ctn-bg`, `--green`…)
  now point at the PS5 palette, so even hashed-class React blocks follow the theme.
- **Top menu bar** (Steam · View · Friends · Games · Help) with icons, hairline separators,
  hover states; title bar buttons restyled.
- **Navigation tabs** (Store · Library · Community · Profile): one glass capsule, icon + label,
  white active pill with a blue indicator, the profile tab with a person icon.
- Wallet balance (read from Steam's account button) in Control Center → Profile.
- Store home: section headings with a blue rule, cleaner capsule captions; wishlist cards polish.
- Tests: 116 checks (was 76), including every bug above.

### Notes
- The wishlist stays a list of PS5 cards, not a grid: Steam's wishlist is a virtual list that
  positions rows by a fixed row height; a grid would break its scrolling, sorting and
  drag-to-reorder. All of its actions stay Steam's.
- No video of the issues reached the session; fixes follow the written report and an audit of
  the theme's own code against captures of the live client published by other themes.

## [1.1.0] — 2026-11-27 — Complete UI Overhaul & Bug Fixes

### Fixed
- **Store, Community, Profile and Wishlist were not themed at all.** Two causes, found in
  Millennium's source: web patches are matched with `std::regex_match` against the *whole* URL
  (the old pattern `https://store\.steampowered\.com` never matched a real page), and
  conditional web CSS is only applied after the option has been saved once. The web layer now
  uses Millennium's global `webkitCSS` / `webkitJS` hooks, and `js/web.js` decides per host and
  per page where the PS5 design applies.
- **Profile / Control Center broken on web pages** (Store, Community, Wishlist…): those pages are
  a native browser view laid over the window, so panels opened under it or were cut off. The
  theme now hides that view while a panel is open (`MainWindowBrowserManager.m_browser.SetVisible`,
  the same way Millennium shows its own panels) and restores it on close.
- Control Center could reach past the window edge in small windows; it is now limited to the
  space below the title bar and scrolls inside.
- Control Center and Game Library close on navigation; reopening never creates a second instance.
- Steam menus (Steam / View / Friends / Games / Help, account, Add a Game, notifications,
  right-click menus) stayed grey: they live in their own windows (`body.ContextMenuPopupBody`)
  that the old `Menu$` patch did not reach. They are now matched by window class.
- Notification toasts and settings / properties dialogs are matched by their window classes
  (`DesktopToastContainer`, `ModalDialogBody`).
- Accent presets now also reach web pages (corrected URL pattern).

### Added
- **PlayStation Store design** for the whole store: floating glass navigation bar with PS5 pills
  (also the React menu strip and its flyouts), big rounded hero carousel, game cards with hover
  lift and focus glow, PS5 pill tabs (New & Trending, Top Sellers…), blue discount badges, PS Store
  product page (title, highlights and screenshot strip, buy panel with blue pill button, wishlist
  / follow buttons, description, system requirements, reviews, DLC), search results, cart and
  account pages, hover cards, pop-ups and drop-downs.
- **Wishlist** as PS5 cards: cover, title, price and discount, Add to Cart as the primary action,
  quiet remove / categories buttons, PS5 search field, sort and filter buttons. All of Steam's
  wishlist actions (sort, filter, search, drag to reorder, remove, add to cart) keep working.
- **Community**: PlayStation Network-style profile (round avatar with glow, level, showcases,
  counts), profile games / achievements / friends / badges / inventory pages, hubs, Workshop,
  Discussions, Guides, Screenshots, Videos, Market and groups as PS5 cards with pill tabs.
- **What's New** shelf as a row of PS5 content cards (rounded, image zoom, glow on hover, date
  chips, two-line titles, game chips). Real Steam events, Steam's own click handling.
  Option: PS5 cards / Hidden.
- **Single profile button**: Steam's account button gives way to the PS5 avatar; its contents
  moved into Control Center → Profile → Account (account details, wallet & purchases, store
  preferences, language, change account; status and profile links were already there).
  Option «Steam account button → Visible» brings it back.
- **Bottom bar** redesigned: Downloads, Add a Game and Friends & Chat as PS5 pills with icons,
  blue animated state and progress line while downloading (live data from
  `SteamClient.Downloads`), online friends badge on Friends & Chat. Steam's own Add a Game menu
  (non-Steam game, activate a product…) and the friends window open as before.
  Option: PS5 / Steam default.
- Friends & chat window restyled for today's Steam markup (status colours, round avatars,
  glass, pill input); Downloads page cards; settings dialogs (sidebar, toggles, drop-downs).
- Tests: 76 automated checks (was 40), including web pages served on the real store /
  community hostnames with the theme injected the way Millennium injects it.

### Changed
- One download listener for the whole theme instead of one per Control Center opening.
- The store keeps Steam's own font (the store measures its text itself; swapping the face clips
  prices and buttons); colours, surfaces, radii, buttons, cards and motion follow the PS5 design
  system shared with the desktop windows.

## [1.0.0] — 2026-11-27 — Initial Release

### Added
- **PS5 Home Screen** on the library home: a row of your recently played games (installed, or the
  whole library), the selected game's hero art as a full-window background with a smooth
  crossfade, its logo, last activity, play time, trophies (achievements) and storage cards, the
  store description, and a **Play** button that launches through `SteamClient.Apps.RunGame`
  (it turns into Stop / Cancel / Install like Steam's own button). Arrow keys switch games,
  Enter plays, double-click opens the game page. Steam's own shelves stay below.
- **Game Library**: full-screen PS5-style grid with *Installed*, *Your Collection* and
  *Recently Played* tabs, search, sorting (recently played, name, play time, size on disk),
  Non-Steam and Hidden filters, portrait covers, hover Play/Install. Pages of 60 cards and
  lazy-loaded images keep it fast with thousands of games.
- **Control Center** (Ctrl+Shift+Space or the controller button): Home, Profile (avatar, name,
  online status switcher, links to profile, games, achievements, friends, badges), Game Base
  (online friends and what they play, opens chats), Notifications, Voice Chat, Music
  (Soundtracks, music player), live Downloads progress, Settings, Power (restart / exit with
  confirmation, change account, go offline, Big Picture).
- **Game hub** on game pages: big hero art, white PS5 Play button, glass play bar, activity
  cards, "About" from the store, your own screenshots plus store screenshots with a lightbox.
- **Top bar**: PS5 text tabs for Store / Library / Community, Game Library, search and Control
  Center buttons, your avatar with status dot and a clock (24 h / 12 h / hidden).
- PS5 look for the **friends & chat** windows, **context menus**, **notification toasts**,
  **settings dialogs**, and — optionally — the **Store**, **Community** and a
  **PlayStation Network-style profile** page.
- Theme options in Millennium: Home Screen on/off, home games, Steam shelves, game list on
  home, 5 accent presets + custom accent in the Colors tab, background (game art / PS5
  waves / black), background blur slider, reduced animations, boot animation, clock, store
  styling, theme language (English / Русский / auto).
- Bundled Inter variable font (OFL), PS5-style boot fade.

### Notes
- Tested against a mock of the Steam client window in Chromium (40 automated checks:
  Home, Library, Control Center, game hub, cleanup). Steam changes its interface often;
  please report anything that looks off in a real client on GitHub Issues.
