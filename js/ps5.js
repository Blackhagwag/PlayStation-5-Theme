/* ==========================================================================
   PlayStation 5 — Millennium theme · runtime for the main Steam window
   --------------------------------------------------------------------------
   Builds the PS5 interface on top of Steam's own:
     · Home Screen      (library home: row of games, art background, Play)
     · Game Library     (full-screen grid: Installed / All, search, sort, filter)
     · Control Center   (profile, friends, notifications, voice, music,
                         downloads, settings, power)
     · Game hub         (Steam app route, media, badges, news, DLC, community)
     · Top bar extras   (Library / Control Center buttons, avatar, clock)
   All data comes from the Steam client itself (window.opener: appStore,
   collectionStore, appDetailsStore, SteamUIStore, SteamClient, FriendStore)
   and from Steam's public store API; every action goes through Steam
   (SteamClient.Apps.RunGame, steam:// URLs, SteamUIStore.Navigate).
   Nothing here edits Steam's files.

   Performance rules followed below:
     · one MutationObserver (on .MainPanel), work batched to one frame
     · a 2 s fallback tick that stops while the window is hidden
     · heavy rebuilds only when a signature of the data changes
     · images lazy-loaded, library grid rendered in pages
     · everything registered is released in destroy() (hot reload safe)
   ========================================================================== */
