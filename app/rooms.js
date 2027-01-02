// Music, Today, Timer and PC. (Loaded before ui.js, which supplies el, btn, run, S and render.)
const sub = { clip: 'Copied', msgs: 'New', today: 'Calendar', timer: 'Timer', pc: 'Status' };
let battery = null, lastStats = null, breaks = false, focusOn = true, editing = '', shotId = '', query = '', chosen = 0, programs = [], replyId = '';
const pick = (room, names, extra) => el('div', { className: 'row' }, el('div', { className: 'pick', role: 'group' }, ...names.map(n => {
  const b = btn(n, () => { sub[room] = n; editing = ''; message = ''; render(); }, ''); b.setAttribute('aria-pressed', sub[room] === n); return b;
})), el('span', { className: 'grow' }), extra);
const slider = (label, value, max, act, live) => {
  const n = el('input', { type: 'range', min: 0, max, value, step: 1 }); n.setAttribute('aria-label', label);
  const fill = () => n.style.setProperty('--at', (n.max > 0 ? n.value / n.max * 100 : 0) + '%'); fill(); n.fill = fill;
  n.oninput = () => { sliding = true; fill(); clearTimeout(n.t); if (live) n.t = setTimeout(() => act(+n.value), 60); };
  n.onchange = () => { clearTimeout(n.t); act(+n.value); setTimeout(() => { sliding = false; }, 900); };
  return n;
};
const draft = (key, props) => { const n = el('input', props); n.dataset.keep = key; n.dataset.draft = 1; n.setAttribute('aria-label', props.placeholder); return n; };
const form = (go, ...kids) => el('form', { className: 'row', onsubmit: e => { e.preventDefault(); go(); } }, ...kids);
const add = (text = 'Add') => el('button', { type: 'submit', className: 'btn', textContent: text });
const gb = n => n > 1e12 ? (n / 1e12).toFixed(1) + ' TB' : Math.round(n / 1e9) + ' GB';
const hm = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayName = t => { const d = new Date(t).toDateString(), n = new Date(); if (d === n.toDateString()) return 'Today'; n.setDate(n.getDate() + 1); return d === n.toDateString() ? 'Tomorrow' : new Date(t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' }); };
const findZone = q => {
  q = q.trim().toLowerCase().replace(/\s+/g, '_'); if (!q) return null;
  const alias = { kathmandu: 'Asia/Kathmandu', nepal: 'Asia/Kathmandu', texas: 'America/Chicago', dallas: 'America/Chicago', kansas_city: 'America/Chicago', beijing: 'Asia/Shanghai', china: 'Asia/Shanghai', delhi: 'Asia/Kolkata', india: 'Asia/Kolkata', mumbai: 'Asia/Kolkata', utc: 'UTC' };
  const all = Intl.supportedValuesOf('timeZone');
  return alias[q] || all.find(z => z.toLowerCase().split('/').pop() === q) || all.find(z => z.toLowerCase().includes(q)) || null;
};

// Small parts that change every moment, without a full redraw
const LIVE = {
  pos: n => { const m = S.pc.media; if (!m || sliding) return; n.value = m.pos; n.fill(); },
  posText: n => { const m = S.pc.media; if (m) n.textContent = mmss(m.pos * 1000 - 999) + ' / ' + mmss(m.dur * 1000 - 999); },
  vol: n => { if (!sliding && S.pc.vol != null) { n.value = S.pc.vol; n.fill(); } },
  timer: n => { if (S.timer) n.textContent = mmss(timerLeft()); },
  watch: n => { n.textContent = mmss(watchNow() - 999); },
  zone: n => { n.textContent = new Date().toLocaleTimeString([], { timeZone: n.dataset.zone, hour: 'numeric', minute: '2-digit' }); },
  stats: n => { if (Date.now() - (n.at || 0) < 2000) return; n.at = Date.now(); run('stats').then(s => { lastStats = s; if (n.isConnected && !n.matches(':active')) n.replaceChildren(...status()); }); }
};
const live = (name, node, extra = {}) => { node.dataset.live = name; Object.assign(node.dataset, extra); return node; };
const volumeRow = () => S.pc.vol == null ? null : el('div', { className: 'row' }, btn(S.pc.mute ? 'Unmute' : 'Mute', () => run('mute'), 'link fixed'), live('vol', slider('Volume', S.pc.vol, 100, v => run('vol', v), true)));

function meters() {
  const s = lastStats, one = (name, part, text) => el('div', { className: 'meter' }, el('span', { textContent: name }), el('div', { className: 'bar' }, el('i', { style: `width:${Math.round((part || 0) * 100)}%` })), el('span', { textContent: text }));
  if (!s) return [];
  return [
    one('Processor', s.cpu, s.cpu == null ? 'Measuring' : Math.round(s.cpu * 100) + '% in use'),
    one('Memory', 1 - s.mem.free / s.mem.total, gb(s.mem.free) + ' free'),
    s.disk ? one('Disk', 1 - s.disk.free / s.disk.total, gb(s.disk.free) + ' free') : null,
    battery && !(battery.charging && battery.level === 1 && battery.chargingTime === 0) ? one('Battery', battery.level, Math.round(battery.level * 100) + '%' + (battery.charging ? ', charging' : '')) : null
  ].filter(Boolean);
}

// The status page: meters on the left, the largest apps on the right
const speed = b => b < 1000 ? '0 KB/s' : b < 1e6 ? Math.round(b / 1e3) + ' KB/s' : (b / 1e6).toFixed(b < 1e7 ? 1 : 0) + ' MB/s';
const onFor = s => { const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
let closing = '', closingAt = 0;
function status() {
  const s = lastStats; if (!s) return [];
  const fact = (name, text) => el('div', { className: 'meter fact' }, el('span', { textContent: name }), el('span', { className: 'num', textContent: text }));
  const left = el('div', { className: 'meters' }, ...meters(), fact('Internet', s.speed ? `${speed(s.speed.down)} down, ${speed(s.speed.up)} up` : 'Measuring'), fact('Restarted', onFor(s.up) + ' ago'));
  return [left, el('div', { className: 'heavy' }, el('b', { textContent: 'Largest open apps' }), ...(s.apps.length ? s.apps.map(a => {
    const sure = closing === a.id && Date.now() - closingAt < 4000;
    return el('div', { className: 'app' }, el('span', { className: 'grow last', textContent: a.name, title: a.name }), el('span', { className: 'num', textContent: a.mem < 1e9 ? Math.round(a.mem / 1e6) + ' MB' : (a.mem / 1e9).toFixed(1) + ' GB' }),
      btn(sure ? 'Sure?' : 'Close', e => { if (closing === a.id && Date.now() - closingAt < 4000) { closing = ''; run('closeApp', a.id); e.target.textContent = 'Closing'; } else { closing = a.id; closingAt = Date.now(); e.target.textContent = 'Sure?'; } }, 'link'));
  }) : [el('span', { textContent: 'Measuring' })]))];
}
function brightRows() {
  const p = S.pc, rows = [], row = (name, title, inner) => el('div', { className: 'row', title }, el('span', { className: 'fixed name wide', textContent: name }), inner);
  if (p.bright != null) rows.push(row('Brightness', '', slider('Brightness', p.bright, 100, v => run('bright', v))));
  for (const m of S.monitors) {
    if (m.bright != null) rows.push(row(m.name, m.model, slider(m.name + ' brightness', m.bright, 100, v => { m.bright = v; run('monitor', { id: m.id, value: v }); }, true)));
    else if (m.known && p.bright == null) rows.push(row(m.name, m.model, el('span', { className: 'hint', textContent: 'No brightness control. Turn on DDC/CI in the menu of this monitor.' })));
  }
  return rows;
}

const span = ms => { const m = Math.round(ms / 6e4), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const ago = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'now' : m < 60 ? m + ' min' : hm(t); };
// Sound and microphone share one row of the Status page
const micRow = () => {
  const row = volumeRow(), m = S.pc.mic; if (typeof m !== 'boolean') return row;
  const b = btn(m ? 'Microphone off' : 'Microphone on', () => run('mic'), 'btn quiet small' + (m ? ' warn' : '')); b.title = m ? 'No app can hear you. Click to turn the microphone on.' : 'Click to turn the microphone off in all apps.'; b.setAttribute('aria-pressed', !m);
  if (!row) return el('div', { className: 'row' }, b);
  row.append(b); return row;
};
const popText = r => { message = r.error || `Copied ${r.words} ${r.words === 1 ? 'word' : 'words'}`; render(); };
// Texts that the user sends often
function replies() {
  const cur = S.replies.find(r => r.id === replyId), t = el('textarea', { rows: 2, placeholder: 'A text you send often, for example an address or a price' });
  t.dataset.keep = 'reply'; t.dataset.draft = 1; t.setAttribute('aria-label', 'Text of the reply'); if (cur) t.value = cur.text;
  const save = async () => { const v = t.value; if (!v.trim()) return; t.value = ''; const i = replyId; replyId = ''; delete t.dataset.draft; await run('setReply', { id: i, text: v }); };
  return [el('div', { className: 'row' }, t, btn(cur ? 'Save' : 'Add', save, 'btn')),
    el('div', { className: 'list' }, ...S.replies.map(r => el('div', { className: 'clip' }, el('button', { type: 'button', className: 'main', title: r.text, textContent: r.text.replace(/\s+/g, ' ').slice(0, 200), onclick: async () => { await run('copyReply', r.id); close(); } }),
      btn('Edit', () => { replyId = r.id; const n = room.querySelector('[data-keep=reply]'); if (n) delete n.dataset.draft; render(); room.querySelector('[data-keep=reply]').focus(); }), btn('Delete', () => { if (replyId === r.id) replyId = ''; run('dropReply', r.id); }))),
      S.replies.length ? null : el('p', { className: 'hint', textContent: 'Add a text, then click it to copy it. Paste it in any app.' }))];
}
// Everything that Search can open
function results(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const words = q.split(/\s+/), flat = t => String(t || '').replace(/\s+/g, ' ').trim(), out = [];
  const put = (kind, face, items, text, act, max = 4) => {
    out.push(...items.map(i => [i, flat(text(i)).toLowerCase()]).filter(([, t]) => words.every(w => t.includes(w))).map(([i, t]) => ({ kind, face, text: flat(text(i)).slice(0, 160), act: () => act(i), rank: t.startsWith(q) ? 0 : t.includes(' ' + q) ? 1 : 2 })).sort((a, b) => a.rank - b.rank).slice(0, max));
  };
  const show = (k, s) => { if (s) sub[k] = s; go(k); };
  put('App', 'pc', S.apps, a => a.name, async a => { const e = await run('openApp', a.id); if (!e) close(); });
  put('App', 'pc', programs, n => n, async n => { const e = await run('openProgram', n); if (!e) close(); }, 5);
  put('Reply', 'clip', S.replies, r => r.text, async r => { await run('copyReply', r.id); close(); });
  put('Note', 'notes', S.notes, n => n.text, n => { noteId = n.id; show('notes'); });
  put('Copied', 'clip', S.clips.filter(c => c.kind === 'text'), c => c.text, async c => { await run('copy', c.id); close(); });
  put('File', 'shelf', S.shelf, f => f.name, f => { run('openFile', f.id); close(); });
  put('Screenshot', 'shot', S.shots, f => f.name, f => { shotId = f.id; show('shot'); }, 2);
  put('To-do', 'today', S.todos.filter(t => !t.done), t => t.text, () => show('today', 'To-do'));
  put('Event', 'today', S.events, e => e.title, () => show('today', 'Calendar'), 3);
  put('Message', 'msgs', S.inbox, m => [m.app, m.title, m.body].join(' '), () => show('msgs', 'New'));
  put('Helper', 'pc', order, k => HELPERS[k].name, k => show(k), 2);
  const seen = new Set();
  return [...out.sort((a, b) => a.rank - b.rank).filter(r => !seen.has(r.kind + r.text.toLowerCase()) && seen.add(r.kind + r.text.toLowerCase())).slice(0, 30), { kind: 'Web', face: 'find', text: 'Search the web for "' + flat(query).slice(0, 80) + '"', act: () => { run('webSearch', query.trim()); close(); } }];
}

const moreRooms = {
  find() {
    const list = el('div', { className: 'list found', role: 'listbox' }); let hits = [];
    const mark = () => { [...list.children].forEach((n, i) => n.setAttribute('aria-selected', i === chosen)); list.children[chosen]?.scrollIntoView({ block: 'nearest' }); };
    const fill = () => {
      hits = results(query); chosen = Math.max(0, Math.min(chosen, hits.length - 1));
      list.replaceChildren(...(hits.length ? hits.map(h => { const b = el('button', { type: 'button', innerHTML: figure(h.face), onclick: h.act, tabIndex: -1 }); b.append(el('span', { className: 'grow last', textContent: h.text }), el('small', { textContent: h.kind })); b.setAttribute('role', 'option'); return b; }) : [el('p', { className: 'hint', textContent: 'Finds your apps, notes, copies, replies, files, tasks, events and messages.' })]));
      if (hits.length) mark();
    };
    const q = el('input', { value: query, placeholder: 'Search everything in Orla', oninput: e => { query = e.target.value; chosen = 0; fill(); }, onkeydown: e => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && hits.length) { e.preventDefault(); chosen = (chosen + d + hits.length) % hits.length; mark(); }
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); hits[chosen]?.act(); } } });
    q.dataset.keep = 'find'; q.setAttribute('aria-label', 'Search everything in Orla'); fill();
    run('programs').then(p => { if (p.length !== programs.length) { programs = p; if (list.isConnected) fill(); } });
    if (room.dataset.tab !== 'find') requestAnimationFrame(() => { const n = room.querySelector('[data-keep=find]'); if (n && tab === 'find') { n.focus(); if (!typedIn) n.select(); } typedIn = false; });
    return [q, list];
  },

  msgs() {
    const on = S.settings.appNotices, off = btn('Turn off', () => run('setting', { key: 'appNotices', value: false }));
    if (!on) return [empty('See messages from your apps', S.pc.note && /notif|message/i.test(S.pc.note) ? S.pc.note : 'Orla shows the notifications that Windows gets, for example from WhatsApp or Mail. They stay on this computer and are not saved.'), el('div', { className: 'row' }, btn('Turn on', () => run('setting', { key: 'appNotices', value: true }), 'btn'))];
    if (sub.msgs === 'Apps') return [pick('msgs', ['New', 'Apps'], off),
      el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: S.settings.focusMode, onchange: e => run('setting', { key: 'focusMode', value: e.target.checked }) }), 'Keep messages quiet while a focus timer runs'),
      el('p', { style: 'margin:4px 0 -4px', textContent: 'Show messages from' }),
      el('div', { className: 'list checks' }, ...S.seenApps.map(a => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: !S.mutedApps.includes(a), onchange: e => run('muteApp', { app: a, on: !e.target.checked }) }), el('span', { className: 'last', textContent: a }))), S.seenApps.length ? null : el('p', { className: 'hint', textContent: 'Apps show here after their first message.' }))];
    if (S.inbox.some(m => m.unread)) setTimeout(() => { if (mode === 'open' && tab === 'msgs') run('readMessages'); }, 1500);
    return [pick('msgs', ['New', 'Apps'], S.inbox.length ? btn('Clear all', () => run('dropMessage', 'all')) : null),
      S.inbox.length ? el('div', { className: 'list' }, ...S.inbox.map(m => el('div', { className: 'clip msg' + (m.unread ? ' unread' : '') },
        el('button', { type: 'button', className: 'main', title: m.open ? 'Open ' + m.app : m.body, onclick: async () => { if (m.open && await run('openMessage', m.open)) close(); } }, el('b', { textContent: m.title || m.app }), el('span', { textContent: m.body.replace(/\s+/g, ' ') }), el('small', { textContent: m.app + ', ' + ago(m.at) })),
        btn('Copy', () => run('copyText', m.body || m.title)), btn('Delete', () => run('dropMessage', m.id))))) : empty('No messages', 'New messages wait here until you close Orla.')];
  },

  shot() {
    const go1 = btn('Take a screenshot', async () => { message = ''; close(); setTimeout(async () => { const e = await run('capture'); if (e) popHere('shot', e); }, 420); }, 'btn');
    if (!S.shots.length) return [empty('Capture a part of the screen', S.mac ? 'Select an area. Orla keeps the picture here and can copy the text in it. macOS asks one time for the permission to record the screen.' : 'Select an area. Orla keeps the picture here and can copy the text in it.'), el('div', { className: 'row' }, go1)];
    const cur = S.shots.find(s => s.id === shotId) || S.shots[0]; shotId = cur.id;
    const big = el('button', { type: 'button', className: 'bigshot', title: 'Click to open. Drag out to use.', draggable: true, onclick: () => run('openFile', cur.id) }, el('img', { src: cur.icon, alt: cur.name }));
    big.addEventListener('dragstart', e => { e.preventDefault(); orla.drag(cur.id); });
    return [el('div', { className: 'shots' }, big, el('div', { className: 'side' }, go1, el('div', { className: 'list strip' }, ...S.shots.map(s => { const b = el('button', { type: 'button', onclick: () => { shotId = s.id; message = ''; render(); }, title: s.name }, el('img', { src: s.icon, alt: s.name })); b.setAttribute('aria-current', s === cur); return b; })))),
      el('div', { className: 'row' }, btn('Copy picture', async () => { await run('copyShot', cur.id); close(); }, 'btn quiet'), btn('Copy text', async e => { e.target.textContent = 'Reading'; popText(await run('readShot', cur.id)); }, 'btn quiet'), btn('Show folder', () => run('showFile', cur.id)), btn('Remove', () => { shotId = ''; run('dropShot', cur.id); }, 'link', { title: 'Take it off this list. The file stays in Pictures, Orla.' }), el('span', { className: 'hint last grow', textContent: message || cur.size }))];
  },

  music() {
    const p = S.pc, m = p.media;
    const q = draft('song', { placeholder: 'Search a song, artist or video', maxLength: 200 }), last = S.settings.songOn;
    const go = on => { const v = q.value.trim(); if (!v) return q.focus(); q.value = ''; run('songSearch', { q: v, on }); if (on === 'Spotify') close(); };
    const find = form(() => go(last), q, ...['YouTube', 'Spotify'].map(n => btn(n, () => go(n), 'btn' + (n === last ? '' : ' quiet'), { title: `Search on ${n}${n === last ? ' (Enter)' : ''}` })));
    const y = S.tube;
    if (y.on) return [find, el('div', { className: 'row tubebar' }, btn('Back', () => run('tube', 'back'), 'link', { disabled: !y.back }), el('b', { className: 'grow last', textContent: y.note ? 'Google blocks sign-in inside apps' : y.busy ? 'Opening YouTube' : y.title || 'YouTube' }), btn('Open in browser', () => { run('tube', 'outside'); close(); }), btn('Stop', () => run('tube', 'stop'), 'link', { title: 'Close YouTube and stop the sound' })),
      el('div', { className: 'screen' }, y.error || y.busy ? el('p', { className: 'hint', textContent: y.error || 'Opening YouTube' }) : null)];
    if (p.error) return [find, empty('Music is not available', p.error)];
    if (!m) return [find, empty('Play something', p.note || (S.mac ? 'Start a song in Spotify or Music. The controls show here.' : 'Start a song or video in Spotify, a browser or another player. The controls show here.')), volumeRow()];
    const cover = S.art.key === m.key && S.art.url;
    return [find, el('div', { className: 'music' },
      cover ? el('img', { src: cover, alt: '', className: 'cover' }) : el('div', { className: 'cover none', innerHTML: figure('music') }),
      el('div', { className: 'side' }, el('b', { textContent: m.title, title: m.title }), el('p', { className: 'last', textContent: m.artist }),
        m.dur > 0 ? live('pos', slider('Position', m.pos, m.dur, v => { m.pos = v; run('seek', v); })) : null,
        m.dur > 0 ? live('posText', el('span', { className: 'hint num' })) : null,
        el('div', { className: 'row keys' }, btn('Previous', () => run('media', 'prev'), 'btn quiet'), btn(m.playing ? 'Pause' : 'Play', () => run('media', 'toggle'), 'btn'), btn('Next', () => run('media', 'next'), 'btn quiet')),
        volumeRow()))];
  },

  today() {
    const w = S.weather, city = draft('city', { placeholder: 'Your city' });
    const sky = editing === 'city' ? form(async () => { editing = ''; await run('setCity', city.value); }, city, add('Save'))
      : btn(S.weatherError || (w ? `${w.city}, ${w.now}°, ${w.sky}` : S.city ? 'Reading the weather' : 'Add weather'), () => { editing = 'city'; render(); room.querySelector('[data-keep=city]').focus(); }, 'link last', { title: w ? `Low ${w.low}°, high ${w.high}°, rain ${w.rain}%. Click to change the city.` : '' });
    const head = pick('today', ['Calendar', 'To-do'], sky);
    if (sub.today === 'To-do') {
      const t = draft('todo', { placeholder: 'What must you do?' }), done = S.todos.filter(x => x.done).length;
      return [head, form(async () => { const v = t.value; t.value = ''; await run('addTodo', v); }, t, add()),
        el('div', { className: 'list' }, ...[...S.todos].sort((a, b) => a.done - b.done).map(x => {
          const c = el('input', { type: 'checkbox', checked: x.done, onchange: () => run('tickTodo', x.id) });
          return el('div', { className: 'clip' }, el('label', { className: 'todo' + (x.done ? ' done' : '') }, c, el('span', { textContent: x.text })), btn('Delete', () => run('dropTodo', x.id)));
        }), S.todos.length ? null : el('p', { className: 'hint', textContent: 'Nothing on your list.' })),
        done ? el('div', { className: 'row' }, btn(`Clear ${done} done`, () => run('clearTodos'))) : null].filter(Boolean);
    }
    if (!S.calOn) {
      const u = draft('cal', { placeholder: 'https://calendar.google.com/calendar/ical/...', type: 'password', autocomplete: 'off' });
      return [head, el('div', { className: 'empty wide' }, el('b', { textContent: 'Connect your calendar' }),
        el('p', { className: 'hint', textContent: 'On a computer, open Google Calendar, Settings, your calendar, "Integrate calendar". Copy "Secret address in iCal format" and paste it here. Orla can only read the calendar. The link stays on this computer.' })),
        S.calError ? el('p', { className: 'hint', textContent: S.calError }) : null, form(() => run('setCalendar', u.value), u, add('Connect'))].filter(Boolean);
    }
    let day = '';
    const rows = S.events.flatMap(e => {
      const d = dayName(Math.max(e.start, new Date().setHours(0, 0, 0, 0))), out = [];
      if (d !== day) { day = d; out.push(el('h3', { textContent: d })); }
      out.push(el('div', { className: 'event' }, el('span', { className: 'num', textContent: e.allDay ? 'All day' : hm(e.start) }), el('span', { className: 'grow last', textContent: e.title, title: e.place }), e.link ? btn('Join', () => { run('join', { at: e.start, title: e.title }); close(); }, 'btn join') : null)); return out;
    });
    return [head, el('div', { className: 'list' }, ...(rows.length ? rows : [el('p', { className: 'hint', textContent: S.calError ? '' : 'No events in the next 7 days.' })])),
      el('div', { className: 'row' }, el('span', { className: 'hint grow last', textContent: S.calError }), btn('Refresh', () => run('refreshCalendar')), btn('Disconnect', () => run('dropCalendar')))];
  },

  timer() {
    const head = pick('timer', ['Timer', 'Stopwatch', 'Reminders', 'Clocks']);
    if (sub.timer === 'Stopwatch') {
      const w = S.watch;
      return [head, live('watch', el('div', { className: 'big num' })), el('div', { className: 'row' }, btn(w?.from ? 'Pause' : w ? 'Continue' : 'Start', () => run('watch', 'toggle'), 'btn'), w?.from ? btn('Lap', () => run('watch', 'lap'), 'btn quiet') : null, w && !w.from ? btn('Reset', () => run('watch', 'reset'), 'btn quiet') : null),
        el('div', { className: 'list' }, ...(w?.laps || []).map((l, i, a) => el('div', { className: 'event' }, el('span', { textContent: 'Lap ' + (a.length - i) }), el('span', { className: 'num', textContent: mmss(l - 999) }))))];
    }
    if (sub.timer === 'Reminders') {
      const t = draft('rem', { placeholder: 'Remind me to' }), at = draft('remAt', { type: 'time', placeholder: 'Time', className: 'time' });
      const every = el('input', { type: 'checkbox' });
      return [head, form(async () => {
        if (!t.value.trim() || !at.value) { message = 'Type the reminder and set a time.'; return render(); }
        const [h, m] = at.value.split(':'), d = new Date(); d.setHours(h, m, 0, 0); if (d <= Date.now()) d.setDate(d.getDate() + 1);
        const a = { text: t.value, at: +d, every: every.checked ? 1440 : 0 }; t.value = at.value = ''; message = ''; await run('addReminder', a);
      }, t, at, el('label', { className: 'tick' }, every, 'Daily'), add()),
      message ? el('p', { className: 'hint', textContent: message }) : null,
      el('div', { className: 'list' }, ...S.reminders.map(r => el('div', { className: 'clip' }, el('span', { className: 'grow last', style: 'padding:0 6px', textContent: r.text }), el('span', { className: 'num', textContent: (r.every === 1440 ? 'Daily' : r.every ? `Every ${r.every} min` : dayName(r.at)) + ', ' + hm(r.at) }), btn('Delete', () => run('dropReminder', r.id))))),
      S.reminders.some(r => r.text === 'Drink water') ? null : el('div', { className: 'row' }, btn('Remind me to drink water every hour', () => run('addReminder', { text: 'Drink water', at: Date.now() + 36e5, every: 60 }), 'btn quiet'))].filter(Boolean);
    }
    if (sub.timer === 'Clocks') {
      const q = draft('zone', { placeholder: 'City, for example Dallas' });
      return [head, form(async () => { const z = findZone(q.value); if (!z) { message = 'This city was not found. Try a large city near it.'; return render(); } const name = q.value.trim().replace(/(^|\s)\S/g, c => c.toUpperCase()); q.value = ''; message = ''; await run('addZone', { zone: z, name }); }, q, add()),
        message ? el('p', { className: 'hint', textContent: message }) : null,
        el('div', { className: 'list clocks' }, ...S.zones.map(z => el('div', { className: 'zone' }, el('span', { textContent: z.name }), live('zone', el('b', { className: 'num' }), { zone: z.zone }), btn('Delete', () => run('dropZone', z.id)))))].filter(Boolean);
    }
    const t = S.timer;
    if (t) return [head, live('timer', el('div', { className: 'big num' })), el('p', { className: 'hint', textContent: t.breaks ? (t.phase === 'break' ? 'Break' : `Focus, ${t.minutes} minutes`) : `${t.minutes} minute ${t.focus ? 'focus' : 'timer'}` }), S.quiet && S.settings.appNotices ? el('p', { className: 'hint', textContent: 'Messages are quiet. They wait in Messages.' }) : null, el('div', { className: 'row' }, btn(t.running ? 'Pause' : 'Continue', () => run('pauseTimer'), 'btn'), btn('Stop', () => run('stopTimer'), 'btn quiet'))];
    const own = draft('mins', { type: 'number', min: 1, max: 1440, placeholder: 'Minutes', className: 'time' });
    const start = minutes => run('startTimer', { minutes, breaks, focus: focusOn });
    return [head, el('div', { className: 'presets' }, ...[5, 15, 25, 50].map(n => el('button', { type: 'button', onclick: () => start(n) }, el('b', { textContent: n }), 'minutes'))),
      form(() => { if (own.value) start(own.value); }, own, add('Start'), el('span', { className: 'grow' }), el('label', { className: 'tick', title: 'Counts as focus time and keeps messages quiet' }, el('input', { type: 'checkbox', checked: focusOn, onchange: e => { focusOn = e.target.checked; } }), 'Focus'), el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: breaks, onchange: e => { breaks = e.target.checked; } }), 'Repeat, with breaks')),
      el('p', { className: 'hint', textContent: S.focus.week < 6e4 ? 'Your focus time shows here.' : `Focus time: ${span(S.focus.today)} today, ${span(S.focus.week)} in 7 days` })];
  },

  pc() {
    const head = pick('pc', ['Status', 'Apps', 'Look', ...(S.edge.can ? ['Edges'] : []), 'Settings']), p = S.pc;
    if (sub.pc === 'Apps') {
      const u = draft('site', { placeholder: 'Website, for example youtube.com' });
      return [head, form(async () => { const v = u.value; if (!v.trim()) return; u.value = ''; message = await run('addSite', v) ? '' : 'This is not a web address.'; render(); }, u, add('Add site')),
        el('div', { className: 'list files' }, ...S.apps.map(a => el('div', { className: 'cell' }, el('button', { type: 'button', className: 'file app', title: a.url || a.path, onclick: async () => { message = await run('openApp', a.id); if (message) render(); else close(); } },
          a.icon ? el('img', { src: a.icon, alt: '' }) : el('i', { className: 'letter', textContent: a.name[0].toUpperCase() }), el('span', { textContent: a.name })), btn('Remove', () => run('dropApp', a.id), 'link x')))),
        el('p', { className: 'hint', textContent: message || S.mac ? 'Drag an app from the Applications folder onto this page to add it.' : 'Drag an app or shortcut from the desktop onto this page to add it.' })];
    }
    if (sub.pc === 'Look') {
      const s = S.settings, set = (key, value) => () => run('setting', { key, value });
      return [head, el('div', { className: 'row' }, el('span', { className: 'fixed', textContent: 'Color' }), el('div', { className: 'looks' }, ...Object.keys(LOOKS).map(k => { const b = el('button', { type: 'button', className: 'look ' + k, title: k[0].toUpperCase() + k.slice(1), onclick: set('look', k), style: LOOKS[k] ? 'background:' + LOOKS[k] : '' }); b.setAttribute('aria-label', b.title + (k === 'island' ? ', a color for each helper' : '')); b.setAttribute('aria-pressed', s.look === k); return b; }))),
        S.notch ? null : el('div', { className: 'row' }, el('span', { className: 'fixed', textContent: 'Size' }), el('div', { className: 'pick' }, ...['small', 'normal', 'large', 'huge'].map(v => { const b = btn(v[0].toUpperCase() + v.slice(1), set('size', v), ''); b.setAttribute('aria-pressed', s.size === v); return b; }))),
        el('p', { style: 'margin:4px 0 -2px', textContent: 'Helpers that show' }),
        el('div', { className: 'who' }, ...all.filter(k => k !== 'pc').map(k => { const on = !s.hiddenTabs.includes(k), b = el('button', { type: 'button', innerHTML: figure(k), onclick: () => run('hideTab', { tab: k, on }) }); b.append(HELPERS[k].name); b.setAttribute('aria-pressed', on); return b; }))].filter(Boolean);
    }
    if (sub.pc === 'Edges') {
      const e = S.edge, does = ['Off', 'Volume', 'Brightness', 'Video position', 'Browser tabs', 'Zoom', 'Desktops'], color = ['#2a3442', '#5fd0c0', '#ffc24b', '#ff8b7e', '#b9a5f5', '#a4d45e', '#8ccbee'], a = n => e.edges[n] || 0;
      const strip = (n, x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${color[a(n)]}"/>`;
      const says = !e.on ? 'The edges are off.' : e.pads < 0 ? 'Starting' : !e.pads ? (S.mac ? 'No trackpad found.' : 'No precision touchpad found on this computer.') + ' The edges start when you connect one.' : !e.allowed ? 'One step is left. Click "Change the edges", then "Open Accessibility", and turn on Orla in the list.' : (e.key ? 'Hold the ` key (below Esc) and slide on an edge.' : 'Slide on an edge with one finger.') + ' Double-tap a top corner for more.';
      return [head, el('div', { className: 'row' }, el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: e.on, onchange: x => run('edges', x.target.checked) }), S.mac ? 'Use the edges of my trackpad' : 'Use the edges of my touchpad'), el('span', { className: 'grow' }), e.on ? btn('Change the edges', () => { run('edgeSettings'); close(); }, 'btn') : ''),
        e.on && e.edges.length ? el('div', { className: 'pad' }, el('div', { innerHTML: `<svg viewBox="0 0 210 134" aria-hidden="true"><rect width="210" height="134" rx="16" fill="#0d1420"/>${strip(0, 8, 26, 14, 82)}${strip(1, 188, 26, 14, 82)}${strip(2, 30, 8, 150, 14)}${strip(3, 30, 112, 150, 14)}</svg>` }),
          el('dl', {}, ...[['Left', 0], ['Right', 1], ['Top', 2], ['Bottom', 3]].flatMap(([n, i]) => [el('dt', { textContent: n }), el('dd', { textContent: does[a(i)] })]))) : null,
        el('p', { className: 'hint', textContent: says })].filter(Boolean);
    }
    if (sub.pc === 'Settings') {
      const s = S.settings, u = S.update, box = (label, on, act, off) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: on, disabled: !!off, onchange: act }), label);
      const set = key => e => run('setting', { key, value: e.target.checked });
      return [head, el('div', { className: 'checks' }, ...[box('Keep the screen on', S.awake, () => run('awake')), box(S.mac ? 'Open at login' : 'Start with Windows', s.login, set('login'), !s.canLogin), box('Hide in full screen', s.hideFull, set('hideFull')), box('Show a notice when I copy', s.copyNotice, set('copyNotice')), box('Show finished downloads', s.downloadNotice, set('downloadNotice')), S.mac ? null : box('Show messages from other apps', s.appNotices, set('appNotices'))].filter(Boolean)),
        el('div', { className: 'row' }, el('span', { textContent: 'Position' }), el('div', { className: 'pick' }, ...['left', 'center', 'right'].map(v => { const b = btn(v[0].toUpperCase() + v.slice(1), () => run('setting', { key: 'align', value: v }), ''); b.setAttribute('aria-pressed', s.align === v); return b; })), el('span', { className: 'grow' }), u.next && !u.busy ? btn(`Update to ${u.next}`, () => run('installUpdate'), 'btn') : btn(u.busy || u.error || `Version ${u.version}. Check for updates`, () => run('checkUpdate'), 'link')),
        S.monitors.length > 1 ? el('div', { className: 'row' }, el('span', { textContent: 'Show on' }), el('div', { className: 'pick' }, ...[...S.monitors.map(m => [m.name, m.id]), ['Follow the mouse', 'mouse']].map(([n, v]) => { const b = btn(n, () => run('setting', { key: 'screen', value: v }), ''); b.setAttribute('aria-pressed', s.screen === v); return b; }))) : null,
        el('div', { className: 'pages' }, el('p', { style: 'margin:0 0 6px', textContent: S.mac ? 'Open in System Settings' : 'Open in Windows Settings' }), el('div', { className: 'chips' }, ...[['Wi-Fi', 'network-wifi'], ['Bluetooth', 'bluetooth'], ['Display', 'display'], [S.mac ? 'Night Shift' : 'Night light', 'nightlight'], ['Sound', 'sound'], ['Updates', 'windowsupdate']].map(([n, v]) => btn(n, () => run('winPage', v), ''))))].filter(Boolean);
    }
    return [head, live('stats', el('div', { className: 'status' }, ...status())), el('div', { style: 'margin-top:auto', className: 'sliders' }, micRow(),
      ...brightRows(),
      p.error ? el('p', { className: 'hint', textContent: p.error }) : null)];
  }
};
