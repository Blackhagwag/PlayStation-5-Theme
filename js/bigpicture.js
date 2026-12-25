/* Big Picture Home • the Steam carousel retains controller focus and game actions.
 * The portrait strip mirrors Steam's own order and forwards pointer actions.
 * Use the native layout whenever data is missing or the window is too short. */
(() => {
  'use strict';
  const key = '__ps5BigPicture';
  window[key]?.();
  const doc = document;
  const shell = '#MainNavMenu-Rest #Main';
  const homeSelector = '[class~="l3JGrIrMK00-"], [class*="gamepadhomerecentgames_RecentGamesContainer"]';
  const grid = '[class~="ReactVirtualized__Grid__innerScrollContainer"]';
  const tile = '[class~="_8yMpZzQWXLQ-"], [role="link"][aria-labelledby], [role="button"][aria-labelledby]';
  const safe = (fn, fallback) => { try { return fn() ?? fallback; } catch { return fallback; } };
  const attr = (el, name, value = '') => {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };
  const note = name => {
    const node = doc.createElement('div');
    node.className = 'ps5-bp-' + name;
    return node;
  };
  let frame = 0, page, dead = false;
  const schedule = () => {
    if (!dead && !frame && !doc.hidden) frame = requestAnimationFrame(update);
  };

  // The first child of the Home scroller is the recent shelf. The other
  // child contains Home tabs. Never match a game page or a library grid.
  function findHome(main) {
    const known = main.querySelector(homeSelector);
    if (known) return known;
    const tab = main.querySelector('[role="tab"][id$="Recommended"]');
    for (let el = tab; el && el !== main; el = el.parentElement) {
      const prev = el.previousElementSibling;
      if (!prev || !el.querySelector('[role="tab"][id$="WhatsNew"]')) continue;
      const shelf = prev.firstElementChild;
      if (shelf?.querySelector(grid) && shelf.querySelector(tile) &&
        Array.from(shelf.children).some(child => child.querySelector(grid))) return shelf;
    }
    return null;
  }
  const isInstalled = a => {
    try {
      if (a.per_client_data && [...a.per_client_data].some(c => c && c.installed)) return true;
    } catch (e) { /* fall through */ }
    return !!(a && a.installed);
  };
  const setting = name => {
    const settings = store('settingsStore');
    const value = safe(() => settings.GetClientSetting(name), null);
    return (Array.isArray(value) ? value[0] : value) ?? safe(() => settings.clientSettings[name], undefined);
  };
  const detailsOf = id => safe(() => store('appDetailsStore').GetAppDetails(id), null) ||
    safe(() => store('appDetailsStore').GetAppData(id).details, null);
  const picture = src => {
    if (typeof src !== 'string' || !src) return '';
    const url = safe(() => new URL(src, location.href), null);
    if (!url || url.username || url.password) return '';
    return url.protocol === 'https:' || url.origin === location.origin && url.protocol === 'http:' ? url.href : '';
  };
  const listFrom = (o, fn, app) => safe(() => { const v = o[fn](app); return Array.isArray(v) ? v : v ? [v] : []; }, []);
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
  const achievementsOf = app => {
    const cache = store('appAchievementProgressCache');
    const d = detailsOf(app.appid)?.achievements;
    const entry = safe(() => cache.m_achievementProgress.mapCache.get(app.appid), null);
    const total = Number(entry?.total ?? d?.nTotal ?? d?.total);
    const unlocked = Number(entry?.unlocked ?? d?.nAchieved ?? d?.nUnlocked ?? d?.unlocked);
    if (!(total > 0) || !Number.isFinite(unlocked) || unlocked < 0 || unlocked > total) return null;
    return { total, unlocked, percent: unlocked === total ? 100 : Math.min(99, Math.round(100 * unlocked / total)) };
  };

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


  const icons = {
    cloudOk: '<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M8 19.5a5.4 5.4 0 1 1-.7-10.7 7 7 0 0 1 13.7.9 5 5 0 1 1 .8 9.8H8Z"/><path d="m10.5 13 2.3 2.3 4.7-4.8"/></svg>',
    stored: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 14 5 6.4A2 2 0 0 1 7 5h10a2 2 0 0 1 2 1.4l2.5 7.6"/><rect x="2.5" y="12.5" width="19" height="7" rx="2.2"/><path d="M16.7 16h.1m-3.8 0h.1"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.9-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><g fill="currentColor"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></g></svg>',
    friends: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="3.4"/><path d="M3 19.5c.8-3.2 3.2-5 6-5s5.2 1.8 6 5" stroke-linecap="round"/><circle cx="17" cy="8" r="2.6"/><path d="M16.5 13.2c2.3.2 3.9 1.7 4.5 4.3" stroke-linecap="round"/></g></svg>',
    trophy: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3.5M8.5 20.5h7M9.5 17.5h5v3h-5z"/></g></svg>',
    clock: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2" stroke-linecap="round"/></g></svg>',
  };
  const host = () => safe(() => window.opener?.appStore && window.opener) || window;
  const store = key => safe(() => host()[key]) || safe(() => window[key]);
  const friendsApp = () => store('g_FriendsUIApp');
  const plain = value => String(value || '').replace(/<[^>]*>|\[\/?(?:url|b|i|h[123]|img|list|p)(?:=[^\]]*)?\]/gi,' ').replace(/\s+/g,' ').trim();
  const sourceList = values => [...new Set(values.flat().filter(v => typeof v === 'string' && picture(v)))];
  const setText = (el,t) => { if (el.textContent !== t) el.textContent = t; };
  function showImage(slot, sources, ready) {
    const urls = sourceList(sources);
    const uid = urls.join('\n');
    if (slot.ps5Art === uid) return;
    slot.ps5Art = uid;
    slot.querySelector('img')?.remove();
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    let n = 0;
    img.onerror = () => {
      if (slot.ps5Art === uid && n < urls.length) img.src = urls[n++];
    };
    img.onload = () => {
      if (slot.ps5Art !== uid || !slot.isConnected || img.naturalWidth < 4) return;
      slot.append(img);
      safe(() => ready?.(img));
    };
    if (urls.length) img.onerror();
  }
  function info(card) {
    const label = card.getAttribute('aria-labelledby')?.trim().split(/\s+/)[0];
    const img = card.querySelector('img');
    const src = img?.currentSrc || img?.src || '';
    const id = Number(card.dataset.appid || src.match(/\/(?:assets|apps|librarycache|steamapps)\/(\d+)\//)?.[1] ||
      src.match(/\/customimages\/(\d+)p?\./)?.[1]) || 0;
    const app = id && safe(() => store('appStore').GetAppOverviewByAppID(id));
    const name = app?.display_name || doc.getElementById(label || '')?.textContent?.trim() || card.getAttribute('aria-label') || img?.alt || '';
    return { card, app, id, name, src };
  }
  function portrait(item,slot) {
    const {app, id, card, src} = item;
    const lib = store('appStore');
    const wide = card.closest('[class~="Q3LQtVW-hN0-"]') || card.matches('[class~="LhH5J207YUM-"]');
    const choices = [
      app && listFrom(lib,'GetCustomVerticalCapsuleURLs',app),
      !wide && src, app && listFrom(lib,'GetCachedVerticalCapsuleURL',app),
      app && listFrom(lib,'GetVerticalCapsuleURLForApp',app),
      id && '/assets/' + id + '/library_600x900.jpg',
      app && listFrom(lib,'GetPregeneratedVerticalCapsuleForApp',app), src
    ];
    showImage(slot,choices,img => {
      if (img.naturalWidth > img.naturalHeight) slot.classList.add('ps5-bp-wide-fallback');
      const light = safe(() => sampleCover(img));
      if (light) slot.style.setProperty('--ps5-hub-light',light);
    });
  }
  function viewTools(panel,ru) {
    const tr = (a,b) => ru ? a : b;
    const locale = ru ? 'ru-RU' : 'en-US';
    const time = min => {
      const h=Math.floor(min/60),m=Math.floor(min%60);
      return (h?h+tr(' ч',' h'):'')+(h && m?' ':'')+(!h||m?m+tr(' мин',' min'):'');
    };
    const date = unix => new Date(unix*1000).toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'});
    const make = (name,parent=panel) => {const el=note(name);parent.append(el);return el;};
    const icon = (el,key) => {el.innerHTML = icons[key] || '';};
    return {tr,locale,time,date,make,icon};
  }
  function statCards({make,tr,icon},stats,right) {
    const stat = (key,label,parent=stats)=>{
      const el=make('stat',parent), top=make('label',el);
      icon(top,key);top.append(doc.createTextNode(label));
      const value=make('value',el), detail=make('detail',el);
      return {el,value,detail};
    };
    const played=stat('clock',tr('Время в игре','Play time')), space=stat('stored',tr('Память','Storage')),
      friends=stat('friends',tr('Друзья','Friends')), achievement=stat('trophy',tr('Достижения','Achievements'),right);
    const meter=make('meter',achievement.el),fill=make('fill',meter);
    return {played,space,friends,achievement,fill};
  }
  function paintStats({time,date,tr,locale},{played,space,friends,achievement,fill},{cloud,last,desc,returned},{app,id}) {
      if (!app || !id) return;
      const details=detailsOf(id);
      const total=app.minutes_playtime_forever,recent=app.minutes_playtime_last_two_weeks;
      played.el.hidden=total==null;
      if(total!=null){
        setText(played.value,time(total));
        setText(played.detail,recent!=null ? time(recent)+tr(' за 2 недели',' in 2 weeks') : tr('Всего','Total'));
      }
      const installed=isInstalled(app)||!!details?.bHasAnyLocalContent;
      const required=!installed && Number(details?.lDiskSpaceRequiredBytes);
      const bytes=required||Number(app.size_on_disk || app.local_per_client_data?.size_on_disk || details?.nSizeOnDisk || 0);
      space.el.hidden=!bytes && app.installed==null && !details;
      setText(space.value,bytes>0 ? (bytes>=1073741824 ? (bytes/1073741824).toLocaleString(locale,{maximumFractionDigits:1})+tr(' ГБ',' GB') : Math.ceil(bytes/1048576)+tr(' МБ',' MB')) : '—');
      setText(space.detail,required?tr('Для установки','Required to install'):installed?tr('Установлена','Installed'):tr('Не установлена','Not installed'));
      const f=safe(()=>friendsOf(id));
      friends.el.hidden=!f || (f.count==null && f.played==null && !f.faces.length);
      if(!friends.el.hidden) {
        const key=f.faces.join(' ')+':'+f.count+':'+f.played;
        if(friends.value.ps5Key!==key) {
          friends.value.ps5Key=key;friends.value.replaceChildren();
          for(const url of f.faces){const face=new Image();face.alt='';face.src=url;friends.value.append(face);}
          if(!f.faces.length)friends.value.textContent=String(f.played??f.count);
          setText(friends.detail,f.count!=null && (f.faces.length || f.played!=null)?tr('Сейчас играют: ','Playing now: ')+f.count:f.played!=null?tr('Уже играли','Have played'):tr('Сейчас играют','Playing now'));
        }
      }
      const progress=safe(()=>achievementsOf(app));
      achievement.el.hidden=!progress;
      if(progress){
        setText(achievement.value,progress.unlocked+' / '+progress.total);
        setText(achievement.detail,progress.percent+'%');
        fill.style.transform='scaleX('+progress.unlocked/progress.total+')';
      }
      cloud.hidden=!(details?.bCloudEnabledForApp===true && details?.bCloudEnabledForAccount!==false && details?.eCloudStatus===3);
      const when=Number(app.rt_last_time_played);
      if(when>0)setText(last,tr('Последний запуск: ','Last played: ')+date(when));
      const local=safe(()=>store('appDetailsStore').GetAppData(id).descriptionsData);
      const snippet=plain(local?.strSnippet || returned?.strSnippet || local?.strFullDescription || details?.strSnippet);
      if(snippet)setText(desc,snippet.slice(0,650));
  }
  function newsItems(id,events,ru) {
      const lang=ru?8:0;
      const entries=[];
      for(const e of events) {
        if(!e||Number(e.appid??e.appID??safe(()=>e.GetAppIDOrReferenceAppID()))!==id||e.bHidden||e.bDeleted||
          safe(()=>e.BIsVisibleEvent(),true)===false||safe(()=>e.BIsUnlistedEvent(),false))continue;
        const gid=String(e.GID||e.gid||'');
        const stamp=Number(safe(()=>e.GetStartTimeAndDateUnixSeconds())||e.startTime||e.date);
        const name=plain(safe(()=>e.GetNameWithFallback(lang))||e.title||e.strName);
        const url=picture(safe(()=>e.GetImageURL('capsule',lang))||safe(()=>e.GetImageURL('capsule',0))||e.strCapsuleURL);
        if(!name||!url||!(stamp>0)||stamp>Date.now()/1000||!/^[1-9]\d*$/.test(gid)||e.bOldAnnouncement) continue;
        entries.push({name,url,stamp,gid});
      }
      return [...new Map(entries.map(e=>[e.gid,e])).values()].sort((a,b)=>b.stamp-a.stamp);
  }
  function mount(main,home,rail) {
    const panel = note('panel');
    const ru = /^ru/i.test(home.closest('[lang]')?.lang || doc.documentElement.lang || navigator.language) ||
      /[а-яё]/i.test(rail.querySelector('[class~="y9ShD0nWsSA-"]')?.textContent || '');
    const tools=viewTools(panel,ru);
    const {tr,date,make,icon}=tools;
    panel.setAttribute('aria-hidden','true');
    const shelf=make('shelf'),clip=make('clip',shelf), row=make('row',clip), title=make('title',shelf), all=make('all',shelf);
    icon(all,'grid');all.title=tr('Библиотека','Library');
    const libraryView=make('collection'),libraryCopy=make('collection-copy',libraryView);
    const libraryName=make('collection-name',libraryCopy),summary=make('collection-summary',libraryCopy);
    const browse=make('open',libraryCopy),fan=make('collection-art',libraryView);
    libraryName.textContent=tr('Библиотека игр','Game Library');
    icon(browse,'grid');browse.append(doc.createTextNode(tr('Открыть библиотеку','Open Library')));
    libraryView.hidden=true;
    const about=make('about'), mark=make('mark',about),heading=make('heading',about), desc=make('desc',about),last=make('last',about);
    const actions=make('actions',about),go=make('open',actions),more=make('more',actions),cloud=make('cloud',actions);
    icon(go,'play'); go.append(doc.createTextNode(tr('Центр игры','Game hub')));
    more.textContent='•••';more.title=tr('Параметры игры','Game options');icon(cloud,'cloudOk');cloud.title='Steam Cloud';
    const stats=make('stats'), right=make('right'), story=make('story',right),storyImage=make('story-art',story),storyName=make('story-name',story),storyDate=make('story-date',story);
    const cardsUI=statCards(tools,stats,right);
    const {played,space,friends,achievement}=cardsUI;
    const cover=home.firstElementChild;
    if (cover!==rail && !cover.contains(rail)) attr(cover,'data-ps5-bp-art');
    attr(home,'data-ps5-bp-home');attr(rail,'data-ps5-bp-rail');
    home.append(panel);
    const watch=new MutationObserver(schedule);
    watch.observe(rail,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-labelledby','src','data-appid']});
    const resize=new ResizeObserver(schedule);
    for(const el of [main,rail,doc.getElementById('Footer')])if(el)resize.observe(el);
    rail.addEventListener('load',schedule,true);
    rail.addEventListener('focusin',schedule);
    let selected, shortcut, epoch=0, library=false, items=[], first=0, active='', reg, timer, refreshTimer, returned, latest;
    const open = card => {if(card?.isConnected){card.focus({preventScroll:true});card.click();}};
    const options = card => {
      if(!card?.isConnected)return;
      card.focus({preventScroll:true});
      const r=card.getBoundingClientRect();
      card.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,view:window,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));
    };
    all.onclick=()=>open(shortcut);
    browse.onclick=()=>open(shortcut);
    // The last item in Recent Games is a native link, not an app. Only
    // borrow art from the visible shelf. Never preview a hidden game.
    function showLibrary(records){
      const covers=records.filter(r=>r.id && r.src).slice(-3);
      const sig=covers.map(r=>r.id+'|'+r.src).join(';');
      if(fan.dataset.key!==sig){
        fan.dataset.key=sig;
        fan.replaceChildren();
        for(const item of covers){
          const slot=make('collection-cover',fan);
          portrait(item,slot);
        }
      }
      const counts=safe(()=>{
        const apps=store('appStore').allApps,collections=store('collectionStore');
        let total=0,installed=0;
        for(const a of apps){
          if(!a || (a.app_type!==1 && a.app_type!==8 && a.app_type!==1073741824) || a.visible_in_game_list===false ||
              collections?.BIsHidden?.(a.appid))continue;
          total++;
          if(isInstalled(a))installed++;
        }
        return total ? tr('Всего игр: ','Games: ')+total+'   ·   '+tr('Установлено: ','Installed: ')+installed : '';
      });
      setText(summary,counts||tr('Все игры, коллекции и избранное','All games, collections and favorites'));
    }
    go.onclick=()=>open(selected);
    more.onclick=()=>options(selected);
    story.onclick=()=>{if(latest)safe(()=>store('SteamClient').URL.ExecuteSteamURL('steam://openurl/'+latest));};
    function select(card){
      if(!card?.isConnected)return;
      card.focus({preventScroll:true});
      schedule();
    }
    function updateRow(records) {
      if (records.length===items.length && records.every((r,i)=>r.card===items[i].card && r.id===items[i].id && r.name===items[i].name && r.src===items[i].src)) return;
      items=records;
      row.replaceChildren();
      for(const item of items) {
        const slot=item.slot=make('portrait',row);
        const text=make('fallback',slot);
        text.textContent=item.name;
        slot.onpointerdown=e=>e.preventDefault();
        slot.onclick=()=>{if(selected===item.card&&!library)open(item.card);else select(item.card);};
        slot.oncontextmenu=e=>{e.preventDefault();options(item.card);};
        portrait(item,slot);
      }
    }
    clip.onwheel=e=>{
      const step=Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY);
      const i=items.findIndex(x=>x.card===selected);
      if(items[i+step] && step){e.preventDefault();select(items[i+step].card);}
    };
    function clearData(){
      epoch++;
      clearTimeout(timer);clearTimeout(refreshTimer);
      if(reg)safe(()=>typeof reg==='function'?reg():reg.unregister());
      reg=null;returned=null;latest='';
      for(const el of [played.el,space.el,friends.el,achievement.el,story,cloud])el.hidden=true;
      desc.textContent='';last.textContent='';
    }
    const statsFor=item=>paintStats(tools,cardsUI,{cloud,last,desc,returned},item);
    function eventCard(id,events){
      const e=newsItems(id,events,ru)[0];
      if(!e)return;
      latest='https://store.steampowered.com/news/app/'+id+'/view/'+e.gid;
      setText(storyName,e.name);setText(storyDate,date(e.stamp));story.hidden=false;
      showImage(storyImage,[e.url]);
    }
    function load(item){
      clearData();
      const {id,app,name}=item, token=epoch;
      const valid=()=>epoch===token&&panel.isConnected&&!doc.hidden;
      const details=store('appDetailsStore');
      setText(heading,name);
      const logos=app&&safe(()=>details.GetLogoImages(app).rgLogoImages);
      showImage(mark,[logos || [],id && '/assets/'+id+'/logo.png'],im=>{
        const inset=safe(()=>opaqueInset(im));
        if(inset)im.style.setProperty('object-view-box',inset);
      });
      if(!app||!id)return;
      const refresh=()=>{if(valid())safe(()=>statsFor(item));};
      refresh();
      timer=setTimeout(()=>{
        if(!valid())return;
        reg=safe(()=>details.RegisterForAppData(id,refresh));
        const request=safe(()=>details.GetDescriptions(id));
        Promise.resolve(request).then(d=>{if(valid()){returned=d;refresh();}}).catch(()=>{});
        if (id<2147483648) {
          Promise.resolve(safe(()=>store('appAchievementProgressCache').GetAchievementProgress(id))).then(refresh).catch(()=>{});
          const partner=store('partnerEventStore');
          const local=safe(()=>store('libraryEventStore').GetWhatsNewEvents());
          const latestUpdate=safe(()=>partner.GetAppImportantUpdate(id));
          const pool=[...(Array.isArray(local)?local:local?.eventsToShow||[]),latestUpdate?.event||latestUpdate];
          safe(()=>eventCard(id,pool));
          if(partner&&!setting('library_low_bandwidth_mode'))Promise.resolve(safe(()=>partner.LoadAdjacentPartnerEvents(null,null,id,0,3))).then(data=>{
            if(valid() && Array.isArray(data))eventCard(id,pool.concat(data));
          }).catch(()=>{});
        }
        refreshTimer=setTimeout(refresh,900);
      },175);
    }
    function paint(){
      const width=main.clientWidth,height=main.clientHeight;
      const footer=doc.getElementById('Footer');
      const foot=footer && getComputedStyle(footer).position==='absolute'?footer.offsetHeight:0;
      const usable=height-Math.max(foot,32)-32;
      const cards=Array.from(rail.querySelectorAll(tile)).filter(el=>!el.matches('[class~="vBiGF8lDUsk-"]'));
      const records=cards.map(info);
      if (width<540||usable<365||!records.length||!records.some(r=>r.name)){
        home.removeAttribute('data-ps5-bp-caption');
        if(active){clearData();active='';}
        return;
      }
      shortcut=rail.querySelector('[class~="vBiGF8lDUsk-"]') || Array.from(rail.querySelectorAll('[role="link"]')).find(c=>!cards.includes(c));
      const wasLibrary=library;
      library=!!shortcut?.matches('.gpfocus,:focus');
      const focused=rail.querySelector('.gpfocus')||doc.activeElement;
      const current=focused?.closest(tile)||focused?.querySelector(tile)||
        cards.find(c=>c.closest('[class~="UkS643S252c-"]')?.classList.contains('gpfocuswithin'));
      const index=cards.includes(current)?cards.indexOf(current):Math.max(0,cards.indexOf(selected));
      selected=cards[index];
      const record=records[index];
      if(!record.name){home.removeAttribute('data-ps5-bp-caption');return;}
      const unit=Math.min(usable/875,width/1390);
      const set=(k,v)=>{if(home.style.getPropertyValue(k)!==v)home.style.setProperty(k,v);};
      set('--bp-h',usable+'px');set('--ps5-hub-u',unit.toFixed(4)+'px');
      set('--bp-top',Math.max(49,Math.round(height*.105))+'px');
      set('--bp-bottom',Math.max(45,Math.round(53*unit))+'px');
      attr(home,'data-ps5-bp-caption');
      updateRow(records);
      all.hidden=!shortcut;
      all.classList.toggle('ps5-bp-chosen',library);
      libraryView.hidden=!library;
      if(library && (!wasLibrary || !fan.childElementCount))showLibrary(records);
      const base=86*unit,extra=43*unit;
      const room=width*.938-(shortcut?100*unit:0);
      const visible=Math.max(2,Math.round((room-extra+14*unit)/(100*unit)));
      const gap=(room-extra-visible*base)/(visible-1);
      const step=base+gap;
      set('--ps5-hub-spacing',gap+'px');
      first=library?Math.max(0,cards.length-visible):Math.max(0,Math.min(first,index,cards.length-visible));
      if(!library&&index>=first+visible)first=index-visible+1;
      const local=(index-first)*step;
      row.style.transform='translate3d('+(-first*step)+'px,0,0)';
      for(const [i,item] of items.entries()){
        item.slot.classList.toggle('ps5-bp-chosen',!library&&index===i);
        item.slot.style.visibility=i<first || i>=first+visible?'hidden':'';
      }
      title.dir='auto';
      setText(title,library?all.title:record.name);
      const after=local+base+extra+gap;
      const before=room-after<Math.min(370*unit,room*.38);
      title.style.left=(library||before?0:after)+'px';
      title.style.width=Math.max(0,library?room-extra-gap:before?local-gap:room-after)+'px';
      panel.classList.toggle('ps5-bp-library',library);
      if(library){
        if(active){clearData();active='';}
        return;
      }
      const key=record.id+'|'+record.name+'|'+String(!!record.app);
      if(key!==active){active=key;load(record);}
    }
    function dispose(){
      clearData();
      watch.disconnect();resize.disconnect();
      rail.removeEventListener('load',schedule,true);rail.removeEventListener('focusin',schedule);
      for(const key of ['--bp-h','--ps5-hub-u','--bp-top','--bp-bottom','--ps5-hub-spacing'])home.style.removeProperty(key);
      home.removeAttribute('data-ps5-bp-caption');home.removeAttribute('data-ps5-bp-home');
      rail.removeAttribute('data-ps5-bp-rail');cover.removeAttribute('data-ps5-bp-art');
      panel.remove();
    }
    return {main,home,rail,panel,paint,dispose};
  }
  let gridPanel, gridTimer;
  const hues=new Map();
  function libraryFocus(e){
    clearTimeout(gridTimer);
    const card=e.target.closest?.('[class~="_8yMpZzQWXLQ-"]');
    const pane=card?.closest('[role="tabpanel"]');
    if(!pane || !pane.closest(shell) || !doc.querySelector('#Main [role="tab"][id$="AllGames"]'))return;
    const root=getComputedStyle(doc.documentElement);
    if(!root.getPropertyValue('--ps5-bp-css')||root.getPropertyValue('--ps5-bp-mode').trim()==='off')return;
    gridPanel=pane;attr(pane,'data-ps5-bp-grid');
    gridTimer=setTimeout(()=>{
      if(doc.hidden||!pane.isConnected||!card.isConnected)return;
      const img=card.querySelector('img');
      if(!img?.naturalWidth)return;
      const src=img.currentSrc||img.src;
      if(!hues.has(src)){
        if(hues.size>=80)hues.delete(hues.keys().next().value);
        hues.set(src,safe(()=>sampleCover(img))||'50 100 170');
      }
      pane.style.setProperty('--ps5-bp-color',hues.get(src));
    },105);
  }
  doc.addEventListener('focusin',libraryFocus,true);
  function releaseGrid(){
    doc.removeEventListener('focusin',libraryFocus,true);
    clearTimeout(gridTimer);
    gridPanel?.removeAttribute('data-ps5-bp-grid');
    gridPanel?.style.removeProperty('--ps5-bp-color');
  }


  // Steam mounts the game view inside a shared window. Identify the game
  // from its own action panel, never from the last highlighted Home tile.
  const gameSelector='[class~="FxbXgQP6ze4-"]';
  const actionSelector='[class~="XzQVNZx-stM-"]';
  const scrollerSelector='[class~="shMQ9aPAAXY-"]';
  const bannerSelector='[class~="tBc3IiNaaho-"]';
  const tabsSelector='[class~="hKFZHHtKR24-"]';
  let hub;
  function gameContext(box,action,banner) {
    let app,nav;
    const row=action.querySelector('[class~="wQlggxDDlMM-"]')||action;
    const key=Object.keys(row).find(k=>k.startsWith('__reactFiber$'));
    let f=key && row[key];
    for(let i=0;f && i<50;i++,f=f.return){
      const props=f.memoizedProps;
      if(!app && props?.overview?.appid)app=props.overview;
      const v=props?.value;
      if(v?.Element===box && v.Tree?.CreateNode)nav=v;
      if(app && nav)break;
    }
    if(!app){
      const src=Array.from(banner.querySelectorAll('img,[style]')).map(e=>e.src||e.style.backgroundImage).join(' ');
      const id=Number(src.match(/\/(?:assets|apps|customimages|librarycache)\/(\d+)[/_.]/)?.[1]);
      if(id)app=safe(()=>store('appStore').GetAppOverviewByAppID(id));
    }
    return {app,nav};
  }

  // Register only the new controls with the parent's Steam navigation tree.
  // The original action stays mounted and receives Steam's normal autofocus.
  function registerControl(el,parent,layout,cleanups){
    if(!parent)return;
    return safe(()=>{
      const tree=parent.Tree;
      const node=tree.CreateNode(parent,parent.m_FocusRing);
      node.SetProperties(layout?{layout}:{focusable:true,noFocusRing:true,actionDescriptionMap:{1:el.dataset.prompt||el.title}});
      cleanups.push(tree.RegisterNavigationItem(node,el));
      return node;
    });
  }
  const unwind=items=>{while(items.length)safe(items.pop());};
  function mountGame(main,box,action,scroller,banner,{app,nav}){
    const id=Number(app.appid);
    const tabs=box.querySelector(tabsSelector);
    const top=note('game-top'),bottom=note('game-bottom'),feed=note('feed');
    const ru=/^ru/i.test(doc.documentElement.lang||navigator.language)||/[а-яё]/i.test(action.textContent+' '+tabs.textContent);
    const tools=viewTools(top,ru),{tr,date,make,icon}=tools;
    const art=make('game-art'),badge=make('game-badge'),cover=make('game-cover',badge),title=make('game-name',badge);
    const copy=make('game-copy'),mark=make('mark',copy),heading=make('heading',copy),desc=make('desc',copy),last=make('last',copy);
    const stats=make('stats',bottom),right=make('right',bottom),cloud=note('cloud');
    const cardsUI=statCards(tools,stats,right),trophy=cardsUI.achievement.el;
    const jump=make('jump',bottom);
    const details=store('appDetailsStore'),lib=store('appStore');
    const controller=new AbortController(),cleanups=[],trophyNav=[];
    const active=()=>!controller.signal.aborted && top.isConnected;
    const validStore=Number.isSafeInteger(id)&&id>0&&id<2147483648&&!safe(()=>app.BIsModOrShortcut(),false);
    const bandwidth=setting('library_low_bandwidth_mode');
    let returned,reg,second,timer,list=[],events=[];
    const resize=new ResizeObserver(schedule);
    resize.observe(main);resize.observe(scroller);
    const watch=new MutationObserver(schedule);
    watch.observe(banner,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
    watch.observe(action,{childList:true,subtree:true});
    watch.observe(scroller,{attributes:true,attributeFilter:['class']});
    box.insertBefore(top,action);
    action.after(bottom);
    box.insertBefore(feed,tabs);
    attr(box,'data-ps5-game');
    attr(banner,'data-ps5-original');
    const size=()=>{
      // Keep Steam's remaining-time indicator on free weekends and trials.
      const trial=typeof app.selected_per_client_data?.playtime_left==='number'||detailsOf(id)?.unTimedTrialSecondsAllowed>0;
      box.toggleAttribute('data-ps5-time',!trial && app.minutes_playtime_forever>0 && app.rt_last_time_played>0);
      const h=Math.min(main.clientHeight,scroller.clientHeight||main.clientHeight);
      const foot=doc.getElementById('Footer');
      const reserve=foot&&getComputedStyle(foot).position==='absolute'?foot.offsetHeight:0;
      const height=h-reserve;
      const unit=Math.min(height/980,main.clientWidth/1460);
      box.style.setProperty('--ps5-hub-u',unit.toFixed(4)+'px');
      box.style.setProperty('--pg-height',height+'px');
    };
    size();
    const move=(where,behavior='smooth')=>{
      if(!active())return;
      const y=where?scroller.scrollTop+where.getBoundingClientRect().top-scroller.getBoundingClientRect().top:0;
      scroller.scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':behavior});
    };
    const button=(el,label,activate)=>{
      el.setAttribute('role','button');el.tabIndex=0;el.title=label;
      el.onclick=activate;
      el.addEventListener('vgp_onok',e=>{
        e.preventDefault();e.stopPropagation();
        if(!e.detail?.is_repeat)el.click();
      });
      el.onkeydown=e=>{
        if((e.key==='Enter'||e.key===' ')&&!e.defaultPrevented){
          e.stopPropagation();e.preventDefault();if(!e.repeat)el.click();
        }
      };
    };
    const ownTab=()=>tabs.querySelector('[role="tab"][id$="YourStuff"]');
    const openTab=tab=>{if(tab){tab.focus({preventScroll:true});tab.click();}};
    button(trophy,tr('Открыть достижения','Open achievements'),()=>openTab(ownTab()));
    trophy.onfocus=()=>move(null);
    jump.onclick=()=>feed.childElementCount && !feed.hidden?move(feed):openTab(tabs.querySelector('[role="tab"]'));
    const name=app.display_name || app.sort_as || '';
    setText(title,name);setText(heading,name);
    portrait({app,id,card:box,src:''},cover);
    const logos=safe(()=>details.GetLogoImages(app).rgLogoImages);
    showImage(mark,[logos||[], '/assets/'+id+'/logo.png'],img=>{
      const inset=safe(()=>opaqueInset(img));
      if(inset)img.style.setProperty('object-view-box',inset);
    });
    const feedArt=make('game-art',feed);
    const hero=[
      listFrom(lib,'GetCustomHeroImageURLs',app),
      safe(()=>details.GetHeroImage(app).strHeroURL),
      safe(()=>details.GetHeroImages(app).rgHeroImages)||[],
      safe(()=>detailsOf(id).libraryAssets.strHeroURL),
      ...Array.from(banner.querySelectorAll('img')).map(img=>img.src).filter(s=>/hero/i.test(s)),
      '/assets/'+id+'/library_hero.jpg',listFrom(details,'GetHeaderImages',app)
    ];
    showImage(art,hero,img=>feedArt.append(img.cloneNode()));
    const openStore=path=>safe(()=>store('SteamClient').URL.ExecuteSteamURL('steam://openurl/https://store.steampowered.com/'+path));
    const shelf=(kind,label)=>{
      const area=make('game-section',feed),head=make('game-head',area),name=make('game-label',head);
      area.hidden=true;area.dataset.kind=kind;name.textContent=label;
      const track=make('game-track',area),unbind=[];
      const arrows=[-1,1].map(dir=>{
        const arrow=make('game-arrow',head);
        arrow.title=dir<0?tr('Назад','Previous'):tr('Далее','Next');
        arrow.textContent=dir<0?'‹':'›';
        arrow.onclick=()=>track.scrollBy({left:dir*(track.children[4]?.offsetLeft-track.firstElementChild.offsetLeft||track.clientWidth),behavior:'smooth'});
        return arrow;
      });
      const sync=()=>{
        const max=track.scrollWidth-track.clientWidth;
        arrows.forEach((a,i)=>{a.hidden=max<3;a.classList.toggle('ps5-bp-end',i?track.scrollLeft>=max-2:track.scrollLeft<=2);});
      };
      track.onscroll=sync;
      const observer=new ResizeObserver(sync);observer.observe(track);
      cleanups.push(()=>{observer.disconnect();unwind(unbind);});
      let signature='';
      return {area,label,render(items){
        const sig=JSON.stringify(items);
        if(sig===signature || !active())return;
        if(track.contains(doc.activeElement))return;
        signature=sig;unwind(unbind);track.replaceChildren();
        area.hidden=!items.length;
        const row=items.length&&registerControl(track,nav,2,unbind);
        for(const item of items){
          const card=make('game-tile',track),image=make('tile-art',card);
          const caption=make('tile-name',card),meta=make('tile-meta',card);
          setText(caption,item.name);setText(meta,item.detail);
          card.dataset.prompt=kind==='news'?tr('Читать новость','Read news'):tr('В магазин','View in Store');
          button(card,item.name,()=>openStore(item.path));
          registerControl(card,row,0,unbind);
          card.onfocus=()=>{
            const left=card.offsetLeft,edge=left+card.offsetWidth-track.clientWidth;
            track.scrollLeft=Math.max(edge,Math.min(track.scrollLeft,left));
            move(feed);
          };
          showImage(image,item.art);
        }
        sync();
      }};
    };
    const news=shelf('news',tr('Новости','News')),dlc=shelf('dlc',tr('Дополнительный контент','Downloadable content'));
    const render=()=>{
      if(!active())return;
      safe(()=>paintStats(tools,cardsUI,{cloud,last,desc,returned},{app,id}));
      if(!ownTab())trophy.hidden=true;
      if(trophy.hidden)unwind(trophyNav);
      else if(!trophyNav.length)registerControl(trophy,nav,0,trophyNav);
      const native=safe(()=>Array.from(detailsOf(id).vecDLC),[]);
      const data=new Map();
      for(const d of list)if(d && (!d.parent_appid||Number(d.parent_appid)===id))data.set(Number(d.id),{d});
      for(const n of native){
        const key=Number(n?.unAppID);
        if(n && (data.has(key)||n.bAvailableOnStore!==false))data.set(key,{...data.get(key),n});
      }
      const items=[];
      for(const [key,{n,d}] of data){
        if(!(key>0&&Number.isSafeInteger(key))||key===id)continue;
        const a=safe(()=>lib.GetAppOverviewByAppID(key));
        const name=plain(n?.strName||d?.name||a?.display_name);
        if(!name)continue;
        const owned=n?.bOwned||n?.bInstalled||n?.rtPurchaseDate>0||d?.is_owned;
        const detail=owned?tr('В библиотеке','In library'):d?.release_date?.coming_soon||n?.bComingSoon?
          tr('Скоро выйдет','Coming soon'):d?.is_free||n?.bFree?tr('Бесплатно','Free'):tr('В магазине Steam ↗','Steam Store ↗');
        items.push({name,detail,path:'app/'+key+'/',art:[d?.header_image,n?.strStoreHeaderURL,n?.strHeaderURL,
          listFrom(details,'GetHeaderImages',a||{appid:key}),'/assets/'+key+'/header.jpg',
          !bandwidth && 'https://shared.steamstatic.com/store_item_assets/steam/apps/'+key+'/header.jpg']});
        if(items.length===24)break;
      }
      dlc.render(items);
      news.render(newsItems(id,events,ru).slice(0,12).map(e=>({name:e.name,detail:date(e.stamp),art:[e.url],path:'news/app/'+id+'/view/'+e.gid})));
      const labels=[news,dlc].filter(s=>!s.area.hidden).map(s=>s.label);
      feed.hidden=!labels.length;
      setText(jump,labels.join('   ·   ')||tr('Подробнее','More'));
    };
    const refresh=()=>safe(render);
    refresh();
    timer=setTimeout(()=>{
      if(!active())return;
      reg=safe(()=>details.RegisterForAppData(id,refresh));
      const use=(request,fn)=>Promise.resolve(request).then(data=>{if(active()){fn(data);refresh();}}).catch(()=>{});
      use(safe(()=>details.GetDescriptions(id)),data=>{returned=data;});
      if(!validStore)return;
      use(safe(()=>store('appAchievementProgressCache').GetAchievementProgress(id)),()=>{});
      const partner=store('partnerEventStore'),local=safe(()=>store('libraryEventStore').GetWhatsNewEvents());
      const update=safe(()=>partner.GetAppImportantUpdate(id));
      events=[...(Array.isArray(local)?local:local?.eventsToShow||[]),update?.event||update];
      refresh();
      if(!bandwidth){
        use(safe(()=>partner.LoadAdjacentPartnerEvents(null,null,id,0,12)),d=>{if(Array.isArray(d))events=events.concat(d);});
        const country=safe(()=>store('settingsStore').storePreferences.country_code)||store('g_strStoreCountryCode');
        const cc=typeof country==='string'&&/^[a-z]{2}$/i.test(country)?'&cc='+country:'';
        const url='https://store.steampowered.com/api/dlcforapp/?appid='+id+'&l='+tr('russian','english')+cc;
        use(fetch(url,{credentials:'include',signal:controller.signal}).then(r=>r.ok?r.json():null),
          d=>{if(d?.success&&Array.isArray(d.dlc))list=d.dlc;});
      }
      second=setTimeout(refresh,1100);
    },180);
    const dispose=()=>{
      controller.abort();watch.disconnect();resize.disconnect();
      clearTimeout(timer);clearTimeout(second);
      if(reg)safe(()=>typeof reg==='function'?reg():reg.unregister());
      unwind(trophyNav);unwind(cleanups);
      top.remove();bottom.remove();feed.remove();
      box.removeAttribute('data-ps5-game');box.removeAttribute('data-ps5-time');banner.removeAttribute('data-ps5-original');
      for(const prop of ['--ps5-hub-u','--pg-height'])box.style.removeProperty(prop);
    };
    return {box,action,top,id,size,dispose};
  }
  function updateGame(main){
    const box=main?.querySelector(gameSelector);
    const action=box?.querySelector(actionSelector);
    const scroller=box?.closest(scrollerSelector);
    const banner=scroller?.querySelector(bannerSelector);
    const ok=banner && action && box.querySelector(tabsSelector) && main.clientHeight>=430 && main.clientWidth>=630;
    const context=ok && safe(()=>gameContext(box,action,banner));
    const id=Number(context?.app?.appid);
    if(hub && (hub.id!==id || hub.box!==box || hub.action!==action || !hub.top.isConnected)){
      hub.dispose();hub=null;
    }
    if(!id)return;
    if(!hub)hub=mountGame(main,box,action,scroller,banner,context);
    else hub.size();
  }


  function update() {
    frame = 0;
    if (dead || doc.hidden) return;
    const root = getComputedStyle(doc.documentElement);
    const mode = root.getPropertyValue('--ps5-bp-mode').trim();
    const main = !root.getPropertyValue('--ps5-bp-css') || mode === 'compact' || mode === 'off' ? null : doc.querySelector(shell);
    const home = main && findHome(main);
    const rail = home && Array.from(home.children).find(el => el.querySelector(grid) ||
      el.querySelector('[class~="eOVDqb2TKgI-"]'));
    if (page && (page.home !== home || page.rail !== rail || !page.panel.isConnected)) {
      page.dispose();
      page = null;
    }
    updateGame(main);
    if (!rail) return;
    if (!page) page = mount(main, home, rail);
    page.paint();
  }
  // Observe view replacements, not every list update, time change or animation.
  const routes = new MutationObserver(records => {
    if (page && (!page.panel.isConnected || !page.rail.isConnected)) return schedule();
    if (hub && (!hub.box.isConnected || !hub.top.isConnected || !hub.action.isConnected)) return schedule();
    for (const r of records) {
      if (r.target === doc.head || r.target.parentNode === doc.head) return schedule();
      if (page) continue;
      for (const node of r.addedNodes) {
        if (node.nodeType !== 1) continue;
        const query = gameSelector + ', ' + actionSelector + ', ' + tabsSelector + ', ' + bannerSelector + ', ' + homeSelector + ', ' + grid + ', [role="tab"][id$="Recommended"], #Main, #Footer';
        if (node.matches(query) || node.querySelector(query)) return schedule();
      }
    }
  });
  routes.observe(doc, { childList: true, subtree: true });
  function resume(){
    if(dead)return;
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    if(!doc.hidden)schedule();
  }
  function suspend(event){
    if(!event.persisted)destroy();
    else if(frame){cancelAnimationFrame(frame);frame=0;}
  }
  doc.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow',resume);
  window.addEventListener('focus',resume);
  doc.addEventListener('load', scheduleStyles, true);
  function scheduleStyles(event) {
    if (event.target.tagName === 'LINK') schedule();
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('pagehide', suspend);
  function destroy() {
    dead = true;
    hub?.dispose();
    releaseGrid();
    routes.disconnect();
    cancelAnimationFrame(frame);
    page?.dispose();
    doc.removeEventListener('visibilitychange', resume);
    window.removeEventListener('pageshow',resume);
    window.removeEventListener('focus',resume);
    doc.removeEventListener('load', scheduleStyles, true);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('pagehide', suspend);
    delete window[key];
  }
  window[key] = destroy;
  schedule();
})();