(() => {
  'use strict';

  if (window.__ps5Theme && typeof window.__ps5Theme.destroy === 'function') {
    try { window.__ps5Theme.destroy(); } catch (e) { /* old instance already gone */ }
  }

  const VERSION = '1.13.0';
  const doc = document;
  let root = doc.documentElement;

  /* ───────────────────────── lifecycle bookkeeping ───────────────────────── */

  const cleanups = [];
  const onCleanup = fn => cleanups.push(fn);
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    onCleanup(() => target.removeEventListener(type, fn, opts));
  };
  const every = (fn, ms) => {
    const id = setInterval(fn, ms);
    onCleanup(() => clearInterval(id));
    return id;
  };

  /* ───────────────────────── Steam access ───────────────────────── */

  // The main window is a popup of Steam's shared JS context: the stores live on window.opener.
  const S = () => {
    try {
      if (window.opener && window.opener.appStore) return window.opener;
    } catch (e) { /* cross-context access refused */ }
    return window.appStore ? window : null;
  };
  const SC = () => {
    const o = S();
    return (o && o.SteamClient) || window.SteamClient || null;
  };
  const friendsApp = () => {
    for (const host of [S(), window]) {
      try { if (host && host.g_FriendsUIApp && host.g_FriendsUIApp.FriendStore) return host.g_FriendsUIApp; } catch (e) { /* none */ }
    }
    return null;
  };
  const safe = (fn, fallback) => { try { const v = fn(); return v === undefined ? fallback : v; } catch (e) { return fallback; } };
  const store = key => safe(() => S()[key], null) || safe(() => window[key], null) || safe(() => window.opener[key], null);
  const historyOf = () => safe(() => store('SteamUIStore').WindowStore.MainWindowInstance.m_history, null) ||
    safe(() => store('tempNavStore').m_history, null) || safe(() => store('SteamUIStore').m_history, null);

  const steamURL = url => {
    try { SC().URL.ExecuteSteamURL(url); return true; } catch (e) { console.warn('[PS5] steam url failed', url, e); return false; }
  };
  const openWeb = url => steamURL('steam://openurl/' + url);
  const navigate = path => {
    try { store('SteamUIStore').Navigate(path); return; } catch (e) { /* older client */ }
    const m = /^\/library\/app\/(\d+)/.exec(path);
    if (m) steamURL('steam://nav/games/details/' + m[1]);
    else steamURL('steam://open/library/view/home');
  };
  const currentPath = () => safe(() => historyOf().location.pathname, '') ||
    safe(() => store('tempNavStore').m_locationPathname, '') ||
    safe(() => store('SteamUIStore').WindowStore.MainWindowInstance.m_locationPathname, '') ||
    (location.hash.startsWith('#/library') ? location.hash.slice(1) : '') ||
    (location.pathname.startsWith('/library') ? location.pathname : '');

  /* ───────────────────────── small helpers ───────────────────────── */

  const cssVar = name => getComputedStyle(root).getPropertyValue(name).trim();
  // Use hex escapes in regex literals. Millennium's selector pass treats raw
  // quote characters as string boundaries and adjacent slashes as comments.
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\x22/g, '&quot;').replace(/\x27/g, '&#39;');
  const h = (tag, cls, html) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const decodeEntities = (() => {
    const ta = doc.createElement('textarea');
    return s => { ta.innerHTML = String(s || '').replace(/<[^>]*>/g, ' '); return ta.value.replace(/\s+/g, ' ').trim(); };
  })();
  const inTextField = () => {
    const a = doc.activeElement;
    return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
  };

  /* ───────────────────────── language ───────────────────────── */

  const STR = {
    en: {
      play: 'Play', stop: 'Stop', cancel: 'Cancel', install: 'Install', details: 'Game hub', more: 'More',
      resume: 'Resume download', update: 'Update', download: 'Download', preload: 'Preload', pause: 'Pause', stopping: 'Stopping…',
      native: 'Steam game page', returnHub: 'Back to game hub', unavailable: 'Open in Steam', close: 'Close', description: 'Read full description',
      playingFriends: 'Friends who play', nowPlaying: n => n + ' playing now', playedFriends: n => n + ' have played',
      news: 'News', media: 'Recordings & screenshots', trading: 'Trading cards', dlc: 'Additional content', community: 'Community content',
      inLibrary: 'In library', coming: 'Coming soon', free: 'Free', level: 'Level', xp: 'XP', missing: n => n + ' cards missing',
      prev: 'Previous', next: 'Next', top: 'Back to top', showMore: 'Show more', spoiler: 'Spoiler', restricted: 'Content hidden by Steam',
      guide: 'Guide', video: 'Video', artwork: 'Artwork', goMedia: 'Open media manager', openSteam: 'View in Steam',
      cloud: ['Unknown', 'Disabled', 'Unknown', 'Up to date', 'Checking', 'Out of sync', 'Uploading', 'Downloading', 'Sync failed', 'Conflict', 'Pending on another device'],
      library: 'Game Library', libraryHint: 'All your games', controlCenter: 'Control Center',
      lastPlayed: 'Last played', never: 'Not played yet', playtime: 'Play time', achievements: 'Trophies',
      storage: 'Storage', installed: 'Installed', notInstalled: 'Not installed', twoWeeks: 'last 2 weeks',
      hours: n => `${n} h`, minutes: n => `${n} min`,
      justNow: 'just now', minutesAgo: n => `${n} min ago`, hoursAgo: n => `${n} h ago`, daysAgo: n => (n === 1 ? 'yesterday' : `${n} days ago`),
      monthsAgo: n => `${n} mo ago`, yearsAgo: n => `${n} y ago`,
      tabInstalled: 'Installed', tabAll: 'Your Collection', tabRecent: 'Recently Played',
      search: 'Search your games', sortRecent: 'Recently played', sortName: 'Name (A–Z)', sortPlaytime: 'Play time', sortSize: 'Size on disk',
      filterGames: 'Steam games', filterShortcuts: 'Non-Steam', filterHidden: 'Hidden', games: n => `${n} games`, empty: 'No games here',
      profile: 'Profile', friends: 'Game Base', notifications: 'Notifications', voice: 'Voice Chat', music: 'Music',
      downloads: 'Downloads', settings: 'Settings', power: 'Power',
      online: 'Online', away: 'Away', busy: 'Busy', invisible: 'Appear offline', offline: 'Offline',
      openFolder: 'Open folder', collection: 'Collection', dynamicCollection: 'Dynamic collection', emptyCollection: 'This collection is empty', collections: 'Collections', steamView: 'Steam view', colAll: 'All', colNonEmpty: 'Non-empty', col10: '10+ games', quickPlay: 'Play',
      viewProfile: 'View profile', myGames: 'Games', myAchievements: 'Achievements', myFriends: 'Friends', badges: 'Badges',
      openFriends: 'Open Friends & Chat', noFriendsOnline: 'No friends online', inGame: 'In game', friendsOnline: n => `${n} online`,
      openNotifications: 'Open notifications', notifHint: 'Gifts, comments, trades and invites from Steam.', communityNotifs: 'Community notifications',
      voiceHint: 'Voice chat lives in Steam Chat: open a friend or a group chat and start a voice channel.', voiceSettings: 'Voice settings', openChat: 'Open Steam Chat',
      soundtracks: 'Soundtracks', musicPlayer: 'Music player', musicHint: 'Your Steam soundtracks.',
      noDownloads: 'No active downloads', openDownloads: 'Open Downloads', paused: 'Paused', remaining: 'left',
      steamSettings: 'Steam Settings', steamSettingsHint: 'Account, storage, interface, in-game, controller…', bigPicture: 'Big Picture Mode',
      restart: 'Restart Steam', exit: 'Exit Steam', changeUser: 'Change account', goOffline: 'Go offline', confirm: 'Press again to confirm',
      launching: name => `Starting ${name}…`, screenshots: 'Screenshots', about: 'About', loading: 'Loading…',
      keysHint: 'Ctrl+Shift+Space Control Center · Ctrl+Shift+L Game Library',
      storePage: 'Store page', communityHub: 'Community hub', controllerLayout: 'Controller layout', desktopShortcut: 'Create desktop shortcut',
      properties: 'Properties', uninstall: 'Uninstall', shortcutDone: 'Desktop shortcut created', walletBalance: 'Wallet',
      account: 'Account', accountDetails: 'Account details', wallet: 'Wallet & purchases', storePrefs: 'Store preferences', language: 'Language',
    },
    ru: {
      play: 'Играть', stop: 'Остановить', cancel: 'Отмена', install: 'Установить', details: 'Центр игры', more: 'Ещё',
      resume: 'Продолжить загрузку', update: 'Обновить', download: 'Скачать', preload: 'Предзагрузить', pause: 'Приостановить', stopping: 'Остановка…',
      native: 'Страница игры Steam', returnHub: 'В центр игры', unavailable: 'Открыть в Steam', close: 'Закрыть', description: 'Полное описание',
      playingFriends: 'Играющие друзья', nowPlaying: n => 'Сейчас играют: ' + n, playedFriends: n => 'Играли: ' + n,
      news: 'Новости', media: 'Записи и скриншоты', trading: 'Коллекционные карточки', dlc: 'Дополнительный контент', community: 'Контент сообщества',
      inLibrary: 'В библиотеке', coming: 'Скоро выйдет', free: 'Бесплатно', level: 'Уровень', xp: 'ед. опыта', missing: n => 'Не хватает карточек: ' + n,
      prev: 'Назад', next: 'Вперёд', top: 'Наверх', showMore: 'Показать ещё', spoiler: 'Спойлер', restricted: 'Контент скрыт Steam',
      guide: 'Руководство', video: 'Видео', artwork: 'Иллюстрация', goMedia: 'Открыть менеджер записей и скриншотов', openSteam: 'Открыть в Steam',
      cloud: ['Неизвестно', 'Отключено', 'Неизвестно', 'Синхронизировано', 'Проверка', 'Не синхронизировано', 'Отправка', 'Загрузка', 'Ошибка синхронизации', 'Конфликт', 'Ожидается другое устройство'],
      library: 'Библиотека игр', libraryHint: 'Все ваши игры', controlCenter: 'Центр управления',
      lastPlayed: 'Последний запуск', never: 'Ещё не запускалась', playtime: 'Время в игре', achievements: 'Достижения',
      storage: 'Память', installed: 'Установлена', notInstalled: 'Не установлена', twoWeeks: 'за 2 недели',
      hours: n => `${n} ч`, minutes: n => `${n} мин`,
      justNow: 'только что', minutesAgo: n => `${n} мин назад`, hoursAgo: n => `${n} ч назад`, daysAgo: n => (n === 1 ? 'вчера' : `${n} дн. назад`),
      monthsAgo: n => `${n} мес. назад`, yearsAgo: n => `${n} г. назад`,
      tabInstalled: 'Установленные', tabAll: 'Ваша коллекция', tabRecent: 'Недавние',
      search: 'Поиск по играм', sortRecent: 'Недавно запущенные', sortName: 'Название (А–Я)', sortPlaytime: 'Время в игре', sortSize: 'Размер на диске',
      filterGames: 'Игры Steam', filterShortcuts: 'Сторонние', filterHidden: 'Скрытые', games: n => `Игр: ${n}`, empty: 'Здесь пусто',
      profile: 'Профиль', friends: 'Друзья', notifications: 'Уведомления', voice: 'Голосовой чат', music: 'Музыка',
      downloads: 'Загрузки', settings: 'Настройки', power: 'Питание',
      online: 'В сети', away: 'Нет на месте', busy: 'Не беспокоить', invisible: 'Невидимка', offline: 'Не в сети',
      openFolder: 'Открыть папку', collection: 'Коллекция', dynamicCollection: 'Динамическая коллекция', emptyCollection: 'В этой коллекции пока пусто', collections: 'Коллекции', steamView: 'Вид Steam', colAll: 'Все', colNonEmpty: 'Непустые', col10: '10+ игр', quickPlay: 'Играть',
      viewProfile: 'Открыть профиль', myGames: 'Игры', myAchievements: 'Достижения', myFriends: 'Друзья', badges: 'Значки',
      openFriends: 'Открыть друзей и чат', noFriendsOnline: 'Никого нет в сети', inGame: 'В игре', friendsOnline: n => `В сети: ${n}`,
      openNotifications: 'Открыть уведомления', notifHint: 'Подарки, комментарии, обмены и приглашения Steam.', communityNotifs: 'Уведомления сообщества',
      voiceHint: 'Голосовой чат — в чате Steam: откройте чат с другом или группой и начните голосовой канал.', voiceSettings: 'Настройки голоса', openChat: 'Открыть чат Steam',
      soundtracks: 'Саундтреки', musicPlayer: 'Музыкальный плеер', musicHint: 'Ваши саундтреки Steam.',
      noDownloads: 'Нет активных загрузок', openDownloads: 'Открыть загрузки', paused: 'Пауза', remaining: 'осталось',
      steamSettings: 'Настройки Steam', steamSettingsHint: 'Аккаунт, хранилище, интерфейс, в игре, контроллер…', bigPicture: 'Режим Big Picture',
      restart: 'Перезапустить Steam', exit: 'Выйти из Steam', changeUser: 'Сменить аккаунт', goOffline: 'Перейти в офлайн', confirm: 'Нажмите ещё раз для подтверждения',
      launching: name => `Запуск: ${name}…`, screenshots: 'Скриншоты', about: 'Об игре', loading: 'Загрузка…',
      keysHint: 'Ctrl+Shift+Space Центр управления · Ctrl+Shift+L Библиотека',
      storePage: 'Страница в магазине', communityHub: 'Центр сообщества', controllerLayout: 'Раскладка контроллера', desktopShortcut: 'Ярлык на рабочем столе',
      properties: 'Свойства', uninstall: 'Удалить', shortcutDone: 'Ярлык создан', walletBalance: 'Кошелёк',
      account: 'Аккаунт', accountDetails: 'Об аккаунте', wallet: 'Кошелёк и покупки', storePrefs: 'Настройки магазина', language: 'Язык',
    },
  };
  const lang = () => {
    const forced = cssVar('--ps5-lang');
    if (forced === 'ru' || forced === 'en') return forced;
    const sys = (navigator.language || 'en').toLowerCase();
    return /^(ru|uk|be|kk)/.test(sys) ? 'ru' : 'en';
  };
  const T = () => STR[lang()];

  // Millennium uses English condition keys as persisted identifiers. Translate
  // text nodes only inside our own editor. Never replace controls or their values.
  const editorText = new Map([
    ['Home Screen','Главный экран'],['Layout','Расположение'],['Home games','Игры на главном экране'],
    ['Home icons','Обложки игр'],['Game list on Home','Список игр слева'],['Home art blur','Размытие фона'],
    ['Steam shelves','Полки Steam'],['Steam shelves under Home','Полки под главным экраном'],
    ["What's New",'Что нового'],['Look','Оформление'],['Colours','Цвета'],['Accent color','Цвет акцента'],
    ['Background','Фон'],['Motion','Движение'],['Animations','Анимации'],['Boot animation','Анимация запуска'],
    ['Bars','Панели'],['Top bar','Верхняя панель'],['Clock','Часы'],['Steam account button','Кнопка аккаунта Steam'],
    ['Privacy blur','Скрывать баланс'],['Steam news button','Кнопка новостей Steam'],['Bottom bar','Нижняя панель'],
    ['Friends','Друзья'],['Friends list','Список друзей'],['Offline friends','Друзья не в сети'],
    ['Store & Web','Магазин и сайты'],['Store and Community','Магазин и сообщество'],
    ['Theme language','Язык темы'],['Language','Язык'],['Auto','Автоматически'],
    ['Steam default','Стандартный вид Steam'],['Recently played (installed)','Недавние из установленных'],
    ['Recently played (whole library)','Недавние из всей библиотеки'],['Vertical art','Вертикальные'],
    ['Wide art','Широкие'],['Hidden on Home and game pages','Скрывать на главной и в играх'],
    ['Hidden on Home only','Скрывать только на главной'],['Always visible','Всегда показывать'],
    ['Show','Показывать'],['Hide','Скрывать'],['Hidden','Скрыто'],['Visible','Видно'],['PS5 cards','Карточки PS5'],
    ['Colors tab','Вкладка цветов'],['Game art','Обложка игры'],['Pure black','Чёрный'],['PS5 ambient waves','Волны PS5'],
    ['Full','Все'],['Reduced','Минимум'],['On','Вкл.'],['Off','Выкл.'],['24-hour','24 часа'],['12-hour','12 часов'],
    ['Hidden (PS5 profile)','Скрыто (профиль PS5)'],['List','Список'],['Faces','Аватары'],['PS5 style','Стиль PS5'],
    ['Default: 10px','По умолчанию 10 пикселей'],
    ["The PS5 Home Screen on top of the library home: your recently played games in a row, the selected game's art behind everything, Play, the \"…\" game menu and activity cards. Steam's own shelves stay below it.","Недавние игры, фон выбранной игры, запуск и карточки над полками Steam."],
    ["Which games fill the row: what is installed on this PC, or everything in your library.","Показывать установленные игры или всю библиотеку."],
    ["Show full vertical Steam covers (600×900). Wide art fits the landscape capsule inside each tile.","Полные вертикальные обложки Steam (600×900). В режиме широких обложек карточка вмещает всё горизонтальное изображение."],
    ["Steam's game list on the left. PS5 mode hides it on the Home Screen and on game pages, so a game opens as one full page; the Game Library (grid button or Ctrl+Shift+L) lists every game.","Список игр слева можно скрыть. Вся библиотека открывается кнопкой с сеткой или сочетанием Ctrl+Shift+L."],
    ["How soft the selected game's art behind the Home Screen is. A light blur keeps it recognisable and the text easy to read; 0 is sharp.","Степень размытия фона игры. При нуле изображение остаётся чётким."],
    ["Steam's own shelves (recent games, your collections) under the PS5 Home Screen.","Показывать недавние игры и коллекции Steam под главным экраном PS5."],
    ["Steam's What's New shelf as PS5 content cards, or hidden.","Показывать новости в виде карточек PS5 или скрыть их."],
    ["Highlight colour for buttons, focus, discounts and progress bars, in every window and on Steam's web pages. \"Colors tab\" uses the Accent from this theme's Colors tab.","Цвет кнопок, выделения, скидок и индикаторов прогресса. Свой цвет можно задать на вкладке цветов."],
    ["What sits behind the glass in the main window when no game art is shown.","Фон главного окна, когда обложка игры не отображается."],
    ["Full: PS5 motion for cards, panels, menus and the background. Reduced: near-instant, for slower PCs.","Полные анимации PS5 или ускоренные переходы для слабых компьютеров."],
    ["The short PS5-style fade when the Steam window opens.","Плавное появление окна при запуске Steam."],
    ["The clock in the top-right corner, as on the PS5.","Формат часов в правом верхнем углу."],
    ["Steam's own account button. Hidden: the PS5 avatar is the single profile button — status, wallet, account details, store preferences and change account are in its panel (Control Center → Profile).","Когда кнопка скрыта, аккаунт и кошелёк доступны через аватар PS5."],
    ["Blurs your wallet balance (in the PS5 profile panel and in Steam's account button) until you hover it — for streams and screenshots.","Скрывать баланс до наведения мыши. Удобно для трансляций и снимков экрана."],
    ["Steam's news (megaphone) button in the top bar.","Отображение кнопки с мегафоном на верхней панели."],
    ["Add a Game, Downloads (with live progress) and Friends & Chat as compact PS5 capsules, or Steam's own look.","Оформление кнопок добавления игры, загрузок и чата."],
    ["The Offline group of the friends list: Steam's rows, or a grid of round faces (the name shows on hover).","Показывать друзей не в сети списком или сеткой аватаров."],
    ["PS5 design for the Store (home, game pages with the PS Store header, search, wishlist grid), Workshop, discussions and the rest of the Community. User profiles always stay as Steam draws them. Steam default leaves every web page untouched.","Вид магазина, поиска, списка желаемого, мастерской и сообщества. Профили сохраняют стандартный вид Steam."],
    ["Language of the text the theme draws itself (Home Screen, Control Center, Game Library, store panels). Auto follows your system.","Язык интерфейса PS5 и подписей в редакторе темы. Автоматический режим использует язык системы."],
  ]);
  const originals = new Map();
  function localizeEditor(restore = false) {
    const editor = !restore && doc.querySelector('.MillenniumDesktopSidebar_Editor[data-theme-name="PlayStation 5"]');
    const ru = editor && lang() === 'ru';
    for (const [n, original] of originals) {
      if (ru && editor.contains(n) && n.data === original.translated) continue;
      if (n.data === original.translated) n.data = original.source;
      originals.delete(n);
    }
    if (!ru) return;
    const walker = doc.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) {
      const key = n.data.trim();
      if (!editorText.has(key) || originals.has(n) || n.parentElement.closest('input,textarea,option,script,style')) continue;
      const translated = n.data.replace(key, editorText.get(key));
      originals.set(n, { source: n.data, translated });
      n.data = translated;
    }
  }
  onCleanup(() => localizeEditor(true));

  /* ───────────────────────── formatting ───────────────────────── */

  const fmtPlaytime = min => {
    min = Number(min) || 0;
    if (min < 60) return T().minutes(min);
    const hrs = min / 60;
    return T().hours(hrs < 10 ? Math.round(hrs * 10) / 10 : Math.round(hrs));
  };
  const fmtAgo = unix => {
    if (!unix) return T().never;
    const s = Math.max(0, Date.now() / 1000 - unix);
    if (s < 90) return T().justNow;
    if (s < 3600) return T().minutesAgo(Math.round(s / 60));
    if (s < 86400) return T().hoursAgo(Math.round(s / 3600));
    if (s < 86400 * 31) return T().daysAgo(Math.round(s / 86400));
    if (s < 86400 * 365) return T().monthsAgo(Math.round(s / (86400 * 30)));
    return T().yearsAgo(Math.round(s / (86400 * 365)));
  };
  const fmtBytes = b => {
    b = Number(b) || 0;
    if (b <= 0) return '—';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
    return `${b < 10 && i > 2 ? b.toFixed(1) : Math.round(b)} ${u[i]}`;
  };
  const fmtTime = secs => {
    secs = Math.max(0, Math.round(Number(secs) || 0));
    const hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
    return hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
  };

  /* ───────────────────────── library data ───────────────────────── */

  const SHORTCUT = 1073741824;
  // v1.13.0: demos (app type 8) are games too — they got Steam's own page instead of the PS5 hub
  const DEMO = 8;
  const isGame = a => a && (a.app_type === 1 || a.app_type === DEMO || a.app_type === SHORTCUT);
  // a demo without its own artwork borrows the full game's (actions still use the demo's AppID)
  const parentOf = a => a && a.app_type === DEMO ? Number(a.optional_parent_app_id || a.parent_appid || a.m_unParentAppID || 0) || 0 : 0;
  const isInstalled = a => {
    try {
      if (a.per_client_data && [...a.per_client_data].some(c => c && c.installed)) return true;
    } catch (e) { /* fall through */ }
    return !!(a && a.installed);
  };
  const sizeOnDisk = a => Number(safe(() => a.size_on_disk, 0)) || 0;
  const isHidden = (o, id) => safe(() => !!o.collectionStore.BIsHidden(id), false);
  const gameIdOf = a => String(safe(() => a.GetGameID(), '') || (a && (a.gameid || a.m_gameid || a.appid)) || '');
  const appById = id => safe(() => store('appStore').GetAppOverviewByAppID(Number(id)), null);

  // allApps is walked at most once every 3 s; everything else reads this cache.
  let appsCache = { at: 0, len: -1, list: [] };
  const allGames = () => {
    const o = S();
    if (!o) return [];
    const apps = safe(() => o.appStore.allApps, []) || [];
    const now = Date.now();
    if (apps.length === appsCache.len && now - appsCache.at < 3000) return appsCache.list;
    const list = [];
    for (const a of apps) {
      if (!isGame(a) || a.visible_in_game_list === false) continue;
      list.push(a);
    }
    appsCache = { at: now, len: apps.length, list };
    return list;
  };

  // Steam's per-client display status. Never run a game as fallback for a failed stop.
  const clientData = app => safe(() => app.local_per_client_data || app.selected_per_client_data, null) || app;
  const playState = app => {
    if (safe(() => app.BIsAppBlocked(), false)) return 'unavailable';
    const d = clientData(app);
    const status = Number(d.display_status ?? app.display_status);
    switch (status) {
      case 1: return 'cancel';
      case 4: return 'stop';
      case 36: return 'stopping';
      case 6: case 7: return 'pause';
      case 18: case 22: case 38: case 39: return 'resume';
      case 19: case 20: case 21: return 'update';
      case 23: case 24: case 25: return 'download';
      case 9: return 'install';
      case 10: return 'preload';
      case 2: case 3: case 5: case 13: case 17: case 27: case 29: case 30: case 31: case 32: case 33: return 'unavailable';
    }
    if (d.update_paused || d.download_paused) return 'resume';
    if (d.update_required || app.update_required) return 'update';
    return isInstalled(app) || app.app_type === SHORTCUT ? 'play' : 'install';
  };
  const playIcon = state => ({
    stop: 'stop', stopping: 'stop', cancel: 'cross', install: 'install', download: 'install',
    preload: 'install', resume: 'download', pause: 'pause', update: 'reload', unavailable: 'link',
  })[state] || 'play';

  const snack = (() => {
    let node = null, timer = 0;
    onCleanup(() => { clearTimeout(timer); if (node) node.remove(); node = null; });
    return text => {
      if (!node) { node = h('div', '', ''); node.id = 'ps5-snack'; doc.body.appendChild(node); }
      node.textContent = text;
      node.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(() => node && node.classList.remove('on'), 2600);
    };
  })();

  const runAction = (app, state) => {
    if (!app || state === 'stopping') return;
    const sc = SC(), id = gameIdOf(app);
    const fallback = () => {
      if (state === 'install' || state === 'preload') steamURL('steam://install/' + app.appid);
      else if (state === 'play') steamURL('steam://rungameid/' + id);
      else if (['update', 'resume', 'download', 'pause'].includes(state)) steamURL('steam://open/downloads');
      else Details.native(app.appid);
    };
    try {
      const client = clientData(app).clientid ?? '0';
      let result;
      if (state === 'stop') result = sc.Apps.TerminateApp(id, false);
      else if (state === 'cancel') result = sc.Apps.CancelLaunch(id);
      else if (state === 'pause') result = sc.Downloads.PauseAppUpdate(app.appid, client);
      else if (state === 'resume' || state === 'update' || state === 'download') result = sc.Downloads.ResumeAppUpdate(app.appid, client);
      else if (state === 'play') { result = sc.Apps.RunGame(id, '', -1, 100); snack(T().launching(app.display_name)); }
      else { fallback(); return; }
      if (result && typeof result.catch === 'function') result.catch(fallback);
    } catch (e) { fallback(); }
  };

  /* ───────────────────────── selected app data and lifecycle ───────────────────────── */

  const reduced = () => cssVar('--ps5-motion') === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior = () => reduced() ? 'auto' : 'smooth';
  const put = (map, key, value, limit = 96) => {
    map.delete(key);
    map.set(key, value);
    if (map.size > limit) map.delete(map.keys().next().value);
    return value;
  };
  const isStoreApp = app => app && app.app_type !== SHORTCUT && app.appid > 0 && app.appid < SHORTCUT;
  const setting = name => {
    const settings = store('settingsStore');
    const value = safe(() => settings.GetClientSetting(name), null);
    return (Array.isArray(value) ? value[0] : value) ?? safe(() => settings.clientSettings[name], undefined);
  };
  const detailsOf = id => safe(() => store('appDetailsStore').GetAppDetails(id), null) ||
    safe(() => store('appDetailsStore').GetAppData(id).details, null);
  const later = (signal, ms, fn) => {
    if (signal.aborted) return;
    const clear = () => clearTimeout(id);
    const id = setTimeout(() => {
      signal.removeEventListener('abort', clear);
      if (!signal.aborted) fn();
    }, ms);
    signal.addEventListener('abort', clear, { once: true });
  };

  // Bound work even when the Steam bridge itself has no abort support. Aborting a selection
  // removes its queue entries, cancels fetches and prevents any late bridge result from painting.
  const request = (() => {
    const queue = [];
    let active = 0, disposed = false;
    const pump = () => {
      if (disposed || doc.hidden) return;
      while (active < 4 && queue.length) {
        const job = queue.shift();
        job.signal.removeEventListener('abort', job.drop);
        if (job.signal.aborted) { job.resolve(null); continue; }
        active++;
        const ctl = new AbortController(), abort = () => ctl.abort();
        job.signal.addEventListener('abort', abort, { once: true });
        let timer;
        Promise.race([
          Promise.resolve().then(() => ctl.signal.aborted ? null : job.fn(ctl.signal)),
          new Promise(resolve => { timer = setTimeout(() => { ctl.abort(); resolve(null); }, 9000); }),
        ]).then(value => job.resolve(ctl.signal.aborted ? null : value), () => job.resolve(null)).finally(() => {
          clearTimeout(timer);
          job.signal.removeEventListener('abort', abort);
          active--;
          pump();
        });
      }
    };
    listen(doc, 'visibilitychange', pump);
    onCleanup(() => { disposed = true; for (const job of queue.splice(0)) job.drop(); });
    return (signal, fn) => new Promise(resolve => {
      if (signal.aborted || disposed) { resolve(null); return; }
      const job = { signal, fn, resolve, drop: () => {
        const index = queue.indexOf(job);
        if (index >= 0) queue.splice(index, 1);
        resolve(null);
      } };
      signal.addEventListener('abort', job.drop, { once: true });
      queue.push(job);
      pump();
    });
  })();

  const dataCache = new Map();
  const cached = async (key, signal, fn, ttl = 300000) => {
    const entry = dataCache.get(key);
    if (entry && entry.until > Date.now()) return entry.value;
    const value = await request(signal, fn);
    if (!signal.aborted && value != null) put(dataCache, key, { until: Date.now() + ttl, value }, 144);
    return value;
  };
  const fetchJSON = async (url, signal, credentials = 'omit') => {
    const res = await fetch(url, { signal, credentials, referrerPolicy: 'no-referrer' });
    return res.ok === false ? null : res.json();
  };
  const language = () => lang() === 'ru' ? 'russian' : 'english';
  const localDate = unix => new Date(Number(unix) * 1000).toLocaleDateString(lang() === 'ru' ? 'ru-RU' : 'en-US',
    { day: 'numeric', month: 'long', year: 'numeric' });
  const picture = src => {
    if (typeof src !== 'string' || !src) return '';
    const url = safe(() => new URL(src, location.href), null);
    if (!url || url.username || url.password) return '';
    return url.protocol === 'https:' || url.origin === location.origin && url.protocol === 'http:' ? url.href : '';
  };
  const plain = s => decodeEntities(String(s || '').replace(/\[(?:\/?)(?:h[123]|b|i|u|url|list|img|quote|p|br|\*)(?:=[^\]]*)?\]/gi, ' '));
  const textIn = (el, value) => { if (el.textContent !== String(value)) el.textContent = value; };
  const htmlIn = (el, html) => {
    if (el._ps5Markup !== html) { el.innerHTML = html; el._ps5Markup = html; }
  };

  /* ───────────────────────── artwork ───────────────────────── */

  const CDN = id => `https://shared.steamstatic.com/store_item_assets/steam/apps/${id}`;
  const listFrom = (o, fn, app) => safe(() => { const v = o[fn](app); return Array.isArray(v) ? v : v ? [v] : []; }, []);
  const detailsArt = (fn, key, app) => safe(() => { const l = store('appDetailsStore')[fn](app)[key]; return Array.isArray(l) ? l.filter(Boolean) : []; }, []);
  const uniq = l => [...new Set(l.filter(Boolean))];

  const artVersion = app => [app.appid, app.rt_custom_image_mtime, app.custom_images_found,
    app.local_cache_version, app.rt_store_asset_mtime].join(':');
  const artFor = (app, coverOnly = false) => {
    const o = store('appStore');
    const id = app.appid;
    const custom = fn => listFrom(o, fn, app);
    const details = store('appDetailsStore');
    const hero = !coverOnly && safe(() => details.GetHeroImage(app));
    const parent = parentOf(app);
    const fromParent = kind => parent ? (kind === 'portrait' ? [`/assets/${parent}/library_600x900.jpg`, `${CDN(parent)}/library_600x900.jpg`]
      : kind === 'landscape' ? [`/assets/${parent}/header.jpg`, `${CDN(parent)}/header.jpg`]
      : kind === 'hero' ? [`/assets/${parent}/library_hero.jpg`, `${CDN(parent)}/library_hero.jpg`]
      : [`/assets/${parent}/logo.png`, `${CDN(parent)}/logo.png`]) : [];
    const art = {
      portrait: uniq([...custom('GetCustomVerticalCapsuleURLs'), ...listFrom(o, 'GetCachedVerticalCapsuleURL', app),
        ...listFrom(o, 'GetVerticalCapsuleURLForApp', app), `/assets/${id}/library_600x900.jpg`,
        ...listFrom(o, 'GetPregeneratedVerticalCapsuleForApp', app), isStoreApp(app) && `${CDN(id)}/library_600x900.jpg`]),
      landscape: uniq([...custom('GetCustomLandcapeImageURLs'), ...listFrom(o, 'GetCachedLandscapeImageURL', app), ...listFrom(o, 'GetLandscapeImageURLForApp', app),
        ...listFrom(details, 'GetHeaderImages', app),
        `/assets/${id}/header.jpg`, `${CDN(id)}/header.jpg`]),
      hero: coverOnly ? [] : uniq([...custom('GetCustomHeroImageURLs'), typeof hero === 'string' ? hero : hero?.strHeroURL,
        ...detailsArt('GetHeroImages', 'rgHeroImages', app), safe(() => detailsOf(id).libraryAssets.strHeroURL, ''),
        `/assets/${id}/library_hero.jpg`, isStoreApp(app) && `${CDN(id)}/library_hero.jpg`]),
      logo: coverOnly ? [] : uniq([...custom('GetCustomLogoImageURLs'), ...detailsArt('GetLogoImages', 'rgLogoImages', app),
        `/assets/${id}/logo.png`, `${CDN(id)}/logo.png`]),
      icon: uniq([safe(() => app.icon_data ? `data:image/${app.icon_data_format || 'jpeg'};base64,${app.icon_data}` : '', ''),
        safe(() => app.icon_hash ? `/assets/${id}/${app.icon_hash}.jpg` : '', ''),
        safe(() => app.icon_hash ? `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${id}/${app.icon_hash}.jpg` : '', '')]),
    };
    if (parent) for (const k of ['portrait', 'landscape', 'hero', 'logo']) if (!(coverOnly && (k === 'hero' || k === 'logo'))) art[k] = uniq([...art[k], ...fromParent(k)]);
    return art;
  };

  // point an <img> at the first candidate that decodes; `none` runs when none does
  const chain = (img, urls, none) => {
    let i = 0;
    const next = () => {
      if (i >= urls.length) { img.onerror = null; if (none) none(); return; }
      img.src = urls[i++];
    };
    img.onerror = next;
    next();
  };
  // v1.8.3: many Steam logos carry wide transparent margins (GTA VI: a broad empty strip on the
  // left), which pushed the visible logo away from the text under it. Find the opaque bounds on a
  // small canvas and crop the <img> to them with object-view-box (Chromium): the image's natural
  // size becomes the cropped area, so max-width / max-height and the left-bottom alignment keep
  // working. Pixels of a cross-origin picture can only be read with CORS: then a CORS copy is
  // measured instead, and if that is refused the logo simply stays as it is.
  const VIEWBOX = !!(window.CSS && CSS.supports && CSS.supports('object-view-box', 'inset(0px)'));
  const trimCache = new Map();
  const opaqueInset = im => {
    const w = im.naturalWidth, h = im.naturalHeight;
    if (!w || !h) return null;
    const k = Math.min(1, 256 / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    const cv = doc.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(im, 0, 0, cw, ch);
    const px = cx.getImageData(0, 0, cw, ch).data;   // throws on a tainted (cross-origin) canvas
    let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (px[(y * cw + x) * 4 + 3] > 12) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return null;   // fully transparent: leave it
    const sx = w / cw, sy = h / ch;
    const t = Math.max(0, Math.floor(y0 * sy) - 1), l = Math.max(0, Math.floor(x0 * sx) - 1);
    const b = Math.max(0, h - Math.ceil((y1 + 1) * sy) - 1), r = Math.max(0, w - Math.ceil((x1 + 1) * sx) - 1);
    if (t + b < h * 0.02 && l + r < w * 0.02) return '';   // nothing worth trimming
    return `inset(${t}px ${r}px ${b}px ${l}px)`;
  };
  const trimLogo = img => {
    img.style.removeProperty('object-view-box');
    if (!VIEWBOX || !img.naturalWidth) return;
    const src = img.currentSrc || img.src;
    const apply = v => { if ((img.currentSrc || img.src) === src && v) img.style.setProperty('object-view-box', v); };
    if (trimCache.has(src)) { apply(trimCache.get(src)); return; }
    try {
      const v = opaqueInset(img);
      put(trimCache, src, v || '');
      apply(v);
    } catch (e) {
      // cross-origin without CORS on the shown copy: measure a CORS copy instead
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => { let v = ''; try { v = opaqueInset(probe) || ''; } catch (err) { v = ''; } put(trimCache, src, v); apply(v); };
      probe.onerror = () => put(trimCache, src, '');
      probe.src = src;
    }
  };

  /* ───────────────────────── cover light ───────────────────────── */

  const lightCache = new Map(), coverCache = new Map();
  const sampleCover = img => {
    const cv = doc.createElement('canvas');
    cv.width = 28; cv.height = 42;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const px = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const bins = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3];
      const hi = Math.max(r, g, b), lo = Math.min(r, g, b), range = hi - lo;
      if (a < 160 || hi < 46 || lo > 218 || range < 19) continue;
      const hue = hi === r ? (g - b) / range : hi === g ? 2 + (b - r) / range : 4 + (r - g) / range;
      const index = Math.round((hue + 6) * 4) % 24;
      // Saturated artwork should count more than neutral walls and white titles.
      const w = Math.pow(range / hi, 1.55) * Math.pow(hi / 255, 1.35) * a / 255;
      const bin = bins[index];
      bin[0] += w; bin[1] += r * w; bin[2] += g * w; bin[3] += b * w;
    }
    let best = 0, rgb = '';
    bins.forEach((bin, i) => {
      const left = bins[(i + 23) % 24], right = bins[(i + 1) % 24];
      const sum = j => bin[j] + (left[j] + right[j]) * 0.55;
      const score = sum(0);
      if (score < 1.5 || score <= best) return;
      best = score;
      const channels = [1, 2, 3].map(j => sum(j) / score);
      const gain = Math.min(2.1, 244 / Math.max(...channels));
      rgb = channels.map(c => Math.round(Math.min(255, c * gain + 5))).join(' ');
    });
    return rgb;
  };

  const Cover = (() => {
    const queue = new Map();
    let scheduled = 0;
    const schedule = () => {
      if (scheduled || doc.hidden || !queue.size) return;
      scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        if (doc.hidden) return;
        for (const [img, run] of queue) {
          queue.delete(img);
          if (img.isConnected && img.naturalWidth) { run(); break; }
        }
        schedule();
      });
    };
    listen(doc, 'visibilitychange', schedule);
    onCleanup(() => { queue.clear(); cancelAnimationFrame(scheduled); });
    const light = (tile, img, a) => {
      const src = img.currentSrc || img.src;
      const k = artVersion(a) + '|' + src;
      const apply = rgb => {
        if (!img.isConnected || (img.currentSrc || img.src) !== src) return;
        if (rgb) tile.style.setProperty('--ps5-light', rgb);
        else {
          // Tainted canvas or achromatic cover: let Chromium blur the original texture.
          tile.style.setProperty('--ps5-reflection', `url("${src.replace(/\x22/g, '%22')}")`);
          tile.classList.add('ps5-reflect');
        }
      };
      if (lightCache.has(k)) { apply(lightCache.get(k)); return; }
      queue.set(img, () => {
        if (!lightCache.has(k)) put(lightCache, k, safe(() => sampleCover(img), ''), 320);
        apply(lightCache.get(k));
      });
      schedule();
    };
    const load = (tile, a, wide = false, glow = true) => {
      const img = tile.querySelector('img');
      const art = artFor(a, true);
      const urls = wide ? [...art.landscape, ...art.portrait] : [...art.portrait, ...art.landscape];
      const k = artVersion(a) + '|' + urls[0] + '|' + wide;
      img.onload = () => {
        put(coverCache, k, img.getAttribute('src'), 400);
        tile.classList.add('loaded');
        if (glow) light(tile, img, a);
      };
      chain(img, uniq([coverCache.get(k), ...urls, ...art.icon]), () => {
        img.remove(); tile.classList.add('noart');
      });
    };
    return { load };
  })();

  /* ───────────────────────── descriptions and Steam events ───────────────────────── */

  const descriptionFor = async (app, signal) => {
    const id = app.appid, key = 'desc:' + lang() + ':' + id;
    const bridge = store('appDetailsStore'), loc = language();
    const normalize = d => {
      if (!d) return null;
      const full = plain(d.strFullDescription || d.about_the_game || d.detailed_description);
      const short = plain(d.strSnippet || d.short_description) || full;
      return short ? { short, full: full || short } : null;
    };
    const clientLang = safe(() => store('LocalizationManager').m_strLanguage, '') ||
      setting('language') || safe(() => store('SteamUIStore').language, '') || doc.documentElement.lang;
    const nativeLanguage = !clientLang || [loc, lang(), lang() === 'ru' ? 'ru-RU' : 'en-US'].includes(clientLang);
    const read = () => normalize(safe(() => bridge.GetAppData(id).descriptionsData, null));
    const cachedNative = nativeLanguage && read();
    if (cachedNative) return cachedNative;
    if (!isStoreApp(app)) return read();
    return cached(key, signal, async inner => {
      let local = null;
      if (nativeLanguage && bridge) {
        local = normalize(await safe(() => bridge.GetDescriptions(id), null));
        if (local) return local;
        // GetDescriptions starts a cache lookup and may initially return null.
        for (const delay of [100, 200, 350]) {
          if (inner.aborted) return null;
          await new Promise(resolve => setTimeout(resolve, delay));
          local = read();
          if (local) return local;
        }
      }
      if (inner.aborted || setting('library_low_bandwidth_mode')) return null;
      const json = await fetchJSON(`https://store.steampowered.com/api/appdetails?appids=${id}&l=${loc}&filters=basic`, inner);
      const d = json && json[id];
      return d && d.success ? normalize(d.data) : null;
    }, 1800000);
  };

  const achievementsOf = app => {
    const cache = store('appAchievementProgressCache');
    const d = detailsOf(app.appid)?.achievements;
    const entry = safe(() => cache.m_achievementProgress.mapCache.get(app.appid), null);
    const total = Number(entry?.total ?? d?.nTotal ?? d?.total);
    const unlocked = Number(entry?.unlocked ?? d?.nAchieved ?? d?.nUnlocked ?? d?.unlocked);
    if (!(total > 0) || !Number.isFinite(unlocked) || unlocked < 0 || unlocked > total) return null;
    return { total, unlocked, percent: unlocked === total ? 100 : Math.min(99, Math.round(100 * unlocked / total)) };
  };

  const appEvents = async (id, signal, count) => {
    const langID = lang() === 'ru' ? 8 : 0;
    const partner = store('partnerEventStore'), library = store('libraryEventStore');
    const key = 'events:' + langID + ':' + id + ':';
    const normalize = events => {
      const seen = new Set(), out = [];
      for (const e of events || []) {
        if (!e || Number(e.appid ?? e.appID ?? safe(() => e.GetAppIDOrReferenceAppID(), 0)) !== id) continue;
        if (safe(() => e.BIsVisibleEvent(), true) === false || safe(() => e.BIsUnlistedEvent(), false)) continue;
        const gid = String(e.GID || e.gid || '');
        const announcement = String(e.announcement_gid || e.AnnouncementGID || '');
        const date = Number(safe(() => e.GetStartTimeAndDateUnixSeconds(), 0) || e.startTime || e.date);
        const title = plain(safe(() => e.GetNameWithFallback(langID), '') || e.title || e.strName);
        const url = /^\d+$/.test(gid) && gid !== '0' && !e.bOldAnnouncement
          ? `https://store.steampowered.com/news/app/${id}/view/${gid}`
          : /^\d+$/.test(announcement) && announcement !== '0'
            ? `https://steamcommunity.com/games/${id}/announcements/detail/${announcement}` : '';
        if (!url || !title || !date || date > Date.now() / 1000 || seen.has(url) || e.bHidden || e.bDeleted) continue;
        const imageURL = (type, l) => safe(() => e.GetImageURL(type, l), '');
        const image = picture(imageURL('capsule', langID) || imageURL('capsule', 0) ||
          imageURL('background', langID) || imageURL('background', 0) || e.strCapsuleURL || e.image_url);
        seen.add(url);
        out.push({ date, title, image, url });
      }
      return out.sort((a, b) => b.date - a.date);
    };
    const full = dataCache.get(key + 'all');
    if (full && full.until > Date.now()) return full.value.slice(0, count);
    return cached(key + (count === 1 ? 'latest' : 'all'), signal, async inner => {
      const whats = safe(() => library.GetWhatsNewEvents(), null);
      const local = Array.isArray(whats) ? whats : whats?.eventsToShow || [];
      const recent = safe(() => partner.GetAppImportantUpdate(id), null);
      const list = [...local, recent?.event || recent];
      if (partner && !setting('library_low_bandwidth_mode')) {
        const around = await Promise.resolve(safe(() => partner.LoadAdjacentPartnerEvents(null, null, id, 0, Math.max(3, count)), null)).catch(() => null);
        if (inner.aborted) return null;
        if (Array.isArray(around)) list.push(...around);
      }
      const result = normalize(list).slice(0, count);
      return result.length ? result : null;
    });
  };

  /* ───────────────────────── icons (inline SVG, no external files) ───────────────────────── */

  const I = {
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    cloudOk: '<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M8 19.5a5.4 5.4 0 1 1-.7-10.7 7 7 0 0 1 13.7.9 5 5 0 1 1 .8 9.8H8Z"/><path d="m10.5 13 2.3 2.3 4.7-4.8"/></svg>',
    cloudSync: '<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M8 19.5a5.4 5.4 0 1 1-.7-10.7 7 7 0 0 1 13.7.9 5 5 0 1 1 .8 9.8H8Z"/><path d="M14 8.5v4.7m0 2.8v.1"/></svg>',
    stored: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 14 5 6.4A2 2 0 0 1 7 5h10a2 2 0 0 1 2 1.4l2.5 7.6"/><rect x="2.5" y="12.5" width="19" height="7" rx="2.2"/><path d="M16.7 16h.1m-3.8 0h.1"/></svg>',
    media: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3Z"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect width="11" height="16" x="9" y="5" rx="2"/><path d="m7 19-3-1L2 5l11-2v2m-1 8 2.5-3 2.5 3-2.5 3z"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 14 7-7 7 7M12 7v13"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5h12v12M5 19 19 5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.9-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
    cross: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6.5 6.5l11 11m0-11l-11 11"/></svg>',
    install: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5.5 19.5h13"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><g fill="currentColor"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></g></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 11l8-6.5 8 6.5V20h-5.5v-5h-5v5H4z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
    friends: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="3.4"/><path d="M3 19.5c.8-3.2 3.2-5 6-5s5.2 1.8 6 5" stroke-linecap="round"/><circle cx="17" cy="8" r="2.6"/><path d="M16.5 13.2c2.3.2 3.9 1.7 4.5 4.3" stroke-linecap="round"/></g></svg>',
    mic: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></g></svg>',
    music: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M9 17.5V6l10-2v11.5" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></g></svg>',
    download: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M12 3.5v11m-4.5-4.5L12 14.5 16.5 10M4.5 19.5h15"/></svg>',
    // Lucide "settings" (ISC licence): the cog people read as Settings at any size
    gear: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></g></svg>',
    back: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    fwd: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M9.5 5.5 16 12l-6.5 6.5"/></svg>',
    reload: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5M12 3.5C9.6 5.9 8.5 8.7 8.5 12s1.1 6.1 3.5 8.5"/></g></svg>',
    bag: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 10V7a3 3 0 0 1 6 0v3" stroke-linecap="round"/></g></svg>',
    image: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/></g></svg>',
    link: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></g></svg>',
    trash: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/></g></svg>',
    controller2: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l1 5a2.6 2.6 0 0 1-4.6 2.1L15.5 15h-7l-1.8 2.7a2.6 2.6 0 0 1-4.6-2.1l1-5A4.5 4.5 0 0 1 7.5 7z" stroke-linejoin="round"/><path d="M12 3v4"/></g></svg>',
    power: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3.5v8"/><path d="M7 6.3a7.5 7.5 0 1 0 10 0"/></g></svg>',
    user: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" stroke-linecap="round"/></g></svg>',
    trophy: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3.5M8.5 20.5h7M9.5 17.5h5v3h-5z"/></g></svg>',
    clock: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2" stroke-linecap="round"/></g></svg>',
    disk: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="6" width="17" height="12" rx="2.5"/><circle cx="16.5" cy="12" r="1.3" fill="currentColor"/></g></svg>',
    controller: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l1 5a2.6 2.6 0 0 1-4.6 2.1L15.5 15h-7l-1.8 2.7a2.6 2.6 0 0 1-4.6-2.1l1-5A4.5 4.5 0 0 1 7.5 7z"/><path d="M8 10v3M6.5 11.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15.5" cy="10.5" r="1" fill="currentColor"/><circle cx="17.5" cy="12.5" r="1" fill="currentColor"/></svg>',
    tv: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8.5 20.5h7"/></g></svg>',
    swap: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 8h12l-3.5-3.5M19 16H7l3.5 3.5"/></svg>',
    restart: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/></svg>',
    cloud: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.8A3.6 3.6 0 0 1 17.5 18.5zM4 4l16 16"/></svg>',
  };
  const icon = (name, cls) => `<span class="ps5-ico${cls ? ' ' + cls : ''}" aria-hidden="true">${I[name] || ''}</span>`;

  /* ───────────────────────── web pages: the native web view ─────────────────────────
     Store, Community, Profile, Wishlist… are drawn by a native browser view (CEF) laid OVER
     the main window's page, so nothing in this document can be painted above it: that is why
     a panel opened on a web page ended up under the page or cut off. Millennium solves the
     same problem for its own panels by hiding that view (MainWindowBrowserManager.m_browser
     .SetVisible(false)) while they are open; the theme does the same, and shows it again
     when the last panel closes. */
  const WebView = (() => {
    let holders = 0, hidden = false;
    const browser = () => safe(() => S().MainWindowBrowserManager.m_browser, null);
    const onWebPage = () => {
      const lc = doc.querySelector('.LocalContentContainer, .HlxcAb-IEBU-');
      const web = doc.querySelector('.BrowserWrapper');
      if (web && web.offsetParent !== null && (!lc || lc.style.display === 'none' || lc.offsetParent === null)) return true;
      return /^\/browser/.test(currentPath());
    };
    const setVisible = v => { const b = browser(); try { if (b && typeof b.SetVisible === 'function') b.SetVisible(v); } catch (e) { /* nothing to hide */ } };
    const hold = () => {
      holders++;
      if (!hidden && onWebPage()) { hidden = true; setVisible(false); root.classList.add('ps5-web-hidden'); }
    };
    const release = () => {
      holders = Math.max(0, holders - 1);
      if (holders || !hidden) return;
      hidden = false;
      root.classList.remove('ps5-web-hidden');
      if (onWebPage()) setVisible(true);
    };
    // Steam re-shows the view on resizes and page loads; while a panel is open it stays hidden.
    // v1.13.0: self-healing — a back / forward step (mouse side buttons, Alt+←/→) can close a
    // panel without its release(), which left the native page hidden (or shown over the
    // Library). With no theme panel open, nothing may keep the view hidden.
    let anyPanelOpen = () => false;
    const enforce = () => {
      if (hidden && !anyPanelOpen()) {
        holders = 0; hidden = false;
        root.classList.remove('ps5-web-hidden');
        if (onWebPage()) setVisible(true);
        return;
      }
      if (hidden && holders) setVisible(false);
    };
    onCleanup(() => { if (hidden) { hidden = false; root.classList.remove('ps5-web-hidden'); setVisible(true); } });
    return { hold, release, enforce, onWebPage, watchPanels: fn => { anyPanelOpen = fn; } };
  })();

  /* ───────────────────────── downloads: one listener for the bottom bar and Control Center ───────────────────────── */

  const Downloads = (() => {
    let overview = null, un = null;
    const subs = new Set();
    const active = () => !!(overview && overview.update_appid && overview.update_state && overview.update_state !== 'None' && !overview.paused);
    const start = () => {
      if (un) return;
      try {
        const reg = SC().Downloads.RegisterForDownloadOverview(ov => {
          overview = ov;
          root.classList.toggle('ps5-downloading', active());
          subs.forEach(fn => { try { fn(ov); } catch (e) { /* a listener failed */ } });
        });
        un = () => { try { if (reg && reg.unregister) reg.unregister(); } catch (e) { /* gone */ } };
      } catch (e) { un = null; }
    };
    onCleanup(() => { if (un) un(); un = null; subs.clear(); root.classList.remove('ps5-downloading'); });
    return { start, get overview() { return overview; }, on: fn => { subs.add(fn); return () => subs.delete(fn); } };
  })();

  /* ───────────────────────── background art layer ───────────────────────── */

  const Bg = (() => {
    let node, layers, current, pending, key = '', serial = 0;
    const mount = () => {
      if (node && node.isConnected) return;
      node = h('div', '', '<div class="ps5-bg-waves"></div><img class="ps5-bg-layer" alt=""><img class="ps5-bg-layer" alt=""><div class="ps5-bg-shade"></div>');
      node.id = 'ps5-bg';
      node.setAttribute('aria-hidden', 'true');
      doc.body.prepend(node);
      layers = [...node.querySelectorAll('.ps5-bg-layer')];
      current = pending = null;
      key = '';
    };
    const stop = () => {
      serial++;
      if (!pending) return;
      pending.onload = pending.onerror = null;
      pending.removeAttribute('src');
      pending = null;
    };
    const clear = () => {
      if (!node || (!key && !current && !pending)) return;
      stop();
      key = '';
      current = null;
      layers.forEach(l => { l.classList.remove('on', 'base'); l.removeAttribute('src'); });
      node.classList.remove('has-art');
    };
    const set = (id, urls) => {
      mount();
      const k = id + '|' + urls.join('|');
      if (k === key || doc.hidden) return;
      if (!urls.length) { clear(); return; }
      stop();
      key = k;
      const token = serial;
      let i = 0;
      const next = layers.find(l => l !== current);
      // Keep one opaque, decoded picture behind the incoming image throughout the fade.
      if (current) current.classList.add('base');
      next.classList.remove('base', 'on');
      next.decoding = 'async';
      pending = next;
      const load = () => {
        if (serial !== token) return;
        if (i >= urls.length) {
          clear();
          key = k;
          return;
        }
        next.src = urls[i++];
      };
      next.onerror = load;
      next.onload = async () => {
        try { await next.decode(); } catch (e) { if (!next.naturalWidth) { load(); return; } }
        if (serial !== token || !node) return;
        if (next.naturalWidth < 8 || next.naturalHeight < 8) { load(); return; }
        next.onload = next.onerror = null;
        current = next;
        pending = null;
        node.classList.add('has-art');
        next.classList.add('on');
        // v1.13.0: once the crossfade is over, the old layer goes — it stayed on (blurred, full
        // window) under the new one, so the GPU kept drawing two blurred backgrounds
        const prev = layers.find(l => l !== next);
        setTimeout(() => {
          if (serial !== token || current !== next || !prev) return;
          prev.classList.remove('on', 'base');
          prev.removeAttribute('src');
        }, 900);
      };
      load();
    };
    onCleanup(() => { clear(); if (node) node.remove(); node = null; });
    return { mount, set, clear, get key() { return key; } };
  })();

  /* ───────────────────────── boot animation ───────────────────────── */

  const boot = () => {
    if (cssVar('--ps5-boot') === 'off' || doc.getElementById('ps5-boot')) return;
    if (safe(() => sessionStorage.getItem('ps5-booted'), null)) return;
    safe(() => sessionStorage.setItem('ps5-booted', '1'));
    const n = h('div', '', '<div class="ps5-boot-glow"></div><div class="ps5-boot-mark"><i></i><i></i><i></i><i></i></div>');
    n.id = 'ps5-boot';
    n.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(n);
    const done = () => n.remove();
    n.addEventListener('animationend', e => { if (e.target === n) done(); });
    setTimeout(done, 3000);   // in case animations are disabled
  };

  /* ───────────────────────── address panel (top-left) ─────────────────────────
     A compact capsule: back · forward · reload (web pages) · where you are.
     Back / forward press Steam's own arrows (.SuperNav svg.Arrow), reload presses the
     web strip's own reload button, so Steam's navigation history stays the only one.
     On a web page the address shows as host › path (a click copies the full URL);
     in the library it names the section ("Library · Home", "Library · <game>"). */
  const Address = (() => {
    let node = null, lastSig = '';
    const steamArrows = () => [...doc.querySelectorAll('.SuperNav svg.Arrow, .SuperNavBar svg.Arrow')];
    const press = n => {
      if (!n) return false;
      try { n.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); return true; } catch (e) { return false; }
    };
    const webURL = () => safe(() => S().MainWindowBrowserManager.m_URL, '') || ((doc.querySelector('.BrowserWrapper .URLBar .URL') || {}).textContent || '');
    const sectionLabel = path => {
      const t = T();
      const ru = lang() === 'ru';
      let m;
      if ((m = /^\/library\/app\/(\d+)/.exec(path))) {
        const app = appById(m[1]);
        return [ru ? 'Библиотека' : 'Library', app ? app.display_name : '#' + m[1]];
      }
      if (/^\/library\/home/.test(path) || path === '/library' || path === '/library/') return [ru ? 'Библиотека' : 'Library', ru ? 'Главная' : 'Home'];
      if (/downloads/.test(path)) return [t.downloads, ''];
      if (/^\/library\/collection/.test(path)) return [ru ? 'Библиотека' : 'Library', ru ? 'Коллекции' : 'Collections'];
      if (/^\/library/.test(path)) return [ru ? 'Библиотека' : 'Library', ''];
      if (/^\/(settings|millennium)/i.test(path)) return [t.settings, ''];
      const seg = (path.split('/').filter(Boolean)[0] || 'Steam');
      return [seg.charAt(0).toUpperCase() + seg.slice(1), ''];
    };
    const build = () => {
      node = h('div', '', `
        <button class="ps5-addr-btn ps5-addr-back" type="button">${I.back}</button>
        <button class="ps5-addr-btn ps5-addr-fwd" type="button">${I.fwd}</button>
        <button class="ps5-addr-btn ps5-addr-reload" type="button" hidden>${I.reload}</button>
        <span class="ps5-addr-sep" aria-hidden="true"></span>
        <button class="ps5-addr-where" type="button" tabindex="-1"><span class="ps5-addr-ico"></span><span class="ps5-addr-text"></span></button>`);
      node.id = 'ps5-addr';
      node.setAttribute('role', 'navigation');
      node.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const [backA, fwdA] = steamArrows();
        if (b.classList.contains('ps5-addr-back')) {
          if (!press(backA)) safe(() => historyOf().goBack());
        } else if (b.classList.contains('ps5-addr-fwd')) {
          if (!press(fwdA)) safe(() => historyOf().goForward());
        } else if (b.classList.contains('ps5-addr-reload')) {
          const btn = doc.querySelector('.BrowserWrapper .URLBar .ReloadButton, .BrowserWrapper .URLBar [class*="Reload"]');
          if (btn) btn.click();
          else safe(() => S().MainWindowBrowserManager.m_browser.Reload());
          node.classList.add('loading');
          setTimeout(() => node && node.classList.remove('loading'), 1200);
        } else if (b.classList.contains('ps5-addr-where') && b.classList.contains('copyable')) {
          const url = webURL();
          if (url && navigator.clipboard) navigator.clipboard.writeText(url).then(() => snack(lang() === 'ru' ? 'Адрес скопирован' : 'Address copied'), () => {});
        }
      });
    };
    const update = () => {
      const bar = doc.querySelector('.SuperNavBar, .AvYYV-KXj-0-');
      if (!bar) { if (node) node.remove(); root.classList.remove('ps5-addr-on'); return; }
      if (!node) build();
      if (node.parentElement !== bar || bar.firstElementChild !== node) bar.insertBefore(node, bar.firstElementChild);
      root.classList.add('ps5-addr-on');
      const [backA, fwdA] = steamArrows();
      const en = a => !a || !a.classList.contains('Disabled');
      node.querySelector('.ps5-addr-back')['disabled'] = !en(backA);
      node.querySelector('.ps5-addr-fwd')['disabled'] = !en(fwdA);
      const web = WebView.onWebPage();
      const where = node.querySelector('.ps5-addr-where');
      let html, title;
      if (web) {
        const url = webURL();
        let host = '', rest = '';
        try { const u = new URL(url); host = u.hostname.replace(/^www\./, ''); rest = (u.pathname + u.search).replace(/\/$/, ''); } catch (e) { host = url; }
        html = `<b>${esc(host)}</b>${rest ? `<i> › ${esc(rest.replace(/^\x2f/, ''))}</i>` : ''}`;
        title = url;
      } else {
        const [a, b] = sectionLabel(currentPath());
        html = `<b>${esc(a)}</b>${b ? `<i> · ${esc(b)}</i>` : ''}`;
        title = b ? `${a} · ${b}` : a;
      }
      const t = T();
      const sig = html + web + lang();
      if (sig !== lastSig) {
        lastSig = sig;
        node.querySelector('.ps5-addr-text').innerHTML = html;
        node.querySelector('.ps5-addr-ico').innerHTML = web ? I.globe : I.home;
        where.title = web ? `${title}\n${lang() === 'ru' ? 'Нажмите, чтобы скопировать' : 'Click to copy'}` : title;
        where.classList.toggle('copyable', web);
        node.querySelector('.ps5-addr-reload')['hidden'] = !web;
        const lbl = { back: lang() === 'ru' ? 'Назад' : 'Back', fwd: lang() === 'ru' ? 'Вперёд' : 'Forward', reload: lang() === 'ru' ? 'Обновить' : 'Reload' };
        for (const [cls, l] of [['back', lbl.back], ['fwd', lbl.fwd], ['reload', lbl.reload]]) {
          const b = node.querySelector('.ps5-addr-' + cls); b.title = l; b.setAttribute('aria-label', l);
        }
        void t;
      }
    };
    onCleanup(() => { if (node) node.remove(); node = null; root.classList.remove('ps5-addr-on'); });
    return { update };
  })();

  /* ───────────────────────── top bar: library / control center / avatar / clock ───────────────────────── */

  const Topbar = (() => {
    let node = null;
    const selfPersona = () => {
      const fa = friendsApp();
      const self = safe(() => fa.FriendStore.self, null);
      if (!self) return null;
      return {
        name: safe(() => self.display_name, '') || safe(() => self.persona.m_strPlayerName, '') || '',
        avatar: safe(() => self.persona.avatar_url_medium || self.persona.avatar_url_full || self.persona.avatar_url, '') || '',
        state: safe(() => self.persona.m_ePersonaState, 1),
        level: safe(() => self.persona.m_nPlayerLevel || self.persona.player_level, 0) || 0,
      };
    };
    const mount = () => {
      const bar = doc.querySelector('.SuperNavBar, .AvYYV-KXj-0-');
      if (!node) {
        node = h('div', '', `
          <button class="ps5-top-btn" data-act="library" title="">${icon('grid')}</button>
          <button class="ps5-top-btn" data-act="search" title="">${icon('search')}</button>
          <button class="ps5-top-btn" data-act="cc" title="">${icon('controller')}</button>
          <button class="ps5-top-avatar" data-act="profile" title=""><img alt=""><span class="ps5-dot"></span></button>
          <span id="ps5-clock"></span>`);
        node.id = 'ps5-top';
        node.addEventListener('click', e => {
          const b = e.target.closest('[data-act]');
          if (!b) return;
          const act = b.dataset.act;
          if (act === 'library') Library.toggle();
          else if (act === 'search') Library.open({ focusSearch: true });
          else if (act === 'cc') CC.toggle();
          else if (act === 'profile') CC.open('profile');
        });
      }
      const host = bar || doc.body;
      node.classList.toggle('floating', !bar);
      if (node.parentElement !== host) host.appendChild(node);
      const t = T();
      const titles = { library: t.library, search: t.search, cc: t.controlCenter, profile: t.profile };
      node.querySelectorAll('[data-act]').forEach(b => { const s = titles[b.dataset.act]; if (b.title !== s) { b.title = s; b.setAttribute('aria-label', s); } });
      paintAvatar();
      paintClock();
    };
    let avatarSrc = '';
    const paintAvatar = () => {
      if (!node) return;
      const me = selfPersona();
      const img = node.querySelector('.ps5-top-avatar img');
      const src = (me && me.avatar) || '';
      if (src && src !== avatarSrc) { avatarSrc = src; img.src = src; }
      node.querySelector('.ps5-top-avatar').dataset.state = me ? String(me.state) : '';
    };
    const paintClock = () => {
      const c = node && node.querySelector('#ps5-clock');
      if (!c) return;
      const mode = cssVar('--ps5-clock');
      if (mode === 'off') return;
      const d = new Date();
      let text;
      if (mode === '12') {
        const hr = d.getHours() % 12 || 12;
        text = `${hr}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
      } else text = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (c.textContent !== text) c.textContent = text;
    };
    onCleanup(() => { if (node) node.remove(); node = null; });
    return { mount, paintClock, paintAvatar, selfPersona };
  })();

  /* ───────────────────────── PS5 Home Screen ───────────────────────── */

  /* Shared first screen. Steam remains the owner of selection, navigation and actions. */
  const coverButton = (a, i, active = false) => `
    <button type="button" class="ps5-tile${active ? ' selected' : ''}" role="option" data-i="${i}"
      data-app="${a.appid}" title="${esc(a.display_name)}" aria-label="${esc(a.display_name)}" aria-selected="${active}">
      <span class="ps5-sleeve"><img alt="" decoding="async"><span class="ps5-no-cover">${esc(a.display_name)}</span></span>
      <span class="ps5-tile-name">${esc(a.display_name)}</span>
    </button>`;

  const friendsOf = id => {
    const fs = store('friendStore') || safe(() => friendsApp().FriendStore, null);
    const direct = safe(() => fs.GetFriendsInGame(id), null) || safe(() => friendsApp().FriendStore.GetFriendsInGame(id), null);
    const now = Array.isArray(direct) ? direct : null;
    const all = safe(() => fs.allFriends || fs.all_friends, null) || safe(() => friendsApp().FriendStore.all_friends, null);
    const playing = now || (Array.isArray(all) ? all.filter(f => Number(f.persona?.m_unGamePlayedAppID || f.persona?.m_gameid) === id) : null);
    const d = detailsOf(id);
    const past = d?.vecFriendsPlayed || d?.friendsWhoPlay?.rgPlayed || safe(() => fs.GetFriendsWhoPlayed(id), null);
    const played = Array.isArray(past) ? past : null;
    const faces = [], names = [];
    for (const f of [...(playing || []).slice(0, 12), ...(played || []).slice(0, 12)]) {
      if (!f || faces.length === 4) break;
      const user = f.persona ? f : safe(() => fs.GetFriendState(f.accountid || f), f);
      const p = user?.persona || user;
      const src = picture(p?.avatar_url_medium || p?.avatar_url || p?.avatar_url_full);
      if (!src || faces.includes(src)) continue;
      faces.push(src);
      names.push(user?.display_name || p.m_strPlayerName || '');
    }
    return { count: playing ? playing.length : null, played: played ? played.length : null, faces, names };
  };
  const closeDescription = () => {
    const dialog = doc.getElementById('ps5-about');
    if (dialog) { dialog.close(); dialog.remove(); }
  };
  const showDescription = (name, description) => {
    if (!description) return;
    closeDescription();
    const dialog = h('dialog', '', `<header><h2 id="ps5-about-title">${esc(name)}</h2>
      <button type="button" class="ps5-btn-round" aria-label="${esc(T().close)}">${icon('cross')}</button></header><article></article>`);
    dialog.id = 'ps5-about';
    dialog.setAttribute('aria-labelledby', 'ps5-about-title');
    dialog.querySelector('article').textContent = description.full;
    dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('button')) closeDescription(); });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    doc.body.appendChild(dialog);
    dialog.showModal();
  };
  onCleanup(closeDescription);

  const newsCard = (event, latest = false) => `<button type="button" data-act="story" data-url="${esc(event.url)}"
    class="ps5-story ps5-glass${latest ? ' ps5-latest' : ''}" title="${esc(event.title)}">
    ${event.image ? `<img src="${esc(event.image)}" decoding="async" loading="lazy" alt="">` : ''}
    <span class="ps5-story-text"><strong>${esc(event.title)}</strong><time>${esc(localDate(event.date))}</time></span></button>`;

  const Stage = (node, single) => {
    const screen = h('div', 'ps5-screen', `
      <div class="ps5-home-rail" role="listbox" aria-orientation="horizontal"></div>
      <div class="ps5-overview">
        <div class="ps5-home-info">
          <div class="ps5-home-title"><h1 class="ps5-home-name"></h1></div>
          <button class="ps5-home-desc" data-act="read" type="button" hidden></button>
          <div class="ps5-home-sub"></div>
          <div class="ps5-home-actions">
            <button class="ps5-btn-play" data-act="play" type="button"></button>
            <button class="ps5-btn-round" data-act="details" type="button" aria-haspopup="menu" aria-expanded="false">${icon('dots')}</button>
            <button class="ps5-cloud" data-act="cloud" type="button" hidden></button>
          </div>
          <div class="ps5-home-cards">
            <div class="ps5-card ps5-glass" data-stat="time"></div>
            <div class="ps5-card ps5-glass" data-stat="storage"></div>
            <button class="ps5-card ps5-glass" type="button" data-stat="friends" data-act="friends"></button>
          </div>
        </div>
        <div class="ps5-featured">
          <div class="ps5-headline" hidden></div>
          <button class="ps5-achievements ps5-glass" type="button" data-act="achievements" hidden></button>
        </div>
      </div>`);
    node.appendChild(screen);
    const q = s => screen.querySelector(s);
    const rail = q('.ps5-home-rail'), info = q('.ps5-overview'), title = q('.ps5-home-title');
    const description = q('.ps5-home-desc'), story = q('.ps5-headline'), cloud = q('.ps5-cloud');
    const button = q('.ps5-btn-play'), more = q('[data-act="details"]'), ach = q('.ps5-achievements');
    const time = q('[data-stat="time"]'), storage = q('[data-stat="storage"]'), friends = q('[data-stat="friends"]');
    let app, ctl, desc, artKey = '', logo, lastRefresh = 0, hero, langKey = '';
    const valid = signal => !signal.aborted && node.isConnected && ctl?.signal === signal;
    const appNow = () => app && (appById(app.appid) || app);
    const drawArt = a => {
      const art = artFor(a);
      // A missing or placeholder hero should still leave the selected game's art behind the UI.
      const urls = uniq([...art.hero, ...art.landscape, ...art.portrait].filter(url => typeof url === 'string'));
      const key = [artVersion(a), ...urls, ...art.logo].join('|');
      if (key !== artKey) {
        artKey = key;
        hero = { key: artVersion(a), urls };
        if (logo) { logo.onload = logo.onerror = null; logo.remove(); }
        logo = h('img', 'ps5-home-logo');
        logo.alt = a.display_name;
        const current = logo;
        logo.onload = () => {
          if (current !== logo || !node.isConnected || !current.naturalWidth) return;
          trimLogo(current);
          node.classList.add('has-logo');
        };
        title.prepend(logo);
        chain(logo, art.logo, () => { if (current === logo) node.classList.remove('has-logo'); });
      }
      if (!Library.isOpen()) Bg.set(hero.key, hero.urls);
    };
    const stat = (ico, label, value, note, raw = false) => `<span class="ps5-stat-heading">${icon(ico)}<span>${esc(label)}</span></span>
      <strong class="ps5-card-value">${raw ? value : esc(value)}</strong><span class="ps5-card-note">${esc(note)}</span>`;
    const paint = (force = false) => {
      if (!app || !node.isConnected || ctl.signal.aborted) return;
      if (!force && Date.now() - lastRefresh < 1300) {
        if (hero && !Library.isOpen()) Bg.set(hero.key, hero.urls);
        return;
      }
      lastRefresh = Date.now();
      const a = appNow(), t = T(), d = detailsOf(a.appid);
      const state = playState(a), installed = isInstalled(a);
      textIn(q('.ps5-home-sub'), a.rt_last_time_played ? t.lastPlayed + ': ' + fmtAgo(a.rt_last_time_played) : t.never);
      if (button.dataset.state !== state || button.dataset.lang !== langKey) {
        button.dataset.state = state;
        button.dataset.lang = langKey;
        button['disabled'] = state === 'stopping';
        htmlIn(button, icon(playIcon(state)) + '<span>' + esc(t[state]) + '</span>');
      }
      const total = a.minutes_playtime_forever, recent = a.minutes_playtime_last_two_weeks;
      htmlIn(time, stat('clock', t.playtime, total == null ? '—' : fmtPlaytime(total),
        recent == null ? '' : fmtPlaytime(recent) + ' ' + t.twoWeeks));
      const bytes = sizeOnDisk(a) || Number(clientData(a).size_on_disk || d?.nSizeOnDisk || 0);
      htmlIn(storage, stat('stored', t.storage, installed ? fmtBytes(bytes) : '—', installed ? t.installed : t.notInstalled));
      const f = safe(() => friendsOf(a.appid), { faces: [], names: [], count: null, played: null });
      const avatars = f.faces.map((src, i) => `<img src="${esc(src)}" alt="${esc(f.names[i])}" title="${esc(f.names[i])}">`).join('');
      const count = f.count == null ? '' : t.nowPlaying(f.count);
      const played = f.played == null ? '' : t.playedFriends(f.played);
      htmlIn(friends, stat('friends', t.playingFriends, avatars || esc(count || '—'), avatars ? count || played : played, true));
      friends.title = [count, played].filter(Boolean).join(' · ');
      const progress = achievementsOf(a);
      ach.hidden = !progress;
      if (progress) {
        const { total, unlocked, percent } = progress;
        ach.classList.toggle('ps5-complete', total === unlocked);
        htmlIn(ach, `<span class="ps5-stat-heading">${icon('trophy')}<span>${esc(t.myAchievements)}</span></span>
          <span class="ps5-earned"><strong>${unlocked}<small>/${total}</small></strong><b>${percent}%</b></span>
          <span role="progressbar" aria-label="${esc(t.myAchievements)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${unlocked}" class="ps5-meter"><i style="transform:scaleX(${unlocked / total})"></i></span>`);
      }
      const status = d?.eCloudStatus;
      const supported = isStoreApp(a) && (d?.bCloudEnabledForApp === true || d?.bSupportsCloud === true || status > 2);
      cloud.hidden = !supported;
      if (supported) {
        const level = d.bCloudEnabledForApp === false || d.bCloudEnabledForAccount === false ? 1 : status;
        const extra = [4, 6, 7].includes(level) && Number.isFinite(d.nCloudProgressPercent) ? ' ' + d.nCloudProgressPercent + '%' : '';
        const label = 'Steam Cloud · ' + (t.cloud[level] || t.cloud[0]) + extra;
        cloud.title = label;
        cloud.setAttribute('aria-label', label);
        cloud.dataset.cloud = String(level);
        htmlIn(cloud, icon(level === 3 ? 'cloudOk' : level === 1 ? 'cloud' : 'cloudSync'));
      }
      drawArt(a);
    };
    const stop = () => {
      if (ctl) ctl.abort();
      ctl = null;
      app = desc = hero = null;
      if (logo) { logo.onload = logo.onerror = null; logo.removeAttribute('src'); logo.remove(); logo = null; }
      artKey = '';
      if (info.getAnimations) info.getAnimations().forEach(a => a.cancel());
      closeDescription();
    };
    const select = a => {
      stop();
      node.classList.remove('has-logo');
      info.hidden = !a;
      if (!a) { Bg.clear(); return; }
      app = a;
      node.dataset.app = a.appid;
      langKey = lang();
      node.lang = langKey;
      ctl = new AbortController();
      const signal = ctl.signal, id = a.appid;
      textIn(q('.ps5-home-name'), a.display_name);
      more.title = T().more;
      more.setAttribute('aria-label', more.title);
      description.title = T().description;
      description.hidden = story.hidden = true;
      story.replaceChildren();
      textIn(description, '');
      paint(true);
      if (!reduced()) info.animate([{ opacity: .72, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
        { duration: 270, easing: 'cubic-bezier(.2,.8,.2,1)' });
      const begin = () => {
        if (!valid(signal)) return;
        if (doc.hidden) {
          doc.addEventListener('visibilitychange', begin, { signal, once: true });
          return;
        }
        const details = store('appDetailsStore');
        const refresh = () => { if (valid(signal) && !doc.hidden) safe(() => paint(true)); };
        const reg = safe(() => details.RegisterForAppData(id, refresh), null);
        if (reg) signal.addEventListener('abort', () => safe(() => typeof reg === 'function' ? reg() : reg.unregister()), { once: true });
        else if (!detailsOf(id) && details?.RequestAppDetails) request(signal, () => details.RequestAppDetails(id)).then(refresh);
        if (isStoreApp(a)) safe(() => store('appAchievementProgressCache').GetAchievementProgress(id));
        descriptionFor(a, signal).then(data => {
          if (!valid(signal) || !data) return;
          desc = data;
          textIn(description, data.short);
          description.hidden = false;
        });
        if (!single && isStoreApp(a)) appEvents(id, signal, 1).then(events => {
          if (!valid(signal) || !events?.length) return;
          story.innerHTML = newsCard(events[0], true);
          story.hidden = false;
        });
      };
      later(signal, single ? 0 : 90, begin);
    };
    screen.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || !app) return;
      const a = appNow();
      switch (b.dataset.act) {
        case 'play': runAction(a, playState(a)); break;
        case 'details': GameMenu.open(a, more); break;
        case 'read': showDescription(a.display_name, desc); break;
        case 'achievements': openWeb('https://steamcommunity.com/my/stats/' + a.appid + '/achievements/'); break;
        case 'friends': CC.open('friends'); break;
        case 'cloud': Details.native(a.appid); break;
        case 'story': openWeb(b.dataset.url); break;
      }
    });
    node.addEventListener('error', e => {
      if (e.target.matches('.ps5-story img, .ps5-card-value img')) e.target.remove();
    }, true);
    return { screen, rail, select, paint, stop, get app() { return app; } };
  };

  /* ───────────────────────── v1.13.0: collections, UI sounds, ambient particles ─────────────────────────
     Collection folders, the collections page, controller navigation, UI sounds and the particle layer
     follow the ideas of FieraHord's mod (issue #7); written for this architecture. */

  // the user's real Steam collections (regular and dynamic), games only, hidden games left out
  const collectionsList = () => {
    const o = S();
    const cs = safe(() => o.collectionStore, null) || safe(() => window.collectionStore, null);
    let raw = safe(() => cs.userCollections, null);
    if (!raw) raw = safe(() => [...cs.collectionsFromStorage.values()], null) || [];
    const out = [];
    for (const c of raw || []) {
      const id = String(safe(() => c.id ?? c.m_strId, '') || '');
      if (!id || id === 'hidden') continue;
      const name = String(safe(() => c.displayName ?? c.m_strName ?? c.strName, '') || id);
      let list = safe(() => c.allApps, null) || safe(() => c.visibleApps, null) || safe(() => [...c.apps.values()], null) || [];
      if (!Array.isArray(list)) list = safe(() => [...list], []) || [];
      const apps = [];
      for (const it of list) {
        const a = typeof it === 'number' ? appById(it) : (it && (appById(it.appid) || it));
        if (a && isGame(a) && a.visible_in_game_list !== false && !isHidden(o, a.appid)) apps.push(a);
      }
      const dynamic = !!safe(() => c.bIsDynamic ?? c.m_bIsDynamic ?? c.filterSpec ?? c.m_filterSpec, false);
      out.push({ id, name, apps, dynamic });
    }
    return out;
  };
  const collectionSig = list => list.map(c => c.id + ':' + c.name + ':' + c.apps.length + ':' + c.apps.slice(0, 4).map(a => a.appid).join('.')).join('|');
  const folderTile = (c, i) => `
    <button type="button" class="ps5-tile ps5-folder${c.apps.length ? '' : ' ps5-folder-empty'}" role="option" data-i="${i}"
      data-folder="${esc(c.id)}" title="${esc(c.name)}" aria-label="${esc(c.name + ' · ' + T().games(c.apps.length))}" aria-selected="false">
      <span class="ps5-sleeve ps5-folder-art"><span class="ps5-folder-grid">${[0, 1, 2, 3].map(k => `<i>${c.apps[k] ? '<img alt="" decoding="async">' : ''}</i>`).join('')}</span>
        <b class="ps5-folder-count">${c.apps.length}</b></span>
      <span class="ps5-tile-name">${esc(c.name)}</span>
    </button>`;
  const paintFolderTile = (tile, c) => {
    tile.querySelectorAll('.ps5-folder-grid img').forEach((img, k) => {
      const a = c.apps[k];
      if (a) chain(img, artFor(a, true).portrait, () => img.remove());
    });
  };

  // UI sounds: tiny Web Audio synthesis, only in answer to the user's own input, never stacked
  const Sfx = (() => {
    let ctx = null, master = null;
    const last = {};
    const enabled = () => cssVar('--ps5-sfx') === 'on' && cssVar('--ps5-motion') !== 'reduced';
    const volume = () => ({ low: 0.05, high: 0.16 }[cssVar('--ps5-sfx-volume')] || 0.09);
    const ensure = () => {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      return ctx;
    };
    const tone = (t0, f0, f1, dur, type = 'sine', peak = 1) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t0);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);           // no click on the attack
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);           // nor on the release
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    };
    const SOUNDS = {
      move: t => tone(t, 1480, 1480, 0.035, 'sine', 0.55),
      select: t => tone(t, 900, 1180, 0.07, 'triangle', 0.6),
      confirm: t => { tone(t, 660, 660, 0.08, 'sine', 0.7); tone(t + 0.05, 990, 990, 0.1, 'sine', 0.6); },
      open: t => tone(t, 520, 900, 0.13, 'triangle', 0.6),
      back: t => tone(t, 720, 430, 0.1, 'triangle', 0.55),
    };
    const play = name => {
      if (!enabled() || doc.hidden || !SOUNDS[name]) return;
      const now = performance.now();
      if (now - (last[name] || 0) < 45) return;          // held keys: no overlapping clicks
      last[name] = now;
      if (!ensure()) return;
      if (ctx.state === 'suspended') safe(() => ctx.resume());
      master.gain.value = volume();
      safe(() => SOUNDS[name](ctx.currentTime + 0.005));
    };
    onCleanup(() => { if (ctx) safe(() => ctx.close()); ctx = null; });
    return { play };
  })();

  // ambient particles over the background: one canvas, one loop, ~30 fps, paused whenever unseen
  const Particles = (() => {
    let canvas = null, cx = null, dots = [], raf = 0, lastT = 0, w = 0, hgt = 0;
    const COUNT = 34;
    const wanted = () => cssVar('--ps5-particles') !== 'off' && cssVar('--ps5-motion') !== 'reduced' && !doc.hidden &&
      root.classList.contains('ps5-home-mounted') && !root.classList.contains('ps5-on-web');
    const seed = () => {
      dots = Array.from({ length: COUNT }, () => ({ x: Math.random() * w, y: Math.random() * hgt, r: 0.6 + Math.random() * 1.6,
        vy: 4 + Math.random() * 10, vx: -3 + Math.random() * 6, a: 0.12 + Math.random() * 0.35, p: Math.random() * 6.28 }));
    };
    const fit = () => {
      const nw = innerWidth, nh = innerHeight;
      if (nw === w && nh === hgt) return;
      w = canvas.width = nw; hgt = canvas.height = nh;   // device pixel ratio 1: soft and cheap
      seed();
    };
    const frame = t => {
      raf = 0;
      if (!canvas || !canvas.isConnected || !wanted()) { stop(); return; }
      raf = requestAnimationFrame(frame);
      if (t - lastT < 33) return;
      const dt = Math.min(0.1, (t - lastT) / 1000);
      lastT = t;
      fit();
      cx.clearRect(0, 0, w, hgt);
      for (const d of dots) {
        d.y -= d.vy * dt; d.x += d.vx * dt; d.p += dt;
        if (d.y < -4) { d.y = hgt + 4; d.x = Math.random() * w; }
        if (d.x < -4) d.x = w + 4; else if (d.x > w + 4) d.x = -4;
        cx.globalAlpha = d.a * (0.65 + 0.35 * Math.sin(d.p));
        cx.beginPath(); cx.arc(d.x, d.y, d.r, 0, 6.2832); cx.fill();
      }
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (canvas) canvas.hidden = true;
    };
    const update = () => {
      const bg = doc.getElementById('ps5-bg');
      if (!bg || !wanted()) { stop(); return; }
      if (!canvas || !canvas.isConnected) {
        canvas = canvas || h('canvas', 'ps5-particles');
        canvas.setAttribute('aria-hidden', 'true');
        bg.appendChild(canvas);
        cx = canvas.getContext('2d');
        w = hgt = 0;
      }
      cx.fillStyle = '#fff';
      canvas.hidden = false;
      if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
    };
    listen(doc, 'visibilitychange', () => (doc.hidden ? stop() : update()));
    listen(window, 'blur', stop);
    listen(window, 'focus', update);
    onCleanup(() => { stop(); if (canvas) canvas.remove(); canvas = null; });
    return { update };
  })();

  const Home = (() => {
    let node, stage, games = [], sel = 0, signature = '', checked = 0, active = false;
    let savedLeft = 0, frame = 0, resize, panel, anchor, size = '';
    let folders = [], folderView = null, level = 0;   // v1.13.0: collection folders, vertical levels
    const total = () => games.length + folders.length;
    const folderAt = i => (i >= games.length ? folders[i - games.length] : null);
    const pick = () => {
      const whole = cssVar('--ps5-home-games') === 'all';
      const o = S();
      const eligible = allGames().filter(a => (whole || isInstalled(a) || a.app_type === SHORTCUT) && !isHidden(o, a.appid));
      const recent = eligible.filter(a => a.rt_last_time_played).sort((a, b) => b.rt_last_time_played - a.rt_last_time_played);
      const limit = 17;
      if (recent.length >= limit) return recent.slice(0, limit);
      const rest = eligible.filter(a => !a.rt_last_time_played)
        .sort((a, b) => String(a.sort_as || a.display_name).localeCompare(String(b.sort_as || b.display_name)));
      return recent.concat(rest.slice(0, limit - recent.length));
    };
    const position = (instant = false, restore = false) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!active || !node.isConnected) return;
        const rail = stage.rail, tile = rail.children[sel];
        if (!tile || sel >= total()) return;
        const edge = parseFloat(getComputedStyle(rail).paddingLeft);
        const title = tile.querySelector('.ps5-tile-name');
        const gap = parseFloat(getComputedStyle(rail).columnGap);
        const tail = rail.lastElementChild;
        const room = tail.offsetLeft + tail.offsetWidth - tile.offsetLeft - tile.offsetWidth + (tail === tile ? 0 : tail.offsetWidth * .5);
        tile.classList.toggle('ps5-caption-left', room < title.offsetWidth + gap + 3 && tile.offsetLeft >= edge + gap + title.offsetWidth + 3);
        const left = tile.offsetLeft + Math.min(0, title.offsetLeft) - edge;
        const right = tile.offsetLeft + Math.max(tile.offsetWidth, title.offsetLeft + title.offsetWidth) + gap;
        let x = restore ? savedLeft : rail.scrollLeft;
        if (left < x) x = Math.max(0, left - tile.offsetWidth);
        else if (right > x + rail.clientWidth) x = Math.max(0, right - rail.clientWidth + tile.offsetWidth);
        if (Math.abs(x - rail.scrollLeft) > 1) rail.scrollTo({ left: x, behavior: instant ? 'auto' : behavior() });
      });
    };
    const sizeScreen = () => {
      if (!active || !panel) return;
      const r = panel.getBoundingClientRect();
      const max = innerHeight - Math.max(0, r.top);
      const bottom = doc.querySelector('.BottomBarContainer, .BottomBar');
      const reserve = bottom && bottom.getBoundingClientRect().height || 0;
      const height = Math.round(Math.min(r.height || max, max - reserve));
      const next = panel.clientWidth + ':' + height;
      if (next === size || height < 180) return;
      size = next;
      node.style.setProperty('--ps5-screen-h', height + 'px');
      position(true);
    };
    // a folder selected: its own panel replaces the game overview; the background comes from its games
    const showFolder = c => {
      node.classList.add('ps5-folder-mode');
      const t = T();
      folderView.dataset.folder = c.id;
      folderView.querySelector('.ps5-folder-kicker').textContent = c.dynamic ? t.dynamicCollection : t.collection;
      folderView.querySelector('.ps5-folder-title').textContent = c.name;
      folderView.querySelector('.ps5-folder-sub').textContent = c.apps.length ? t.games(c.apps.length) : t.emptyCollection;
      const open = folderView.querySelector('.ps5-folder-open');
      open.textContent = t.openFolder;
      const minis = folderView.querySelector('.ps5-folder-games');
      minis.innerHTML = c.apps.slice(0, 4).map(a => `
        <div class="ps5-folder-mini" data-app="${a.appid}" tabindex="-1" role="button" title="${esc(a.display_name)}">
          <span class="ps5-folder-mini-art"><img alt="" decoding="async"></span>
          <span class="ps5-folder-mini-name">${esc(a.display_name)}</span>
          <button type="button" class="ps5-folder-mini-play" data-play="${a.appid}" tabindex="-1" title="${esc(t[playState(a)] || t.quickPlay)}">${icon(playIcon(playState(a)))}</button>
        </div>`).join('');
      minis.querySelectorAll('.ps5-folder-mini').forEach((m, k) => chain(m.querySelector('img'), artFor(c.apps[k], true).portrait, () => m.querySelector('img')?.remove()));
      const first = c.apps.find(a => a);
      if (first && !Library.isOpen()) {
        const art = artFor(first);
        Bg.set('folder:' + c.id + ':' + first.appid, uniq([...art.hero, ...art.landscape, ...art.portrait].filter(u => typeof u === 'string')));
      }
    };
    const openFolder = c => { if (c) { Sfx.play('open'); Collections.openFolder(c); } };
    const select = (index, rebuild = false, restore = false) => {
      const next = Math.max(0, Math.min(index, total() - 1));
      if (!rebuild && sel === next && (stage.app || folderAt(next))) return;
      const previous = stage.rail.children[sel];
      if (previous) {
        previous.classList.remove('selected');
        previous.setAttribute('aria-selected', 'false');
        previous.tabIndex = -1;
      }
      sel = next;
      const tile = stage.rail.children[sel];
      if (tile && sel < total()) {
        tile.classList.add('selected');
        tile.setAttribute('aria-selected', 'true');
        tile.tabIndex = 0;
        if (doc.activeElement === previous) tile.focus({ preventScroll: true });
      } else if (tile) tile.tabIndex = 0;
      const folder = folderAt(sel);
      if (folder) showFolder(folder);
      else { node.classList.remove('ps5-folder-mode'); stage.select(games[sel]); }
      position(rebuild, restore);
    };
    const build = () => {
      node = h('section', 'ps5-stage');
      node.id = 'ps5-home';
      node.tabIndex = -1;
      stage = Stage(node, false);
      const rail = stage.rail;
      const strip = h('div', 'ps5-home-strip');
      const library = h('button', 'ps5-tile ps5-tile-library', `<span class="ps5-sleeve">${icon('grid')}</span>`);
      library.type = 'button';
      library.dataset.kind = 'library';
      library.addEventListener('click', () => Library.open());
      rail.before(strip);
      strip.append(rail, library);
      folderView = h('div', 'ps5-folder-view', `
        <div class="ps5-folder-head"><span class="ps5-folder-kicker"></span><h1 class="ps5-folder-title"></h1><div class="ps5-folder-sub"></div></div>
        <div class="ps5-home-actions"><button class="ps5-btn-play ps5-folder-open" type="button" data-act="open-folder"></button></div>
        <div class="ps5-folder-games"></div>`);
      (node.querySelector('.ps5-overview') || rail).after(folderView);
      folderView.addEventListener('click', e => {
        const c = folders.find(f => f.id === folderView.dataset.folder);
        if (!c) return;
        const play = e.target.closest('[data-play]');
        if (play) { const a = appById(play.dataset.play) || c.apps.find(x => String(x.appid) === play.dataset.play); if (a) { Sfx.play('confirm'); runAction(a, playState(a)); } return; }
        const mini = e.target.closest('.ps5-folder-mini');
        if (mini) { Sfx.play('confirm'); Details.open(Number(mini.dataset.app)); return; }
        if (e.target.closest('.ps5-folder-open')) openFolder(c);
      });
      resize = new ResizeObserver(sizeScreen);
      rail.addEventListener('click', e => {
        const tile = e.target.closest('.ps5-tile');
        if (!tile) return;
        level = 0;
        if (Number(tile.dataset.i) !== sel) Sfx.play('select');
        select(Number(tile.dataset.i));
      });
      rail.addEventListener('dblclick', e => {
        const tile = e.target.closest('.ps5-tile[data-app]');
        if (tile) Details.open(Number(tile.dataset.app));
        const f = e.target.closest('.ps5-tile[data-folder]');
        if (f) openFolder(folders.find(c => c.id === f.dataset.folder));
      });
      rail.addEventListener('contextmenu', e => {
        const tile = e.target.closest('.ps5-tile[data-app]');
        if (!tile) return;
        e.preventDefault();
        const a = games[Number(tile.dataset.i)];
        GameMenu.open(appById(a.appid) || a, tile);
      });
      rail.addEventListener('scroll', () => { if (active && node.isConnected) savedLeft = rail.scrollLeft; }, { passive: true });
      rail.addEventListener('wheel', e => {
        if (e.ctrlKey || e.deltaX || !e.deltaY) return;
        const max = rail.scrollWidth - rail.clientWidth;
        if (max < 2 || (e.deltaY > 0 ? rail.scrollLeft >= max - 1 : rail.scrollLeft <= 1)) return;
        e.preventDefault();
        rail.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? rail.clientWidth : 1);
      }, { passive: false });
    };
    const renderRail = wide => {
      const rail = stage.rail;
      rail.setAttribute('aria-label', T().library);
      const library = rail.nextElementSibling;
      library.title = T().library;
      library.setAttribute('aria-label', library.title);
      rail.innerHTML = games.map((a, i) => coverButton(a, i)).join('') + folders.map((c, k) => folderTile(c, games.length + k)).join('');
      games.forEach((a, i) => {
        const tile = rail.children[i];
        tile.tabIndex = -1;
        Cover.load(tile, a, wide);
      });
      folders.forEach((c, k) => {
        const tile = rail.children[games.length + k];
        tile.tabIndex = -1;
        paintFolderTile(tile, c);
      });
    };
    const unmount = () => {
      if (!active) return;
      active = false;
      resize.disconnect();
      cancelAnimationFrame(frame);
      stage.stop();
      node.remove();
      panel = anchor = null;
      size = '';
      root.classList.remove('ps5-home-mounted');
      GameMenu.close();
    };
    const update = () => {
      const scroller = doc.querySelector('._4jbG0oe2QO4- .td8i5i5b0Hw-, .vkanknXlxnc- .td8i5i5b0Hw-');
      const host = scroller || doc.querySelector('.LibraryHome, .vkanknXlxnc- .-Jz-lDb1AVM-');
      const parent = scroller || host?.closest('.Body.InnerContainer') || host?.parentElement;
      if (!parent || cssVar('--ps5-home') === 'off' || !S()) { unmount(); return false; }
      if (!node) build();
      const attach = !active || anchor !== parent || !node.isConnected;
      const restore = !!signature;
      if (attach) {
        active = true;
        anchor = parent;
        panel = parent.closest('.MainPanel, .OnJ8dHEJeWk-') || parent;
        resize.disconnect();
        resize.observe(panel);
      }
      if (node.parentElement !== parent || parent.firstElementChild !== node) parent.prepend(node);
      root.classList.add('ps5-home-mounted');
      if (attach) sizeScreen();
      const currentLang = lang();
      if (attach || Date.now() - checked > 3000 || node.lang !== currentLang) {
        checked = Date.now();
        const picked = pick();
        const wide = cssVar('--ps5-home-icons') === 'wide';
        const pickedFolders = cssVar('--ps5-home-folders') === 'off' ? [] : collectionsList();
        const sig = picked.map(a => artVersion(a) + a.display_name).join('|') + '|' + currentLang + '|' + wide + '|' + collectionSig(pickedFolders);
        if (sig !== signature) {
          const keepGame = games[sel]?.appid, keepFolder = folderAt(sel)?.id;
          signature = sig;
          node.lang = currentLang;
          games = picked;
          folders = pickedFolders;
          renderRail(wide);
          let i = keepFolder ? games.length + folders.findIndex(c => c.id === keepFolder) : games.findIndex(a => a.appid === keepGame);
          if (keepFolder && i < games.length) i = -1;
          select(i < 0 ? 0 : i, true, attach && restore && i === sel);
          return true;
        }
        if (attach) { select(sel, true, true); return true; }
      }
      stage.paint();
      return true;
    };
    const key = e => {
      if (!active || !node.isConnected || e.altKey || e.ctrlKey || e.metaKey || inTextField() || CC.isOpen() ||
          GameMenu.isOpen() || Library.isOpen() || Collections.isOpen() || doc.getElementById('ps5-about')) return false;
      const focus = doc.activeElement;
      if (focus?.closest('.LeftListSizableContainer, .uht8-6ZJUF0-, [role="menu"], [role="dialog"], select')) return false;
      // v1.13.0: vertical levels — 0 the rail, 1 the main actions (Play / Open folder…), 2 the cards
      // below (stats, achievements, or a folder's game previews). ↓ goes down, ↑ / Esc come back up.
      const view = node.classList.contains('ps5-folder-mode') ? folderView : node.querySelector('.ps5-overview');
      const visible = el => el && !el.hidden && el.getClientRects().length;
      const rows = [
        [...view.querySelectorAll('.ps5-home-actions > button')].filter(visible),
        [...view.querySelectorAll(node.classList.contains('ps5-folder-mode') ? '.ps5-folder-mini' : '.ps5-home-cards > *, .ps5-featured > .ps5-achievements')].filter(visible),
      ];
      const mark = el => {
        node.querySelectorAll('.ps5-subfocus').forEach(n => n.classList.remove('ps5-subfocus'));
        if (el) { el.classList.add('ps5-subfocus'); el.focus({ preventScroll: true }); el.scrollIntoView?.({ block: 'nearest', behavior: behavior() }); }
      };
      const toLevel = (l, idx = 0) => {
        level = l;
        if (!l) { mark(null); stage.rail.children[sel]?.focus({ preventScroll: true }); return; }
        const row = rows[l - 1];
        mark(row[Math.max(0, Math.min(idx, row.length - 1))]);
      };
      if (level && !focus?.closest?.('.ps5-subfocus')) level = 0;   // the mouse moved focus elsewhere
      if (e.key === 'ArrowDown') {
        const next = level === 0 ? (rows[0].length ? 1 : rows[1].length ? 2 : 0) : level === 1 && rows[1].length ? 2 : level;
        if (next !== level) { Sfx.play('move'); toLevel(next); }
        return true;
      }
      if (e.key === 'ArrowUp' || (e.key === 'Escape' && level)) {
        if (!level) return false;
        Sfx.play(e.key === 'Escape' ? 'back' : 'move');
        toLevel(level === 2 && rows[0].length ? 1 : 0);
        return true;
      }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && level) {
        const row = rows[level - 1], i = row.indexOf(focus.closest('.ps5-subfocus'));
        const j = Math.max(0, Math.min(row.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
        if (j !== i) { Sfx.play('move'); mark(row[j]); }
        return true;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const to = sel + (e.key === 'ArrowRight' ? 1 : -1);
        if (to >= 0 && to < total()) Sfx.play('select');
        select(to);
        return true;
      }
      if (e.key === 'Enter' && level === 2 && focus?.classList?.contains('ps5-folder-mini')) { focus.click(); return true; }
      if (e.key === 'Enter' && (focus === doc.body || focus === node || focus.closest('.ps5-tile[data-app], .ps5-tile[data-folder]'))) {
        const folder = folderAt(sel);
        if (folder) { openFolder(folder); return true; }
        if (!games[sel]) return false;
        const a = appById(games[sel].appid) || games[sel];
        Sfx.play('confirm');
        runAction(a, playState(a));
        return true;
      }
      return false;
    };
    onCleanup(unmount);
    return { update, unmount, key, get mounted() { return active && node.isConnected; }, get selected() { return games[sel]; } };
  })();

  /* ───────────────────────── PS5 Game Library ───────────────────────── */

  const Library = (() => {
    let node = null, open = false, tab = 'installed', sort = 'recent', query = '', showShortcuts = true, showHidden = false;
    let collection = null;   // v1.13.0: { id, name, apps, dynamic } — the grid shows one collection
    let list = [], shown = 0, io = null;
    const PAGE = 60;
    try {
      const saved = JSON.parse(localStorage.getItem('ps5-library') || '{}');
      if (saved.tab) tab = saved.tab;
      if (saved.sort) sort = saved.sort;
      if (typeof saved.showShortcuts === 'boolean') showShortcuts = saved.showShortcuts;
    } catch (e) { /* defaults */ }
    const save = () => { try { localStorage.setItem('ps5-library', JSON.stringify({ tab, sort, showShortcuts })); } catch (e) { /* not kept */ } };

    const build = () => {
      node = h('div', '', `
        <div class="ps5-lib-head">
          <h2 class="ps5-lib-title"></h2>
          <div class="ps5-lib-tabs" role="tablist">
            <button data-tab="installed" role="tab"></button>
            <button data-tab="all" role="tab"></button>
            <button data-tab="recent" role="tab"></button>
          </div>
          <button class="ps5-chip ps5-lib-colback" data-act="collections" type="button" hidden></button>
          <button class="ps5-chip ps5-lib-steamview" data-act="steam-view" type="button" hidden></button>
          <button class="ps5-btn-round ps5-lib-close" data-act="close">${icon('cross')}</button>
        </div>
        <div class="ps5-lib-tools">
          <label class="ps5-lib-search">${icon('search')}<input type="text" spellcheck="false" autocomplete="off"></label>
          <select class="ps5-lib-sort">
            <option value="recent"></option><option value="name"></option><option value="playtime"></option><option value="size"></option>
          </select>
          <button class="ps5-chip" data-filter="shortcuts"></button>
          <button class="ps5-chip" data-filter="hidden"></button>
          <span class="ps5-lib-count"></span>
        </div>
        <div class="ps5-lib-scroll"><div class="ps5-lib-grid" role="list"></div><div class="ps5-lib-more"></div></div>`);
      node.id = 'ps5-library';
      node.setAttribute('role', 'dialog');
      node.addEventListener('click', e => {
        const tb = e.target.closest('[data-tab]');
        if (tb) { tab = tb.dataset.tab; if (tab === 'recent') sort = 'recent'; save(); refresh(); return; }
        const f = e.target.closest('[data-filter]');
        if (f) {
          if (f.dataset.filter === 'shortcuts') showShortcuts = !showShortcuts;
          else showHidden = !showHidden;
          save(); refresh(); return;
        }
        if (e.target.closest('[data-act="close"]')) { Sfx.play('back'); close(); return; }
        if (e.target.closest('[data-act="collections"]')) { Sfx.play('back'); close(); Collections.open(true); return; }
        if (e.target.closest('[data-act="steam-view"]')) { const id = collection?.id; Sfx.play('back'); close(); Collections.steamView(id); return; }
        const play = e.target.closest('.ps5-gcard-play');
        if (play) {
          const app = appById(play.dataset.app);
          if (app) runAction(app, playState(app));
          return;
        }
        const card = e.target.closest('.ps5-gcard');
        if (card) { close(); Details.open(Number(card.dataset.app)); }
      });
      node.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.target.matches('.ps5-gcard')) { e.preventDefault(); e.target.click(); }
      });
      node.addEventListener('contextmenu', e => {
        const card = e.target.closest('.ps5-gcard');
        if (!card) return;
        e.preventDefault();
        GameMenu.open(appById(card.dataset.app), card);
      });
      const input = node.querySelector('.ps5-lib-search input');
      let qt = 0;
      input.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { query = input.value.trim().toLowerCase(); refresh(); }, 120); });
      node.querySelector('.ps5-lib-sort').addEventListener('change', e => { sort = e.target.value; save(); refresh(); });
      doc.body.appendChild(node);
      io = new IntersectionObserver(entries => { if (entries.some(en => en.isIntersecting)) renderMore(); }, { root: node.querySelector('.ps5-lib-scroll'), rootMargin: '600px' });
      io.observe(node.querySelector('.ps5-lib-more'));
    };

    const labels = () => {
      const t = T();
      node.querySelector('.ps5-lib-title').textContent = collection ? collection.name : t.library;
      node.classList.toggle('ps5-lib-collection', !!collection);
      const back = node.querySelector('[data-act="collections"]'), steam = node.querySelector('[data-act="steam-view"]');
      if (back) { back.textContent = t.collections; back.hidden = !collection; }
      if (steam) { steam.textContent = t.steamView; steam.hidden = !collection; }
      const tabs = { installed: t.tabInstalled, all: t.tabAll, recent: t.tabRecent };
      node.querySelectorAll('[data-tab]').forEach(b => {
        b.textContent = tabs[b.dataset.tab];
        b.classList.toggle('on', b.dataset.tab === tab);
        b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false');
      });
      const sorts = { recent: t.sortRecent, name: t.sortName, playtime: t.sortPlaytime, size: t.sortSize };
      node.querySelectorAll('.ps5-lib-sort option').forEach(o => { o.textContent = sorts[o.value]; });
      node.querySelector('.ps5-lib-sort').value = sort;
      node.querySelector('.ps5-lib-search input').placeholder = t.search;
      const fs = node.querySelector('[data-filter="shortcuts"]');
      fs.textContent = t.filterShortcuts; fs.classList.toggle('on', showShortcuts);
      const fh = node.querySelector('[data-filter="hidden"]');
      fh.textContent = t.filterHidden; fh.classList.toggle('on', showHidden);
      node.querySelector('[data-act="close"]').title = 'Esc';
    };

    const compute = () => {
      const o = S();
      if (collection) {
        const ids = new Set(collection.apps.map(a => a.appid));
        const fresh = collectionsList().find(c => c.id === collection.id);
        if (fresh) { collection = fresh; ids.clear(); fresh.apps.forEach(a => ids.add(a.appid)); }
        let l = allGames().filter(a => ids.has(a.appid) && (!query || String(a.display_name || '').toLowerCase().includes(query)));
        const by = { name: (a, b) => String(a.sort_as || a.display_name).localeCompare(String(b.sort_as || b.display_name)),
          playtime: (a, b) => (b.minutes_playtime_forever || 0) - (a.minutes_playtime_forever || 0),
          size: (a, b) => sizeOnDisk(b) - sizeOnDisk(a) }[sort] || ((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0));
        return l.slice().sort(by);
      }
      let l = allGames().filter(a => {
        const hidden = isHidden(o, a.appid);
        if (showHidden ? !hidden : hidden) return false;
        if (!showShortcuts && a.app_type === SHORTCUT) return false;
        if (tab === 'installed' && !isInstalled(a)) return false;
        if (tab === 'recent' && !a.rt_last_time_played) return false;
        if (query && !String(a.display_name || '').toLowerCase().includes(query)) return false;
        return true;
      });
      const by = {
        recent: (a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0) || String(a.sort_as || a.display_name).localeCompare(String(b.sort_as || b.display_name)),
        name: (a, b) => String(a.sort_as || a.display_name).localeCompare(String(b.sort_as || b.display_name)),
        playtime: (a, b) => (b.minutes_playtime_forever || 0) - (a.minutes_playtime_forever || 0),
        size: (a, b) => sizeOnDisk(b) - sizeOnDisk(a),
      }[sort] || (() => 0);
      l = l.slice().sort(by);
      if (tab === 'recent') l = l.slice(0, 60);
      return l;
    };

    const cardHTML = a => {
      const inst = isInstalled(a);
      const meta = sort === 'size' && inst ? fmtBytes(sizeOnDisk(a))
        : sort === 'playtime' ? (a.minutes_playtime_forever > 0 ? fmtPlaytime(a.minutes_playtime_forever) : '—')
        : a.rt_last_time_played ? fmtAgo(a.rt_last_time_played) : (inst ? T().installed : T().notInstalled);
      return `<div class="ps5-gcard${inst ? ' installed' : ''}" role="listitem" data-app="${a.appid}" tabindex="0" title="${esc(a.display_name)}">
        <div class="ps5-gcard-art"><img alt="" loading="lazy" decoding="async"><span class="ps5-gcard-fallback">${esc(a.display_name)}</span></div>
        <div class="ps5-gcard-name">${esc(a.display_name)}</div>
        <div class="ps5-gcard-meta">${esc(meta)}</div>
        <button class="ps5-gcard-play" data-app="${a.appid}" title="${esc(T()[playState(a)])}">${icon(playIcon(playState(a)))}</button>
      </div>`;
    };

    const renderMore = () => {
      if (!open || shown >= list.length) return;
      const grid = node.querySelector('.ps5-lib-grid');
      const slice = list.slice(shown, shown + PAGE);
      const frag = doc.createElement('template');
      frag.innerHTML = slice.map(cardHTML).join('');
      const cards = [...frag.content.querySelectorAll('.ps5-gcard')];
      grid.appendChild(frag.content);
      cards.forEach((c, i) => Cover.load(c, slice[i], false, false));
      shown += slice.length;
    };

    const refresh = () => {
      if (!node) return;
      labels();
      list = compute();
      shown = 0;
      node.querySelector('.ps5-lib-grid').innerHTML = list.length ? '' : `<div class="ps5-lib-empty">${esc(T().empty)}</div>`;
      node.querySelector('.ps5-lib-count').textContent = T().games(list.length);
      node.querySelector('.ps5-lib-scroll').scrollTop = 0;
      renderMore();
    };

    const placeBelowTitleBar = () => {
      const tb = doc.querySelector('.TitleBar');
      const top = tb ? Math.round(tb.getBoundingClientRect().bottom) : 32;
      root.style.setProperty('--ps5-top', Math.max(0, top) + 'px');
    };

    const openFn = (opts = {}) => {
      if (!S()) return;
      CC.close();
      collection = opts.collection || null;
      if (!node) build();
      placeBelowTitleBar();
      if (!open) WebView.hold();
      open = true;
      node.classList.add('open');
      root.classList.add('ps5-library-open');
      refresh();
      // Keep the decoded art behind the grid so closing it never flashes to black.
      const input = node.querySelector('.ps5-lib-search input');
      if (opts.focusSearch) setTimeout(() => input.focus(), 60);
      else node.focus && node.focus();
    };
    const close = () => {
      if (!open) return;
      open = false;
      collection = null;
      node.classList.remove('open');
      root.classList.remove('ps5-library-open');
      WebView.release();
      // drop the rendered cards so the images are released
      setTimeout(() => { if (!open && node) node.querySelector('.ps5-lib-grid').innerHTML = ''; }, 400);
      Shell.soon();
    };
    onCleanup(() => { if (io) io.disconnect(); if (open) WebView.release(); if (node) node.remove(); root.classList.remove('ps5-library-open'); });
    return { open: openFn, close, toggle: () => (open ? close() : openFn()), isOpen: () => open, get collection() { return collection; } };
  })();

  /* ───────────────────────── v1.13.0: Collections page (folders 2×2) ─────────────────────────
     Opens over Steam's own /library/collections page (and /library/collection/<id>), which stays
     underneath with all its tools: "Steam view" closes ours for that visit; the "Collections page"
     option turns the takeover off for good. Folders open in the PS5 Game Library grid. */
  const Collections = (() => {
    let node = null, open = false, filter = 'all', dismissed = '', autoFor = '';
    const build = () => {
      node = h('div', '', `
        <div class="ps5-lib-head">
          <h2 class="ps5-lib-title"></h2>
          <div class="ps5-lib-tabs" role="tablist">
            <button data-cfilter="all" role="tab"></button><button data-cfilter="nonempty" role="tab"></button><button data-cfilter="10" role="tab"></button>
          </div>
          <button class="ps5-chip" data-act="steam-view" type="button"></button>
          <button class="ps5-btn-round ps5-lib-close" data-act="close" type="button">${icon('cross')}</button>
        </div>
        <div class="ps5-lib-scroll"><div class="ps5-col-grid" role="list"></div></div>`);
      node.id = 'ps5-col-hub';
      node.setAttribute('role', 'dialog');
      node.tabIndex = -1;
      node.addEventListener('click', e => {
        const f = e.target.closest('[data-cfilter]');
        if (f) { filter = f.dataset.cfilter; Sfx.play('move'); render(); return; }
        if (e.target.closest('[data-act="close"]')) { Sfx.play('back'); close(); return; }
        if (e.target.closest('[data-act="steam-view"]')) { Sfx.play('back'); steamView(); return; }
        const tile = e.target.closest('[data-folder]');
        if (tile) openFolder(collectionsList().find(c => c.id === tile.dataset.folder));
      });
      node.addEventListener('keydown', e => {
        const tiles = [...node.querySelectorAll('.ps5-col-grid [data-folder]')];
        const i = tiles.indexOf(doc.activeElement);
        const cols = Math.max(1, Math.round(node.querySelector('.ps5-col-grid').clientWidth / ((tiles[0]?.offsetWidth || 200) + 18)));
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
        if (step && tiles.length) {
          e.preventDefault(); e.stopPropagation();
          const j = i < 0 ? 0 : Math.max(0, Math.min(tiles.length - 1, i + step));
          if (j !== i) Sfx.play('move');
          tiles[j].focus();
        } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); Sfx.play('back'); close(); }
      });
      doc.body.appendChild(node);
    };
    const render = () => {
      const t = T();
      node.querySelector('.ps5-lib-title').textContent = t.collections;
      node.querySelector('[data-act="steam-view"]').textContent = t.steamView;
      const labels = { all: t.colAll, nonempty: t.colNonEmpty, 10: t.col10 };
      node.querySelectorAll('[data-cfilter]').forEach(b => { b.textContent = labels[b.dataset.cfilter]; b.classList.toggle('on', b.dataset.cfilter === filter); });
      const list = collectionsList().filter(c => filter === 'all' || (filter === 'nonempty' ? c.apps.length > 0 : c.apps.length >= 10));
      const grid = node.querySelector('.ps5-col-grid');
      grid.innerHTML = list.length ? list.map((c, i) => folderTile(c, i)).join('') : `<div class="ps5-lib-empty">${esc(t.empty)}</div>`;
      grid.querySelectorAll('[data-folder]').forEach((tile, i) => { tile.tabIndex = 0; tile.setAttribute('role', 'listitem'); paintFolderTile(tile, list[i]); });
      const first = list.find(c => c.apps.length)?.apps[0];
      if (first) { const art = artFor(first); Bg.set('collections:' + first.appid, uniq([...art.hero, ...art.landscape].filter(u => typeof u === 'string'))); }
    };
    const openFn = (byUser = false) => {
      if (!S()) return;
      CC.close(); Library.close();
      if (!node) build();
      if (!open) WebView.hold();
      open = true;
      root.style.setProperty('--ps5-top', Math.round((doc.querySelector('.TitleBar') || { getBoundingClientRect: () => ({ bottom: 32 }) }).getBoundingClientRect().bottom) + 'px');
      node.classList.add('open');
      root.classList.add('ps5-library-open');
      if (byUser) Sfx.play('open');
      render();
      setTimeout(() => (node.querySelector('.ps5-col-grid [data-folder]') || node).focus({ preventScroll: true }), 60);
    };
    const close = () => {
      if (!open) return;
      open = false;
      node.classList.remove('open');
      root.classList.remove('ps5-library-open');
      WebView.release();
      setTimeout(() => { if (!open && node) node.querySelector('.ps5-col-grid').innerHTML = ''; }, 400);
      Shell.soon();
    };
    const openFolder = c => { if (!c) return; Sfx.play('open'); close(); Library.open({ collection: c }); };
    // back to Steam's own collections UI for this visit (it is underneath, untouched)
    const steamView = id => { dismissed = currentPath(); close(); if (id) dismissed = '/library/collection/' + id; };
    // called on every Shell tick: take over Steam's collections pages unless dismissed / turned off
    const route = path => {
      if (cssVar('--ps5-collections') === 'steam') return;
      const m = /^\/library\/collection\/([^/?#]+)/.exec(path || '');
      const onHub = /^\/library\/collections\/?$/.test(path || '');
      if (!m && !onHub) { dismissed = ''; autoFor = ''; return; }
      if (path === dismissed || autoFor === path) return;
      autoFor = path;
      if (onHub) { if (!open) openFn(); return; }
      const c = collectionsList().find(x => x.id === decodeURIComponent(m[1]));
      if (c && Library.collection?.id !== c.id) { close(); Library.open({ collection: c }); }
    };
    onCleanup(() => { if (open) WebView.release(); if (node) node.remove(); });
    return { open: openFn, close, isOpen: () => open, openFolder, steamView, route };
  })();

  /* ───────────────────────── Control Center ───────────────────────── */

  const CC = (() => {
    let node = null, open = false, section = 'profile', unDownloads = null, overview = null, confirmAct = '', confirmTimer = 0;
    const SECTIONS = ['home', 'profile', 'friends', 'notifications', 'voice', 'music', 'downloads', 'settings', 'power'];
    const ICONS = { home: 'home', profile: 'user', friends: 'friends', notifications: 'bell', voice: 'mic', music: 'music', downloads: 'download', settings: 'gear', power: 'power' };

    const build = () => {
      node = h('div', '', `
        <div class="ps5-cc-backdrop" data-act="close"></div>
        <div class="ps5-cc-panel">
          <div class="ps5-cc-card"></div>
          <div class="ps5-cc-row" role="toolbar"></div>
        </div>`);
      node.id = 'ps5-cc';
      node.setAttribute('role', 'dialog');
      node.addEventListener('click', onClick);
      doc.body.appendChild(node);
    };

    const row = () => {
      const t = T();
      const names = { home: 'Home', profile: t.profile, friends: t.friends, notifications: t.notifications, voice: t.voice, music: t.music, downloads: t.downloads, settings: t.settings, power: t.power };
      if (lang() === 'ru') names.home = 'Главная';
      node.querySelector('.ps5-cc-row').innerHTML = SECTIONS.map(s =>
        `<button class="ps5-cc-icon${s === section ? ' on' : ''}" data-sec="${s}" title="${esc(names[s])}" aria-label="${esc(names[s])}">${icon(ICONS[s])}<span>${esc(names[s])}</span></button>`).join('');
    };

    const btn = (act, label, ico, extra = '') => `<button class="ps5-cc-btn ${extra}" data-act="${act}">${ico ? icon(ico) : ''}<span>${esc(label)}</span></button>`;

    const friendsData = () => {
      const fa = friendsApp();
      const all = safe(() => fa.FriendStore.all_friends, []) || [];
      const out = [];
      for (const f of all) {
        const p = f && f.persona;
        if (!p) continue;
        const state = Number(p.m_ePersonaState) || 0;
        const gameId = safe(() => p.m_unGamePlayedAppID || (p.m_gameid && Number(p.m_gameid)), 0) || 0;
        const game = safe(() => p.m_strGameExtraInfo, '') || (gameId ? safe(() => appById(gameId).display_name, '') : '');
        if (state === 0 && !game) continue;
        out.push({
          name: safe(() => f.display_name, '') || p.m_strPlayerName || '',
          avatar: p.avatar_url_medium || p.avatar_url || '',
          state, game,
          id: safe(() => p.m_steamid.ConvertTo64BitString(), '') || safe(() => f.steamid64, '') || '',
        });
      }
      out.sort((a, b) => (b.game ? 1 : 0) - (a.game ? 1 : 0) || a.name.localeCompare(b.name));
      return out;
    };

    // the balance Steam shows in its account button (.AccountMenu .WalletBalance), still in the DOM when hidden
    const wallet = () => ((doc.querySelector('.TitleBarControls .AccountMenu .WalletBalance, .AccountMenu .WalletBalance') || {}).textContent || '').trim();

    const STATE_NAME = s => { const t = T(); return [t.offline, t.online, t.busy, t.away, t.away, t.online, t.online, t.invisible][s] || t.online; };

    const card = () => {
      const t = T();
      const c = node.querySelector('.ps5-cc-card');
      let html = '';
      if (section === 'home') {
        const g = Details.selected || Home.selected || allGames().filter(a => a.rt_last_time_played).sort((a, b) => b.rt_last_time_played - a.rt_last_time_played)[0];
        html = `<h3>Home</h3><div class="ps5-cc-actions">
          ${btn('nav-home', lang() === 'ru' ? 'Главный экран' : 'Home Screen', 'home')}
          ${btn('library', t.library, 'grid')}
          ${g ? btn('play-last', `${t[playState(g)]}: ${g.display_name}`, playIcon(playState(g)), 'primary') : ''}
        </div>`;
        if (g) c.dataset.app = g.appid;
      } else if (section === 'profile') {
        const me = Topbar.selfPersona();
        html = `<div class="ps5-cc-profile">
            <div class="ps5-cc-avatar">${me && me.avatar ? `<img src="${esc(me.avatar)}" alt="">` : icon('user')}<span class="ps5-dot" data-state="${me ? me.state : ''}"></span></div>
            <div><h3>${esc(me ? me.name : t.profile)}</h3><div class="ps5-cc-sub">${esc(me ? STATE_NAME(me.state) : '')}${me && me.level ? ` · Lv ${me.level}` : ''}</div></div>
          </div>
          <div class="ps5-cc-actions">
            ${btn('status-online', t.online, '', 'status s1')}${btn('status-away', t.away, '', 'status s3')}${btn('status-busy', t.busy, '', 'status s2')}${btn('status-invisible', t.invisible, '', 'status s7')}${btn('status-offline', t.offline, '', 'status s0')}
          </div>
          <div class="ps5-cc-actions">
            ${btn('profile', t.viewProfile, 'user', 'primary')}${btn('my-games', t.myGames, 'grid')}${btn('my-achievements', t.myAchievements, 'trophy')}${btn('my-friends', t.myFriends, 'friends')}${btn('my-badges', t.badges, '')}
          </div>
          <div class="ps5-cc-subhead">${esc(t.account)}${wallet() ? ` · <span class="ps5-cc-wallet">${esc(t.walletBalance)}: ${esc(wallet())}</span>` : ''}</div>
          <div class="ps5-cc-actions">
            ${btn('account', t.accountDetails, 'gear')}${btn('wallet', t.wallet, '')}${btn('store-prefs', t.storePrefs, '')}${btn('language', t.language, '')}${btn('changeuser', t.changeUser, 'swap')}
          </div>`;
      } else if (section === 'friends') {
        const fr = friendsData();
        html = `<h3>${esc(t.friends)} <small>${esc(t.friendsOnline(fr.length))}</small></h3>
          <div class="ps5-cc-friends">${fr.length ? fr.slice(0, 24).map(f => `
            <button class="ps5-cc-friend" data-act="chat" data-id="${esc(f.id)}" title="${esc(f.name)}">
              <span class="ps5-cc-favatar">${f.avatar ? `<img src="${esc(f.avatar)}" alt="" loading="lazy">` : icon('user')}<span class="ps5-dot" data-state="${f.state}"></span></span>
              <span class="ps5-cc-fname">${esc(f.name)}</span>
              <span class="ps5-cc-fgame">${esc(f.game ? f.game : STATE_NAME(f.state))}</span>
            </button>`).join('') : `<div class="ps5-cc-empty">${esc(t.noFriendsOnline)}</div>`}</div>
          <div class="ps5-cc-actions">${btn('friends', t.openFriends, 'friends', 'primary')}</div>`;
      } else if (section === 'notifications') {
        html = `<h3>${esc(t.notifications)}</h3><p class="ps5-cc-text">${esc(t.notifHint)}</p>
          <div class="ps5-cc-actions">${btn('notifications', t.openNotifications, 'bell', 'primary')}${btn('community-notifs', t.communityNotifs, '')}</div>`;
      } else if (section === 'voice') {
        html = `<h3>${esc(t.voice)}</h3><p class="ps5-cc-text">${esc(t.voiceHint)}</p>
          <div class="ps5-cc-actions">${btn('friends', t.openChat, 'mic', 'primary')}${btn('voice-settings', t.voiceSettings, 'gear')}</div>`;
      } else if (section === 'music') {
        html = `<h3>${esc(t.music)}</h3><p class="ps5-cc-text">${esc(t.musicHint)}</p>
          <div class="ps5-cc-actions">${btn('soundtracks', t.soundtracks, 'music', 'primary')}${btn('musicplayer', t.musicPlayer, '')}</div>`;
      } else if (section === 'downloads') {
        html = `<h3>${esc(t.downloads)}</h3><div class="ps5-cc-dl">${downloadsHTML()}</div>
          <div class="ps5-cc-actions">${btn('downloads', t.openDownloads, 'download', 'primary')}</div>`;
      } else if (section === 'settings') {
        html = `<h3>${esc(t.settings)}</h3><p class="ps5-cc-text">${esc(t.steamSettingsHint)}</p>
          <div class="ps5-cc-actions">${btn('settings', t.steamSettings, 'gear', 'primary')}${btn('bigpicture', t.bigPicture, 'tv')}</div>`;
      } else if (section === 'power') {
        const c2 = a => (confirmAct === a ? ' confirm' : '');
        html = `<h3>${esc(t.power)}</h3>${confirmAct ? `<p class="ps5-cc-text warn">${esc(t.confirm)}</p>` : ''}
          <div class="ps5-cc-actions">
            ${btn('restart', t.restart, 'restart', c2('restart'))}${btn('exit', t.exit, 'power', 'danger' + c2('exit'))}
            ${btn('changeuser', t.changeUser, 'swap')}${btn('offline', t.goOffline, 'cloud')}${btn('bigpicture', t.bigPicture, 'tv')}
          </div>`;
      }
      c.innerHTML = html;
      c.dataset.section = section;
    };

    const downloadsHTML = () => {
      const t = T();
      const ov = overview;
      if (!ov || !ov.update_appid || ov.update_state === 'None') return `<div class="ps5-cc-empty">${esc(t.noDownloads)}</div>`;
      const app = appById(ov.update_appid);
      const total = Number(ov.update_bytes_to_download) || 0;
      const done = Number(ov.update_bytes_downloaded) || 0;
      const pct = total ? Math.min(100, Math.round(done / total * 100)) : 0;
      const speed = Number(ov.update_network_bytes_per_second) || 0;
      return `<div class="ps5-cc-dlrow">
          <div class="ps5-cc-dlname">${esc(app ? app.display_name : '#' + ov.update_appid)}</div>
          <div class="ps5-bar big"><i style="width:${pct}%"></i></div>
          <div class="ps5-cc-dlmeta">${ov.paused ? esc(t.paused) : `${pct}% · ${fmtBytes(done)} / ${fmtBytes(total)} · ${fmtBytes(speed)}/s`}${!ov.paused && ov.update_seconds_remaining > 0 ? ` · ${fmtTime(ov.update_seconds_remaining)} ${esc(t.remaining)}` : ''}</div>
        </div>`;
    };

    // the CC only listens to the shared Downloads module while it is open
    const watchDownloads = on => {
      if (on && !unDownloads) {
        overview = Downloads.overview;
        unDownloads = Downloads.on(ov => {
          overview = ov;
          const box = open && section === 'downloads' && node.querySelector('.ps5-cc-dl');
          if (box) box.innerHTML = downloadsHTML();
        });
      } else if (!on && unDownloads) { unDownloads(); unDownloads = null; }
    };

    const clickNotificationBell = () => {
      const sel = ['.TitleBarControls [class*="Notification"]', '.TitleBarControls [class*="notification"]', '[class*="NotificationButton"]', '[class*="NotificationsButton"]'];
      for (const s of sel) {
        const b = doc.querySelector(s);
        if (b && typeof b.click === 'function') { b.click(); return true; }
      }
      return false;
    };

    const armConfirm = act => {
      if (confirmAct === act) { confirmAct = ''; clearTimeout(confirmTimer); return true; }
      confirmAct = act;
      clearTimeout(confirmTimer);
      confirmTimer = setTimeout(() => { confirmAct = ''; if (open && section === 'power') card(); }, 4000);
      card();
      return false;
    };

    const onClick = e => {
      const sec = e.target.closest('[data-sec]');
      if (sec) { setSection(sec.dataset.sec); return; }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      const sc = SC();
      const shut = () => close();
      switch (act) {
        case 'close': shut(); break;
        case 'nav-home': shut(); Library.close(); navigate('/library/home'); break;
        case 'library': shut(); Library.open(); break;
        case 'play-last': { const app = appById(node.querySelector('.ps5-cc-card').dataset.app); if (app) runAction(app, playState(app)); shut(); break; }
        case 'status-online': steamURL('steam://friends/status/online'); setTimeout(card, 400); break;
        case 'status-away': steamURL('steam://friends/status/away'); setTimeout(card, 400); break;
        case 'status-busy': steamURL('steam://friends/status/busy'); setTimeout(card, 400); break;
        case 'status-invisible': steamURL('steam://friends/status/invisible'); setTimeout(card, 400); break;
        case 'status-offline': steamURL('steam://friends/status/offline'); setTimeout(card, 400); break;
        case 'profile': shut(); openWeb('https://steamcommunity.com/my/'); break;
        case 'my-games': shut(); openWeb('https://steamcommunity.com/my/games/?tab=all'); break;
        case 'my-achievements': shut(); openWeb('https://steamcommunity.com/my/achievements/'); break;
        case 'my-friends': shut(); openWeb('https://steamcommunity.com/my/friends/'); break;
        case 'my-badges': shut(); openWeb('https://steamcommunity.com/my/badges/'); break;
        case 'account': shut(); openWeb('https://store.steampowered.com/account/'); break;
        case 'wallet': shut(); openWeb('https://store.steampowered.com/account/history/'); break;
        case 'store-prefs': shut(); openWeb('https://store.steampowered.com/account/preferences/'); break;
        case 'language': shut(); steamURL('steam://settings/interface'); break;
        case 'friends': shut(); steamURL('steam://open/friends'); break;
        case 'chat': shut(); if (b.dataset.id) steamURL('steam://friends/message/' + b.dataset.id); else steamURL('steam://open/friends'); break;
        case 'notifications': shut(); if (!clickNotificationBell()) openWeb('https://steamcommunity.com/my/notifications'); break;
        case 'community-notifs': shut(); openWeb('https://steamcommunity.com/my/notifications'); break;
        case 'voice-settings': shut(); steamURL('steam://settings/voice'); break;
        case 'soundtracks': shut(); steamURL('steam://open/library/view/soundtracks'); break;
        case 'musicplayer': shut(); steamURL('steam://open/musicplayer'); break;
        case 'downloads': shut(); steamURL('steam://open/downloads'); break;
        case 'settings': shut(); steamURL('steam://open/settings'); break;
        case 'bigpicture': shut(); steamURL('steam://open/bigpicture'); break;
        case 'changeuser': shut(); steamURL('steam://changeuser'); break;
        case 'offline': shut(); steamURL('steam://open/gooffline'); break;
        case 'restart':
          if (armConfirm('restart')) { try { sc.User.StartRestart(false); } catch (err) { console.warn('[PS5] restart', err); } }
          break;
        case 'exit':
          if (armConfirm('exit')) { try { sc.User.StartShutdown(false); } catch (err) { steamURL('steam://exit'); } }
          break;
        default: break;
      }
    };

    const setSection = s => {
      section = s;
      confirmAct = '';
      node.querySelectorAll('.ps5-cc-icon').forEach(b => b.classList.toggle('on', b.dataset.sec === s));
      const c = node.querySelector('.ps5-cc-card');
      c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap');
      card();
    };

    const openFn = s => {
      if (!node) build();
      Library.close();
      if (s) section = s;
      if (!open) WebView.hold();
      open = true;
      const tb = doc.querySelector('.TitleBar');
      root.style.setProperty('--ps5-top', Math.max(0, Math.round(tb ? tb.getBoundingClientRect().bottom : 32)) + 'px');
      row();
      card();
      watchDownloads(true);
      node.classList.add('open');
      root.classList.add('ps5-cc-open');
      const focus = node.querySelector('.ps5-cc-icon.on');
      if (focus) setTimeout(() => focus.focus({ preventScroll: true }), 30);
    };
    const close = () => {
      if (!open) return;
      open = false;
      confirmAct = '';
      node.classList.remove('open');
      root.classList.remove('ps5-cc-open');
      watchDownloads(false);
      WebView.release();
    };
    const key = e => {
      if (!open) return false;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const i = SECTIONS.indexOf(section) + (e.key === 'ArrowRight' ? 1 : -1);
        setSection(SECTIONS[(i + SECTIONS.length) % SECTIONS.length]);
        const f = node.querySelector('.ps5-cc-icon.on');
        if (f) f.focus({ preventScroll: true });
        return true;
      }
      return false;
    };
    // the friends card refreshes while it is on screen
    every(() => { if (open && !doc.hidden && section === 'friends') card(); }, 15000);
    onCleanup(() => { watchDownloads(false); clearTimeout(confirmTimer); if (open) WebView.release(); if (node) node.remove(); root.classList.remove('ps5-cc-open'); });
    return { open: openFn, close, toggle: s => (open ? close() : openFn(s)), isOpen: () => open, key };
  })();

  /* ───────────────────────── game actions menu ("…") ─────────────────────────
     v1.1.0's "…" on the Home Screen navigated to Steam's game page and the theme then
     injected its own strip (cards, about, screenshots) under Steam's play bar, while the
     sidebar came back: two views of one game, a second scroller and the game list.
     Now "…" opens this menu — one instance, anchored to the button, kept inside the
     window — and every entry is a real Steam action. The game page itself is only
     opened on purpose ("Game hub" entry, double-click on a tile). */

  const GameMenu = (() => {
    let node = null, forApp = null, anchorEl = null;
    const close = () => {
      if (!node || node.hidden) return false;
      node.hidden = true;
      node.classList.remove('open');
      forApp = null;
      if (anchorEl) { anchorEl.setAttribute('aria-expanded', 'false'); try { anchorEl.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
      anchorEl = null;
      return true;
    };
    const items = app => {
      const t = T();
      const state = playState(app);
      const steamApp = app.app_type !== SHORTCUT;
      const inst = isInstalled(app);
      return [
        { act: 'run', ico: playIcon(state), label: t[state], primary: true },
        { act: 'hub', ico: 'controller', label: t.details },
        { act: 'native', ico: 'home', label: t.native },
        steamApp && { act: 'store', ico: 'bag', label: t.storePage },
        steamApp && { act: 'achievements', ico: 'trophy', label: t.myAchievements },
        { act: 'screenshots', ico: 'image', label: t.screenshots },
        steamApp && { act: 'hubweb', ico: 'friends', label: t.communityHub },
        { sep: true },
        { act: 'controller', ico: 'controller2', label: t.controllerLayout },
        inst && { act: 'shortcut', ico: 'link', label: t.desktopShortcut },
        { act: 'properties', ico: 'gear', label: t.properties },
        inst && steamApp && { act: 'uninstall', ico: 'trash', label: t.uninstall, danger: true },
      ].filter(Boolean);
    };
    const build = () => {
      node = h('div', '');
      node.id = 'ps5-gamemenu';
      node.setAttribute('role', 'menu');
      node.hidden = true;
      node.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (!b || !forApp) return;
        const app = appById(forApp.appid) || forApp;
        const id = app.appid;
        const sc = SC();
        close();
        try {
          switch (b.dataset.act) {
            case 'run': runAction(app, playState(app)); break;
            case 'hub': Details.open(id); break;
            case 'native': Details.native(id); break;
            case 'store': try { sc.Apps.ShowStore(id); } catch (err) { openWeb('https://store.steampowered.com/app/' + id + '/'); } break;
            case 'achievements': openWeb('https://steamcommunity.com/my/stats/' + id + '/achievements/'); break;
            case 'screenshots': openMedia(app); break;
            case 'hubweb': openWeb('https://steamcommunity.com/app/' + id + '/'); break;
            case 'controller': sc.Apps.ShowControllerConfigurator(id); break;
            case 'shortcut': sc.Apps.CreateDesktopShortcutForApp(id); snack(T().shortcutDone); break;
            case 'properties': sc.Apps.OpenAppSettingsDialog(id, ''); break;
            case 'uninstall': try { sc.Installs.OpenUninstallWizard([id], false); } catch (err) { steamURL('steam://uninstall/' + id); } break;
            default: break;
          }
        } catch (err) { console.warn('[PS5] game action failed', b.dataset.act, err); }
      });
      node.addEventListener('keydown', e => {
        const list = [...node.querySelectorAll('[data-act]')];
        const i = list.indexOf(doc.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0]).focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); (list[i - 1] || list[list.length - 1]).focus(); }
        else if (e.key === 'Tab') { close(); }
      });
      doc.body.appendChild(node);
    };
    const open = (app, anchor) => {
      if (!app) return;
      if (!node) build();
      if (!node.hidden && forApp && forApp.appid === app.appid) { close(); return; }
      forApp = app;
      anchorEl = anchor || null;
      node.innerHTML = `<div class="ps5-gm-head">${esc(app.display_name)}</div>` + items(app).map(it => it.sep
        ? '<div class="ps5-gm-sep" role="separator"></div>'
        : `<button class="ps5-gm-item${it.primary ? ' primary' : ''}${it.danger ? ' danger' : ''}" role="menuitem" data-act="${it.act}">${icon(it.ico)}<span>${esc(it.label)}</span></button>`).join('');
      node.hidden = false;
      // position: under the button when it fits, above it otherwise; always inside the window
      const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2 };
      const w = node.offsetWidth, hgt = node.offsetHeight, pad = 12;
      let left = Math.min(Math.max(pad, r.left), innerWidth - w - pad);
      let top = r.bottom + 10;
      if (top + hgt > innerHeight - pad) top = Math.max(pad, r.top - hgt - 10);
      node.style.left = left + 'px';
      node.style.top = top + 'px';
      node.classList.remove('open'); void node.offsetWidth; node.classList.add('open');
      if (anchorEl) anchorEl.setAttribute('aria-expanded', 'true');
      const first = node.querySelector('[data-act]');
      if (first) first.focus({ preventScroll: true });
    };
    // a click anywhere else closes it
    listen(doc, 'pointerdown', e => { if (node && !node.hidden && !node.contains(e.target) && !(anchorEl && anchorEl.contains(e.target))) close(); }, true);
    listen(window, 'blur', () => close());
    listen(window, 'resize', () => close(), { passive: true });
    onCleanup(() => { if (node) node.remove(); node = null; });
    return { open, close, isOpen: () => !!(node && !node.hidden) };
  })();

  // Some builds keep media and community controllers on Steam's mounted app page only.
  // Inspect just the ancestry of a known app element. No component tree or state is modified.
  const appComponent = (el, extract) => safe(() => {
    if (!el) return null;
    const key = Object.keys(el).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    let f = key && el[key];
    for (let i = 0; f && i < 30; i++, f = f.return) {
      const value = extract(f.memoizedProps || {}, f.stateNode);
      if (value) return value;
    }
    return null;
  }, null);

  const HubSections = (hub, page, app, signal) => {
    const t = T();
    const below = h('div', 'ps5-below', `
      <div class="ps5-extras"></div>
      <div class="ps5-carousels"></div>
      <section class="ps5-community"></section>`);
    const up = h('button', 'ps5-up', icon('up'));
    up.title = t.top;
    up.setAttribute('aria-label', t.top);
    up.hidden = true;
    hub.append(below, up);
    // A sticky inline button uses the hub scrollport, so the Steam bars stay usable.
    up.addEventListener('click', () => hub.scrollTo({ top: 0, behavior: behavior() }));
    const active = () => !signal.aborted && hub.isConnected && !doc.hidden;
    const observers = new Map(), refresh = [];
    const io = new IntersectionObserver(entries => {
      if (!active()) return;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const fn = observers.get(entry.target);
        if (fn) {
          io.unobserve(entry.target);
          observers.delete(entry.target);
          fn();
        }
      }
    }, { root: hub, rootMargin: '0px' });
    const lazy = (el, fn) => {
      observers.set(el, fn);
      io.observe(el);
    };
    const context = { app, id: app.appid, hub, page, below, active, lazy, signal, refresh, t };
    const onScroll = () => { up.hidden = hub.scrollTop < hub.clientHeight * .6; };
    hub.addEventListener('scroll', onScroll, { passive: true });
    const visible = () => {
      if (!active()) return;
      for (const el of observers.keys()) { io.unobserve(el); io.observe(el); }
      refresh.forEach(fn => fn());
    };
    doc.addEventListener('visibilitychange', visible);
    signal.addEventListener('abort', () => {
      doc.removeEventListener('visibilitychange', visible);
      io.disconnect();
      observers.clear();
      refresh.length = 0;
    }, { once: true });
    mountMedia(context);
    if (isStoreApp(app)) {
      mountCarousels(context);
      mountCommunity(context);
    }
    let last = 0;
    const update = () => {
      if (!active() || Date.now() - last < 1800) return;
      last = Date.now();
      for (const fn of refresh) safe(fn);
    };
    return { update };
  };

  /* ───────────────────────── recordings, screenshots and trading cards ───────────────────────── */

  const openMedia = (app, item) => {
    const media = safe(() => store('tempNavStore').GetNavigator().Media, null);
    const gameid = gameIdOf(app), filter = { listSource: { type: 'app', gameid } };
    try {
      if (item?.type === 'clip' && item.id && media?.Clip) { media.Clip({ state: { id: item.id } }); return; }
      if (item?.type === 'recording' && media?.Recording) { media.Recording({ state: { gameid } }); return; }
      if (item?.type === 'screenshot' && item.id && media?.Screenshot) {
        media.Screenshot({ state: { id: item.id, filter } });
        return;
      }
      if (item?.element?.isConnected) { item.element.click(); return; }
      if (media?.Grid) { media.Grid({ state: { filter } }); return; }
    } catch (e) { /* legacy media manager */ }
    try { SC().Apps.BrowseScreenshotsForApp(String(app.appid)); }
    catch (e) { steamURL('steam://open/screenshots'); }
  };

  const shotItem = (s, gameid) => {
    if (!s || s.strGameID && String(s.strGameID) !== gameid) return null;
    const src = s.strUrl || s.strThumbnailURL || s.thumbnail_url;
    const url = picture(src && !src.includes('://') ? 'https://steamloopback.host/' + src.replace(/^\x2f/, '') : src);
    const handle = s.hHandle ?? s.local?.hHandle;
    const id = s.id || (s.bUploaded && s.ugcHandle ? s.ugcHandle : handle != null ? gameid + '_' + handle : '');
    return url && !s.spoiler_tag && !s.remote?.spoiler_tag ? { type: 'screenshot', url, id, date: s.rtCreated || s.nCreated || 0 } : null;
  };

  const nativeMedia = (page, gameid) => {
    const section = page.querySelector('.C7Z0ls42HrA-, .ScreenshotsSection, .AppDetailsMedia, [data-feature="media"]');
    const grid = section?.querySelector('._0aqDBuJsqt4-, .ScreenshotGrid, .MediaGrid, [role="grid"]');
    if (!grid) return null;
    const items = [];
    for (const element of [...grid.children].slice(0, 5)) {
      const props = appComponent(element, p => (p.screenshot || p.clip || p.highlights || p.mediaID) && p);
      const img = element.querySelector('img'), clip = props?.clip;
      let item = shotItem(props?.screenshot, gameid);
      if (clip && (!clip.game_id || String(clip.game_id) === gameid)) {
        item = { type: 'clip', id: clip.clip_id, url: picture(clip.thumbnail_url), duration: Number(clip.duration_ms) / 1000 };
      } else if (props?.highlights || props?.mediaID) {
        item = { type: 'recording', url: picture(img?.currentSrc || img?.src) };
      } else if (!props && img) {
        item = { type: 'media', url: picture(img.currentSrc || img.src) };
      }
      if (item) items.push({ ...item, element });
    }
    // The native Manage Media button includes Steam's de-duplicated total for this app.
    const action = grid.nextElementSibling || grid.parentElement?.nextElementSibling;
    const countText = action?.textContent?.trim() || '';
    const n = countText.length <= 180 && countText.match(/[\d][\d \u00a0\u202f.,]*/g);
    const value = n?.length === 1 ? Number(n[0].replace(/\D/g, '')) : null;
    const total = Number.isSafeInteger(value) && value >= items.length ? value : null;
    return { items, total };
  };

  const loadShots = async (app, signal) => request(signal, async inner => {
    const id = app.appid, sc = SC(), gameid = gameIdOf(app);
    let shots = null;
    try { shots = await sc.Apps.GetScreenshotsInTimeRange(id, 0, 0); } catch (e) { /* alternate bridge */ }
    if (!Array.isArray(shots)) {
      // Avoid a global scan for large collections. The native manager remains available.
      const n = await sc.Screenshots.GetAllAppsLocalScreenshotsCount();
      if (inner.aborted || !Number.isInteger(n) || n > 400) return null;
      const all = n ? await sc.Screenshots.GetAllAppsLocalScreenshotsRange(0, n - 1) : [];
      shots = all.filter(s => String(s.strGameID) === gameid);
    }
    if (inner.aborted) return null;
    const recent = [];
    let total = 0;
    for (const s of shots) {
      const item = shotItem(s, gameid);
      if (!item) continue;
      total++;
      if (recent.length >= 5 && recent[4].date > item.date) continue;
      recent.push(item);
      recent.sort((a, b) => b.date - a.date);
      if (recent.length > 5) recent.pop();
    }
    return { items: recent, total };
  });

  const mountMedia = ctx => {
    const { below, app, id, page, lazy, signal, refresh, active, t } = ctx;
    const row = below.querySelector('.ps5-extras');
    const media = h('section', 'ps5-media ps5-glass', `
      <button class="ps5-extra-heading" type="button" data-media="grid" title="${esc(t.goMedia)}">
        ${icon('media')}<h2>${esc(t.media)}</h2><span class="ps5-media-count"></span>${icon('expand')}</button>
      <div class="ps5-previews"></div>`);
    const badge = h('button', 'ps5-badge ps5-glass');
    badge.hidden = true;
    row.append(media, badge);
    const previews = media.querySelector('.ps5-previews'), count = media.querySelector('.ps5-media-count');
    const gameid = gameIdOf(app);
    let local = null, items = [], started = false, badgeReads = 0, lastBadge;
    const paintMedia = () => {
      if (!active()) return;
      const native = nativeMedia(page, gameid);
      const latest = native?.items?.length ? native : local;
      items = latest?.items || [];
      const total = native?.total ?? null;
      textIn(count, total !== null ? String(total) : local?.total != null ? t.screenshots + ' · ' + local.total : '');
      const markup = items.map((s, index) => `
        <button type="button" data-media="${index}" class="ps5-preview" aria-label="${esc(t.openSteam)} ${index + 1}">
          ${s.url ? `<img loading="lazy" alt="" src="${esc(s.url)}">` : ''}
          ${s.type === 'clip' || s.type === 'recording' ? `<span>${icon('play')}${s.duration ? fmtTime(s.duration) : ''}</span>` : ''}
        </button>`).join('');
      htmlIn(previews, markup || `<button type="button" class="ps5-open-media" data-media="grid">${icon('image')}${esc(t.goMedia)}</button>`);
    };
    media.addEventListener('click', e => {
      const b = e.target.closest('[data-media]');
      if (b) openMedia(app, items[Number(b.dataset.media)]);
    });
    badge.addEventListener('click', () => openWeb('https://steamcommunity.com/my/gamecards/' + id + '/'));
    const paintBadge = () => {
      if (!active() || !isStoreApp(app)) return;
      const bs = store('badgeStore');
      if (!bs) return;
      let data = safe(() => bs.m_mapBadgeData.get(id), null);
      if (!data && !lastBadge && badgeReads < 6) { badgeReads++; data = safe(() => bs.GetBadgeData(id), null); }
      data ||= lastBadge;
      if (!data?.rgCards?.length || !(data.strName || data.strIconURL || data.nLevel != null)) return;
      lastBadge = data;
      const cards = data.rgCards;
      const missing = cards.every(c => c.nOwned != null) ? cards.filter(c => Number(c.nOwned) < 1).length : null;
      const meta = [data.nLevel != null && t.level + ' ' + data.nLevel, data.nXP != null && data.nXP + ' ' + t.xp].filter(Boolean);
      const image = picture(data.strIconURL);
      const samples = [...cards].slice(0, 5).map(c => {
        const src = picture(c.strImgURL || c.strArtworkURL);
        return src ? `<img alt="${esc(c.strTitle || c.strName)}" title="${esc(c.strTitle || c.strName)}" src="${esc(src)}" loading="lazy">` : '';
      }).join('');
      htmlIn(badge, `<span class="ps5-extra-heading">${icon('cards')}<span>${esc(t.trading)}</span>${icon('expand')}</span>
        <span class="ps5-badge-body">
          ${image ? `<img class="ps5-badge-icon" src="${esc(image)}" alt="">` : ''}
          <span class="ps5-badge-data"><strong>${esc(data.strName || t.badges)}</strong>
          <span>${esc(meta.join(' · '))}</span>
          ${missing != null && !data.bMaxed ? `<span>${esc(t.missing(missing))}</span>` : ''}</span>
          <span class="ps5-card-stack">${samples}</span>
        </span>`);
      badge.hidden = false;
    };
    lazy(row, () => {
      started = true;
      paintMedia();
      paintBadge();
      if (!nativeMedia(page, gameid)?.items.length) loadShots(app, signal).then(value => { local = value; paintMedia(); });
      for (const delay of [250, 780, 2200]) later(signal, delay, () => { paintMedia(); paintBadge(); });
    });
    refresh.push(() => { if (started && row.getBoundingClientRect().bottom > -200) { paintMedia(); paintBadge(); } });
  };

  /* ───────────────────────── news and DLC ───────────────────────── */

  const walletCurrency = () => {
    const code = safe(() => store('settingsStore').storePreferences.currency_code, '') ||
      safe(() => store('SteamUIStore').walletCurrency, '') || store('g_strCurrencyCode');
    if (typeof code === 'string' && /^[A-Z]{3}$/.test(code)) return code;
    const balance = doc.querySelector('.AccountMenu .WalletBalance')?.textContent || '';
    if (/₽|руб/i.test(balance)) return 'RUB';
    if (/€/.test(balance)) return 'EUR';
    if (/₴/.test(balance)) return 'UAH';
    if (/₸/.test(balance)) return 'KZT';
    if (/₪/.test(balance)) return 'ILS';
    if (/£/.test(balance)) return 'GBP';
    if (/USD|US\$/i.test(balance)) return 'USD';
    return '';
  };
  const dlcPrice = (item, native, currency) => {
    const t = T();
    if (native?.rtPurchaseDate > 0 || native?.bOwned || native?.bInstalled || item.is_owned) return esc(t.inLibrary);
    if (item.release_date?.coming_soon || native?.bComingSoon) return esc(t.coming);
    if (item.is_free || native?.bFree) return esc(t.free);
    const p = native?.price_overview || native?.best_purchase_option || item.price_overview;
    if (!p) return '';
    // Never convert a default US price or guess a currency from the UI language.
    const code = p.currency || p.currency_code;
    if (currency && code && code !== currency) return '';
    if (!currency && p === item.price_overview && (!code || code === 'USD')) return '';
    const format = v => {
      if (!Number.isFinite(v) || !code || !/^[A-Z]{3}$/.test(code)) return '';
      return safe(() => new Intl.NumberFormat(lang(), { style: 'currency', currency: code }).format(v / 100), '');
    };
    const final = p.final_formatted || p.formatted_final_price || format(p.final);
    const old = p.initial_formatted || p.formatted_original_price || format(p.initial);
    const pct = Number(p.discount_percent ?? p.discount_pct);
    if (!final) return '';
    return (pct > 0 && pct <= 100 ? `<b>−${pct}%</b>${old ? `<s>${esc(old)}</s>` : ''}` : '') + esc(final);
  };
  const storeDLC = async (id, signal) => {
    if (setting('library_low_bandwidth_mode')) return [];
    const locale = language(), currency = walletCurrency();
    const country = safe(() => store('settingsStore').storePreferences.country_code, '') || store('g_strStoreCountryCode');
    const cc = typeof country === 'string' && /^[a-z]{2}$/i.test(country) ? '&cc=' + country : '';
    return cached('dlc:' + [id, locale, currency, cc].join(':'), signal, async inner => {
      const data = await fetchJSON(`https://store.steampowered.com/api/dlcforapp/?appid=${id}&l=${locale}${cc}`, inner, 'include');
      if (!data?.success || !Array.isArray(data.dlc)) return null;
      return data.dlc;
    });
  };
  const carousel = (ctx, kind, title) => {
    const { t, below, signal } = ctx;
    const el = h('section', 'ps5-carousel ps5-' + kind, `<header><h2>${esc(title)}</h2>
      <button type="button" aria-label="${esc(t.prev)}">${icon('back')}</button>
      <button type="button" aria-label="${esc(t.next)}">${icon('fwd')}</button></header>
      <div class="ps5-track"></div>`);
    below.querySelector('.ps5-carousels').appendChild(el);
    const track = el.lastElementChild;
    const arrows = [...el.firstElementChild.querySelectorAll('button')];
    const sync = () => {
      const end = track.scrollWidth - track.clientWidth;
      arrows[0]['disabled'] = track.scrollLeft <= 2;
      arrows[1]['disabled'] = track.scrollLeft >= end - 2;
      for (const b of arrows) b.hidden = end < 2;
    };
    arrows.forEach((b, i) => b.addEventListener('click', () => {
      const step = (track.children[1]?.offsetLeft || 0) - (track.children[0]?.offsetLeft || 0);
      const by = step > 0 ? step * Math.max(1, Math.floor(track.clientWidth / step)) : track.clientWidth;
      track.scrollBy({ left: i ? by : -by, behavior: behavior() });
    }));
    const observer = new ResizeObserver(sync);
    observer.observe(track);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    track.addEventListener('scroll', sync, { passive: true });
    track.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b?.dataset.url) openWeb(b.dataset.url);
      if (b?.dataset.dlc) openWeb('https://store.steampowered.com/app/' + b.dataset.dlc + '/');
      if (b?.dataset.list) openWeb('https://store.steampowered.com/dlc/' + ctx.id + '/');
    });
    return { el, track, sync };
  };
  const mountCarousels = ctx => {
    const { id, active, t, signal, lazy, refresh } = ctx;
    const news = carousel(ctx, 'news', t.news), dlc = carousel(ctx, 'dlc', t.dlc);
    lazy(news.el, async () => {
      const events = await appEvents(id, signal, 12);
      if (signal.aborted) return;
      if (!events?.length) { news.el.remove(); return; }
      news.track.innerHTML = events.map(e => newsCard(e)).join('');
      news.sync();
    });
    let list = [], started = false, signature = '';
    const render = () => {
      if (!started || !active()) return;
      const native = detailsOf(id)?.vecDLC || [];
      const byId = new Map(native.map(n => [Number(n.unAppID), n]));
      const data = new Map();
      for (const d of list) if (d?.id && (!d.parent_appid || Number(d.parent_appid) === id)) data.set(Number(d.id), d);
      for (const [key, n] of byId) if (!data.has(key) && n.bAvailableOnStore !== false) data.set(key, {});
      const currency = walletCurrency(), visible = [];
      for (const [key, d] of data) {
        const n = byId.get(key);
        const name = n?.strName || d.name;
        if (!name || !Number.isSafeInteger(key) || key <= 0 || key === id) continue;
        visible.push({ key, name, price: dlcPrice(d, n, currency), url: picture(d.header_image || n?.strStoreHeaderURL || n?.strHeaderURL) });
        if (visible.length === 48) break;
      }
      const next = JSON.stringify(visible);
      if (next === signature) return;
      signature = next;
      dlc.el.hidden = !visible.length;
      dlc.track.innerHTML = visible.map(d => `<button type="button" class="ps5-addon ps5-glass" data-dlc="${d.key}" title="${esc(d.name)}">
        <img alt="" loading="lazy" decoding="async"><strong>${esc(d.name)}</strong><span>${d.price}</span></button>`).join('') +
        (data.size > visible.length ? `<button type="button" data-list="1" class="ps5-glass ps5-addon">${esc(t.openSteam)} ${icon('expand')}</button>` : '');
      dlc.track.querySelectorAll('img').forEach((img, i) => {
        const { key, url } = visible[i];
        const headers = listFrom(store('appDetailsStore'), 'GetHeaderImages', appById(key) || { appid: key });
        chain(img, uniq([url, ...headers, `/assets/${key}/header.jpg`, `${CDN(key)}/header.jpg`]), () => img.remove());
      });
      dlc.sync();
    };
    lazy(dlc.el, async () => {
      started = true;
      render();
      list = await storeDLC(id, signal) || [];
      render();
    });
    refresh.push(() => { if (started && dlc.el.getBoundingClientRect().bottom >= 0) render(); });
  };

  /* Use the client's own app feed: it requests library/appcommunityfeed with the client's
     language and score limits, then fetches the user's report state. No unfiltered retry. */
  const communitySource = (page, id) => {
    const grid = page.querySelector('.rY0fjC1fzYs-, .CommunityFeed [role="grid"], .CommunityContent [role="grid"], [role="grid"][aria-rowcount="-1"]');
    const original = appComponent(grid, (props, instance) => {
      const loader = instance?.m_loader;
      return loader && Number(props.appid || loader.m_unAppID) === id && typeof loader.LoadCommunityContentAndVotes === 'function' ? loader : null;
    });
    if (!original) return null;
    // Separate cursor and cancellation scope. Never append items to Steam's hidden page.
    const reader = safe(() => new original.constructor(id), null);
    return reader && typeof reader.LoadCommunityContentAndVotes === 'function' ? reader : null;
  };
  const mountCommunity = ctx => {
    const { page, id, below, hub, signal, active, refresh, t, lazy } = ctx;
    const section = below.querySelector('.ps5-community');
    section.innerHTML = `<header><h2>${esc(t.community)}</h2><button type="button" data-community="open">${esc(t.communityHub)} ${icon('expand')}</button></header>
      <button type="button" class="ps5-feed-more" data-community="prev" hidden>${esc(t.prev)}</button>
      <div class="ps5-feed"></div><button type="button" class="ps5-feed-more" data-community="more">${esc(t.showMore)}</button>`;
    const grid = section.querySelector('.ps5-feed');
    const more = section.querySelector('[data-community=more]'), prev = section.querySelector('[data-community=prev]');
    const prefs = () => safe(() => store('settingsStore').communityPreferences.content_descriptor_preferences.content_descriptors_to_exclude, null);
    const permission = () => setting('library_disable_community_content') === false && Array.isArray(prefs());
    let reader, current = 0, chunks = [], loading = false, started = false, generation = 0, signature = '';
    const rules = () => JSON.stringify([permission(), prefs()?.map?.(v => Number(v.content_descriptorid))]);
    const cancel = () => {
      generation++;
      safe(() => reader.CancelRequests());
      reader = null;
      loading = false;
      chunks = [];
      grid.replaceChildren();
    };
    signal.addEventListener('abort', cancel, { once: true });
    const filtered = s => {
      const value = plain(s);
      return safe(() => store('SteamUIStore').TextFilterStore.FilterText(undefined, value), value);
    };
    const card = item => {
      const excluded = prefs();
      const descriptors = item.content_descriptorids;
      const warning = !Array.isArray(descriptors) || !Array.isArray(excluded) ||
        excluded.some(d => descriptors.some(n => Number(n) === Number(d.content_descriptorid))) ||
        item.bInappropriate || item.inappropriate || item.requires_warning;
      const spoiler = !!item.spoiler_tag;
      const file = String(item.published_file_id || '');
      if (warning || spoiler) return `<button type="button" class="ps5-post ps5-glass ps5-warning" data-file="${file}">
        ${icon('image')}<strong>${esc(spoiler ? t.spoiler : t.restricted)}</strong><span>${esc(t.openSteam)}</span></button>`;
      const guide = [9, 10].includes(item.type);
      const author = item.creator || {};
      const src = picture(item.preview_image_url), face = picture(author.avatar);
      const label = guide ? t.guide : item.type === 4 ? t.video : item.type === 3 ? t.artwork : '';
      const ratio = item.image_width > 0 && item.image_height > 0 ? item.image_width / item.image_height : 1.65;
      const title = filtered(item.title), description = guide && filtered(item.description);
      return `<button type="button" class="ps5-post ps5-glass" data-file="${file}" aria-label="${esc(title || label || t.openSteam)}">
        ${src ? `<span class="ps5-post-pic" style="aspect-ratio:${Math.max(.35, Math.min(ratio, 4))}">
          <img alt="" src="${esc(src)}" loading="lazy" decoding="async">${item.type === 4 ? icon('play') : ''}</span>` : ''}
        ${label ? `<small>${esc(label)}</small>` : ''}
        ${title ? `<strong>${esc(title)}</strong>` : ''}
        ${description ? `<span class="ps5-summary">${esc(description)}</span>` : ''}
        ${author.name ? `<span class="ps5-author">${face ? `<img alt="" src="${esc(face)}" loading="lazy">` : ''}${esc(filtered(author.name))}</span>` : ''}
      </button>`;
    };
    const show = () => {
      const seen = new Set();
      const html = [];
      for (const chunk of chunks) {
        if (chunk.el?.isConnected) {
          for (const item of chunk.items) seen.add(String(item.published_file_id));
          continue;
        }
        html.length = 0;
        for (const item of chunk.items) {
          const key = String(item.published_file_id);
          if (!seen.has(key)) { seen.add(key); html.push(card(item)); }
        }
        chunk.el = h('div', 'ps5-feed-page', html.join(''));
        grid.appendChild(chunk.el);
      }
      prev.hidden = !(chunks[0]?.number > 1);
    };
    const load = async number => {
      if (loading || !active() || !permission() || number < 1) return;
      reader ||= communitySource(page, id);
      if (!reader) {
        more.textContent = t.openSteam;
        more.dataset.community = 'native';
        return;
      }
      const gen = generation, source = reader;
      loading = true;
      more['disabled'] = prev['disabled'] = true;
      more.textContent = t.loading;
      const result = await request(signal, async inner => {
        const stop = () => safe(() => source.CancelRequests());
        inner.addEventListener('abort', stop, { once: true });
        try { return await source.LoadCommunityContentAndVotes(id, number); }
        finally { inner.removeEventListener('abort', stop); }
      });
      if (gen !== generation || signal.aborted) return;
      loading = false;
      more['disabled'] = prev['disabled'] = false;
      more.textContent = t.showMore;
      if (!permission() || signature !== rules()) { sync(); return; }
      if (!result?.mapVotes?.get || !Array.isArray(result.vecContent)) return;
      const items = result.vecContent.filter(item => {
        const file = String(item.published_file_id || '');
        const parent = item.consumer_appid || item.appid;
        const vote = result.mapVotes.get(file) || result.mapVotes.get(item.published_file_id);
        return /^\d+$/.test(file) && (!parent || Number(parent) === id) &&
          !vote?.bReported && !item.reported && !item.banned && !item.deleted && !item.hidden &&
          (!item.visibility || Number(item.visibility) === 0) && [3, 4, 5, 9, 10].includes(item.type);
      }).slice(0, 32);
      if (!result.vecContent.length) { more.hidden = true; return; }
      const backwards = number <= current;
      if (backwards || chunks.length >= 3) {
        chunks = [];
        grid.replaceChildren();
        hub.scrollTo({ top: hub.scrollTop + section.getBoundingClientRect().top - hub.getBoundingClientRect().top - 12 });
      }
      chunks.push({ number, items });
      current = number;
      show();
      more.hidden = false;
      // Three pages per window. At the boundary navigation is explicit, with a way back.
      if (chunks.length < 3 && items.length >= 6 && grid.offsetHeight > hub.clientHeight) {
        lazy(more, () => { if (current === number) load(number + 1); });
      }
    };
    const sync = () => {
      const next = rules();
      if (signature === next) return;
      signature = next;
      cancel();
      current = 0;
      prev.hidden = true;
      section.hidden = setting('library_disable_community_content') === true;
      more.hidden = section.hidden;
      more['disabled'] = prev['disabled'] = false;
      more.dataset.community = permission() ? 'more' : 'native';
      more.textContent = permission() ? t.showMore : t.openSteam;
      if (permission()) lazy(section, () => { started = true; load(1); });
    };
    section.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.file) openWeb('https://steamcommunity.com/sharedfiles/filedetails/?id=' + b.dataset.file);
      else if (b.dataset.community === 'open') openWeb('https://steamcommunity.com/app/' + id + '/');
      else if (b.dataset.community === 'native') Details.native(id);
      else if (b === prev) load(Math.max(1, chunks[0].number - 3));
      else load(current + 1);
    });
    sync();
    refresh.push(() => {
      sync();
      if (started && !current && !loading && permission() && !reader && section.getBoundingClientRect().top < innerHeight) {
        reader = communitySource(page, id);
        if (reader) { more.dataset.community = 'more'; load(1); }
      }
    });
  };

  /* ───────────────────────── Steam's /library/app route ───────────────────────── */
  const Details = (() => {
    let node, stage, host, surface, ctl, sections, back, bound, attrWasSet;
    let signature = '', nativeId = 0, pending = null;
    const primary = '.MainPanel, .OnJ8dHEJeWk-';
    const scroll = '.shMQ9aPAAXY-, .AppDetailsMain .Body.ScrollContainer, .AppDetailsOverviewPanel';
    const launch = '.PlayBar, .Aq5NYlWgszU-';
    const route = path => {
      const explicit = /^\/library\/app\/(\d+)(?:[/?#]|$)/.exec(path);
      if (!explicit && path && path !== '/' && path !== '/library' && path !== '/library/') return null;
      const panel = doc.querySelector(primary);
      if (!panel) return explicit ? { id: Number(explicit[1]) } : null;
      const visible = el => el.getClientRects().length && !el.closest('.FcMG2BRXDXw-, .mbalISjHmHQ-');
      const targets = [...panel.querySelectorAll(launch + ', ' + scroll)].filter(visible);
      const target = explicit ? targets.reverse().find(el => {
        const parent = el.closest('.Rt1W3uXgXFk-, .AppDetailsMain, .Ts7QPz3pNsA-');
        const known = parent?.dataset.appid || parent?.dataset.appId || appComponent(el, p => p.overview?.appid || p.details?.unAppID);
        return !known || String(known) === explicit[1];
      }) : targets.pop();
      if (!target && !explicit) return null;
      const page = target?.closest('.Rt1W3uXgXFk-, .AppDetailsMain, .Ts7QPz3pNsA-') || target;
      const marked = target?.closest('[data-appid], [data-app-id]') || page?.querySelector('[data-appid], [data-app-id]');
      const id = Number(explicit?.[1] || marked?.dataset.appid || marked?.dataset.appId ||
        appComponent(target, p => p.overview?.appid || p.details?.unAppID || p.appid));
      return { id, panel, target, page };
    };
    const restoreSurface = () => {
      if (surface) {
        surface.classList.remove('ps5-native-surface');
        if (!attrWasSet) surface.removeAttribute('inert');
      }
      surface = null;
    };
    const detach = () => {
      if (ctl) ctl.abort();
      if (stage) stage.stop();
      if (node) node.remove();
      if (back) back.remove();
      if (host) host.classList.remove('ps5-hub-host');
      if (node || back) GameMenu.close();
      restoreSurface();
      root.classList.remove('ps5-hub-mounted');
      ctl = stage = node = sections = back = host = bound = null;
      signature = '';
    };
    const leave = () => {
      if (host || node || back) detach();
      nativeId = 0;
      if (pending && Date.now() - pending.time > 4000) pending = null;
    };
    const go = (id, native) => {
      if (!id) return;
      Library.close();
      GameMenu.close();
      const current = route(currentPath());
      pending = { id: Number(id), native, time: Date.now() };
      if (current?.id !== Number(id)) navigate('/library/app/' + id);
      else if (!native && node) node.scrollTo({ top: 0, behavior: behavior() });
      Shell.soon();
    };
    const update = view => {
      const { id, panel, target, page } = view;
      if (nativeId && nativeId !== id) nativeId = 0;
      if (pending?.id === id && Date.now() - pending.time <= 4000) {
        nativeId = pending.native ? id : 0;
        pending = null;
      }
      const app = id ? appById(id) : null;
      // Unknown routes, incomplete transitions and parental restrictions keep the native UI.
      if (!panel || !target || !app || !isGame(app) || safe(() => app.BIsAppBlocked(), false)) {
        if (host) detach();
        return false;
      }
      let branch = target;
      while (branch.parentElement && branch.parentElement !== panel) branch = branch.parentElement;
      if (branch.parentElement !== panel) { detach(); return false; }
      const sig = artVersion(app) + '|' + lang() + '|' + nativeId;
      if (signature !== sig || host !== panel || bound !== page || !(node || back)?.isConnected) {
        const remember = node && Number(node.dataset.app) === id ? node.scrollTop : 0;
        detach();
        host = panel;
        bound = page;
        signature = sig;
        host.classList.add('ps5-hub-host');
        if (nativeId === id) {
          back = h('button', '', icon('controller') + esc(T().returnHub));
          back.id = 'ps5-native-return';
          back.addEventListener('click', () => go(id, false));
          host.appendChild(back);
          return false;
        }
        ctl = new AbortController();
        node = h('section', 'ps5-stage');
        node.id = 'ps5-hub';
        node.setAttribute('aria-label', app.display_name);
        node.tabIndex = 0;
        stage = Stage(node, true);
        stage.rail.innerHTML = coverButton(app, 0, true);
        stage.rail.setAttribute('aria-label', app.display_name);
        const tile = stage.rail.firstElementChild;
        tile.addEventListener('contextmenu', e => { e.preventDefault(); GameMenu.open(app, tile); });
        tile.addEventListener('click', () => GameMenu.open(app, tile));
        host.appendChild(node);
        try {
          Cover.load(tile, app);
          stage.select(app);
          sections = HubSections(node, page, app, ctl.signal);
        } catch (error) {
          detach();
          nativeId = id;
          console.warn('[PS5] game hub unavailable', error);
          return false;
        }
        surface = branch;
        attrWasSet = surface.hasAttribute('inert');
        surface.setAttribute('inert', '');
        surface.classList.add('ps5-native-surface');
        root.classList.add('ps5-hub-mounted');
        if (remember) node.scrollTop = remember;
      }
      if (!stage) return false;
      stage.paint();
      sections.update();
      return true;
    };
    onCleanup(detach);
    return { route, update, leave, open: id => go(id, false), native: id => go(id, true), get selected() { return stage?.app; } };
  })();

  /* ───────────────────────── bottom bar: online friends on Friends & Chat ───────────────────────── */

  const BottomBar = (() => {
    let badge = null, counted = 0, count = -1;
    const update = () => {
      const btn = doc.querySelector('.BottomBar .FriendsButton') || doc.querySelector('.BottomBar [class*="FriendsButton"]');
      if (!btn || cssVar('--ps5-bottombar') === 'steam') { if (badge) badge.remove(); return; }
      const now = Date.now();
      if (now - counted > 10000) {
        counted = now;
        const all = safe(() => friendsApp().FriendStore.all_friends, null);
        count = Array.isArray(all) ? all.filter(f => safe(() => f.persona.m_ePersonaState > 0, false)).length : -1;
      }
      if (!badge) { badge = h('span', 'ps5-friends-badge'); badge.setAttribute('aria-hidden', 'true'); }
      badge.hidden = !(count > 0);
      const text = count > 99 ? '99+' : String(Math.max(0, count));
      if (badge.textContent !== text) badge.textContent = text;
      if (badge.parentElement !== btn) btn.appendChild(badge);
    };
    onCleanup(() => { if (badge) badge.remove(); badge = null; });
    return { update };
  })();

  /* ───────────────────────── the shell: one observer, one tick ───────────────────────── */

  const Shell = (() => {
    let queued = 0, pendingSince = 0;
    // v1.13.0: after a back / forward step Steam can rebuild a page around a node the theme had
    // already mounted, leaving two copies; keep only the one in the live tree
    const dedupe = () => {
      for (const id of ['ps5-home', 'ps5-hub', 'ps5-addr', 'ps5-top', 'ps5-bg']) {
        const all = doc.querySelectorAll('#' + id);
        if (all.length < 2) continue;
        const keep = [...all].find(n => n.getClientRects().length) || all[0];
        all.forEach(n => { if (n !== keep) n.remove(); });
      }
    };
    const tick = () => {
      if (!doc.body || doc.hidden) return;
      dedupe();
      if(root!==doc.documentElement)root=doc.documentElement;
      if(!root.classList.contains('ps5-theme'))root.classList.add('ps5-theme');
      Bg.mount();
      localizeEditor();
      Topbar.mount();
      // During the handoff the shared history can still point to Big Picture.
      // Recover only if the desktop Library Home is actually visible.
      let path = currentPath();
      if (/^\/(?:library\/tab\/|gamepadui(?:\/|$)|home\/?$)/i.test(path)) {
        const home = doc.querySelector('.OnJ8dHEJeWk- .td8i5i5b0Hw-, .MainPanel .LibraryHome');
        if (home?.getClientRects().length && !home.closest('.FcMG2BRXDXw-, .mbalISjHmHQ-') &&
            getComputedStyle(home).visibility==='visible') path='/library/home';
      }
      const route = Details.route(path);
      const onApp = !!route;
      const canHome = !onApp && (!path || path === '/' || /^\/library(?:\/home)?\/?$/.test(path));
      if (!canHome) Home.unmount();
      if (!onApp) Details.leave();
      const onHome = canHome && Home.update();
      const onHub = onApp && Details.update(route);
      const changing = !onHub && !onHome && (route?.id && !route.target || canHome && path.startsWith('/library'));
      if (!changing) pendingSince = 0;
      else if (!pendingSince) pendingSince = Date.now();
      root.classList.toggle('ps5-changing-game', !!changing && Date.now() - pendingSince < 1100);
      if (!onHome && !onHub && !Library.isOpen() && !root.classList.contains('ps5-changing-game')) Bg.clear();
      root.classList.toggle('ps5-on-app', onApp);
      // «Game list»: hidden on Home and game pages (default) · Home only · always visible
      const listMode = cssVar('--ps5-home-sidebar');
      root.classList.toggle('ps5-hide-list', listMode !== 'show' && (onHome || (onApp && listMode !== 'home')));
      root.classList.toggle('ps5-on-web', WebView.onWebPage());
      safe(() => Collections.route(path));
      Particles.update();
      safe(() => Pad.wake());
      root.classList.toggle('ps5-account-show', cssVar('--ps5-account') === 'show');
      root.classList.toggle('ps5-bb-steam', cssVar('--ps5-bottombar') === 'steam');
      BottomBar.update();
      Address.update();
      WebView.enforce();
    };
    const soon = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => { queued = 0; try { tick(); } catch (e) { console.warn('[PS5] tick', e); } });
    };
    onCleanup(() => { if (queued) cancelAnimationFrame(queued); });

    // one MutationObserver, moved to .MainPanel once Steam builds it
    const mo = new MutationObserver(records => {
      if (doc.hidden) return;
      for (const r of records) {
        if (!r.target.closest?.('#ps5-home, #ps5-hub, #ps5-addr, #ps5-top, #ps5-cc, #ps5-library, #ps5-col-hub, #ps5-gamemenu, #ps5-bg')) {
          soon();
          return;
        }
      }
    });
    let watched = null;
    const watch = () => {
      if (watched && watched.isConnected && watched !== doc.body) return;
      const target = doc.querySelector('.MainPanel, .OnJ8dHEJeWk-') || doc.body;
      if (!target || target === watched) return;
      mo.disconnect();
      mo.observe(target, { childList: true, subtree: true });
      watched = target;
    };
    onCleanup(() => mo.disconnect());

    // route changes straight from Steam's router
    let unlisten = null, history = null;
    const hookHistory = () => {
      const hist = historyOf();
      if (history === hist) return;
      if (unlisten) { safe(unlisten); unlisten = null; }
      history = null;
      if (hist && typeof hist.listen === 'function') {
        try {
          const u = hist.listen(() => { Library.close(); CC.close(); GameMenu.close(); closeDescription(); soon(); });
          history = hist;
          unlisten = typeof u === 'function' ? u : () => u?.unregister?.();
        } catch (e) { history = null; }
      }
    };
    onCleanup(() => { if (unlisten) unlisten(); });

    const restore = () => {
      if (queued) cancelAnimationFrame(queued);
      queued=0;
      if (doc.hidden || !doc.body) return;
      appsCache.at=0;
      watch(); hookHistory(); soon();
    };
    const start = () => {
      listen(window,'pageshow',restore);
      listen(window,'focus',restore);
      listen(doc,'visibilitychange',restore);
      Downloads.start();
      watch(); hookHistory(); soon(); boot();
      every(() => {
        if (doc.hidden) return;
        watch(); hookHistory(); soon();
        Topbar.paintClock();
      }, 2000);
    };
    return { start, soon };
  })();

  /* ───────────────────────── keyboard ───────────────────────── */

  listen(window, 'keydown', e => {
    if (doc.getElementById('ps5-about')) return;
    if (e.ctrlKey && e.shiftKey && (e.code === 'Space' || e.key === ' ')) { e.preventDefault(); CC.toggle(); return; }
    if (e.ctrlKey && e.shiftKey && (e.code === 'KeyL')) { e.preventDefault(); Library.toggle(); return; }
    if (e.key === 'Escape') {
      if (GameMenu.close()) { e.preventDefault(); return; }
      if (CC.isOpen()) { e.preventDefault(); CC.close(); return; }
      if (Library.isOpen()) { e.preventDefault(); Library.close(); return; }
    }
    if (CC.key(e) || Home.key(e)) e.preventDefault();
  }, true);
  listen(window, 'popstate', Shell.soon);
  // mouse side buttons (XButton1/2 = buttons 3/4) and Alt+←/→: Steam updates its history a moment
  // later, so the page is checked again after it settles
  const settle = () => { Shell.soon(); setTimeout(Shell.soon, 120); setTimeout(Shell.soon, 450); setTimeout(Shell.soon, 1000); };
  listen(window, 'mouseup', e => { if (e.button === 3 || e.button === 4) settle(); }, { passive: true });
  listen(window, 'keydown', e => { if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) settle(); });
  listen(window, 'hashchange', Shell.soon);
  listen(window, 'resize', () => { if (Library.isOpen()) root.style.setProperty('--ps5-top', Math.round((doc.querySelector('.TitleBar') || { getBoundingClientRect: () => ({ bottom: 32 }) }).getBoundingClientRect().bottom) + 'px'); }, { passive: true });

  /* ───────────────────────── start ───────────────────────── */

  const api = window.__ps5Theme = {
    version: VERSION,
    openControlCenter: s => CC.open(s),
    openLibrary: () => Library.open(),
    destroy: () => {
      while (cleanups.length) { try { cleanups.pop()(); } catch (e) { /* keep going */ } }
      root.classList.remove('ps5-theme', 'ps5-home-mounted', 'ps5-hide-list', 'ps5-on-app', 'ps5-on-web', 'ps5-account-show', 'ps5-bb-steam', 'ps5-changing-game');
      if (window.__ps5Theme === api) delete window.__ps5Theme;
    },
  };
  root.classList.add('ps5-theme');
  // v1.13.0: controller navigation (D-pad / left stick, A = confirm, B = back) through the same paths
  // as the keyboard. Polls only while a pad is connected, Steam's window has focus and a PS5 screen
  // that takes it is showing; a real key of the same direction within 150 ms wins (Steam Input
  // already mapping the pad to keys), so nothing is pressed twice.
  const Pad = (() => {
    let timer = 0, held = {}, lastKey = {};
    const KEYS = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 0: 'Enter', 1: 'Escape' };
    const screens = () => Home.mounted || Collections.isOpen() || Library.isOpen();
    const pads = () => safe(() => [...navigator.getGamepads()].filter(Boolean), []);
    const send = key => {
      if (performance.now() - (lastKey[key] || 0) < 150) return;
      const target = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : window;
      if (key === 'Enter' && doc.activeElement?.matches?.('button, [role="button"], [data-folder], .ps5-gcard')) { doc.activeElement.click(); return; }
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    };
    const poll = () => {
      timer = 0;
      if (doc.hidden || !doc.hasFocus() || !screens()) return;
      const now = performance.now();
      for (const pad of pads()) {
        const ax = pad.axes || [], b = pad.buttons || [];
        const dirs = { ArrowLeft: b[14]?.pressed || ax[0] < -0.6, ArrowRight: b[15]?.pressed || ax[0] > 0.6,
          ArrowUp: b[12]?.pressed || ax[1] < -0.6, ArrowDown: b[13]?.pressed || ax[1] > 0.6, Enter: b[0]?.pressed, Escape: b[1]?.pressed };
        for (const [key, on] of Object.entries(dirs)) {
          const h0 = held[key];
          if (!on) { delete held[key]; continue; }
          if (!h0) { held[key] = { t: now, n: 0 }; send(key); continue; }
          const repeat = key.startsWith('Arrow') && now - h0.t > (h0.n ? 120 : 380);
          if (repeat) { h0.t = now; h0.n++; send(key); }
        }
        break;   // the first connected pad drives the UI
      }
      timer = setTimeout(poll, 50);
    };
    const wake = () => { if (!timer && pads().length) timer = setTimeout(poll, 50); };
    listen(window, 'gamepadconnected', wake);
    listen(window, 'focus', wake);
    listen(window, 'keydown', e => { if (e.isTrusted && KEYS[Object.keys(KEYS).find(k => KEYS[k] === e.key)]) lastKey[e.key] = performance.now(); }, true);
    onCleanup(() => { clearTimeout(timer); timer = 0; });
    return { wake };
  })();
  WebView.watchPanels(() => CC.isOpen() || GameMenu.isOpen() || Library.isOpen() || Collections.isOpen());
  // v1.13.0: a second click on the Library tab while already in the Library brings the page back
  // to the top, smoothly. Steam's own handling of the click is untouched (no preventDefault), the
  // selected game stays selected; from Store / Community the tab behaves as before.
  listen(doc, 'click', e => {
    const tab = e.target.closest?.('.SuperNav .SuperNavMenu');
    if (!tab || !tab.classList.contains('Selected') || !/^\/library/.test(currentPath()) || WebView.onWebPage()) return;
    const menus = [...tab.parentElement.querySelectorAll(':scope > .SuperNavMenu')];
    if (menus.indexOf(tab) !== 1 && !/library|библиот/i.test(tab.textContent || '')) return;
    const scrollers = [...doc.querySelectorAll('.MainPanel *, #ps5-home, #ps5-hub')].filter(n => n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 4 && getComputedStyle(n).overflowY !== 'visible');
    const smooth = cssVar('--ps5-motion') === 'reduced' ? 'auto' : 'smooth';
    scrollers.forEach(n => n.scrollTo({ top: 0, behavior: smooth }));
  }, true);
  if (doc.body) Shell.start();
  else listen(doc, 'DOMContentLoaded', () => Shell.start(), { once: true });
})();
