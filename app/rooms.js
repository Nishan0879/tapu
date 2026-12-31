// Music, Today, Timer and PC. (Loaded before ui.js, which supplies el, btn, run, S and render.)
const sub = { today: 'Calendar', timer: 'Timer', pc: 'Status' };
let battery = null, lastStats = null, breaks = false, editing = '';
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
  const left = el('div', { className: 'meters' }, ...meters(), ...(S.mac ? [] : [fact('Internet', s.speed ? `${speed(s.speed.down)} down, ${speed(s.speed.up)} up` : 'Measuring')]), fact('PC is on', onFor(s.up)));
  if (S.mac) return [left];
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

const moreRooms = {
  music() {
    const p = S.pc, m = p.media;
    if (p.error) return [empty('Music is not available', p.error)];
    if (!m) return [empty('Play something', p.note || (S.mac ? 'Start a song in Spotify or Music. The controls show here.' : 'Start a song or video in Spotify, a browser or another player. The controls show here.')), volumeRow()];
    const cover = S.art.key === m.key && S.art.url;
    return [el('div', { className: 'music' },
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
        el('p', { className: 'hint', textContent: 'On a computer, open Google Calendar, Settings, your calendar, "Integrate calendar". Copy "Secret address in iCal format" and paste it here. Tapu can only read the calendar. The link stays on this computer.' })),
        S.calError ? el('p', { className: 'hint', textContent: S.calError }) : null, form(() => run('setCalendar', u.value), u, add('Connect'))].filter(Boolean);
    }
    let day = '';
    const rows = S.events.flatMap(e => {
      const d = dayName(Math.max(e.start, new Date().setHours(0, 0, 0, 0))), out = [];
      if (d !== day) { day = d; out.push(el('h3', { textContent: d })); }
      out.push(el('div', { className: 'event' }, el('span', { className: 'num', textContent: e.allDay ? 'All day' : hm(e.start) }), el('span', { className: 'grow last', textContent: e.title, title: e.place }))); return out;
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
    if (t) return [head, live('timer', el('div', { className: 'big num' })), el('p', { className: 'hint', textContent: t.breaks ? (t.phase === 'break' ? 'Break' : `Focus, ${t.minutes} minutes`) : `${t.minutes} minute timer` }), el('div', { className: 'row' }, btn(t.running ? 'Pause' : 'Continue', () => run('pauseTimer'), 'btn'), btn('Stop', () => run('stopTimer'), 'btn quiet'))];
    const own = draft('mins', { type: 'number', min: 1, max: 1440, placeholder: 'Minutes', className: 'time' });
    const start = minutes => run('startTimer', { minutes, breaks });
    return [head, el('div', { className: 'presets' }, ...[5, 15, 25, 50].map(n => el('button', { type: 'button', onclick: () => start(n) }, el('b', { textContent: n }), 'minutes'))),
      form(() => { if (own.value) start(own.value); }, own, add('Start'), el('span', { className: 'grow' }), el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: breaks, onchange: e => { breaks = e.target.checked; } }), 'Repeat, with 5 minute breaks'))];
  },

  pc() {
    const head = pick('pc', ['Status', 'Apps', 'Settings']), p = S.pc;
    if (sub.pc === 'Apps') {
      const u = draft('site', { placeholder: 'Website, for example youtube.com' });
      return [head, form(async () => { const v = u.value; if (!v.trim()) return; u.value = ''; message = await run('addSite', v) ? '' : 'This is not a web address.'; render(); }, u, add('Add site')),
        el('div', { className: 'list files' }, ...S.apps.map(a => el('div', { className: 'cell' }, el('button', { type: 'button', className: 'file app', title: a.url || a.path, onclick: async () => { message = await run('openApp', a.id); if (message) render(); else close(); } },
          a.icon ? el('img', { src: a.icon, alt: '' }) : el('i', { className: 'letter', textContent: a.name[0].toUpperCase() }), el('span', { textContent: a.name })), btn('Remove', () => run('dropApp', a.id), 'link x')))),
        el('p', { className: 'hint', textContent: message || S.mac ? 'Drag an app from the Applications folder onto this page to add it.' : 'Drag an app or shortcut from the desktop onto this page to add it.' })];
    }
    if (sub.pc === 'Settings') {
      const s = S.settings, u = S.update, box = (label, on, act, off) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: on, disabled: !!off, onchange: act }), label);
      const set = key => e => run('setting', { key, value: e.target.checked });
      return [head, el('div', { className: 'checks' }, ...[box('Keep the screen on', S.awake, () => run('awake')), box(S.mac ? 'Open at login' : 'Start with Windows', s.login, set('login'), !s.canLogin), box('Hide in full screen', s.hideFull, set('hideFull')), box('Show a notice when I copy', s.copyNotice, set('copyNotice')), box('Show finished downloads', s.downloadNotice, set('downloadNotice')), S.mac ? null : box('Show messages from other apps', s.appNotices, set('appNotices'))].filter(Boolean)),
        el('div', { className: 'row' }, el('span', { textContent: 'Position' }), el('div', { className: 'pick' }, ...['left', 'center', 'right'].map(v => { const b = btn(v[0].toUpperCase() + v.slice(1), () => run('setting', { key: 'align', value: v }), ''); b.setAttribute('aria-pressed', s.align === v); return b; })), el('span', { className: 'grow' }), u.next && !u.busy ? btn(`Update to ${u.next}`, () => run('installUpdate'), 'btn') : btn(u.busy || u.error || `Version ${u.version}. Check for updates`, () => run('checkUpdate'), 'link')),
        S.monitors.length > 1 ? el('div', { className: 'row' }, el('span', { textContent: 'Show on' }), el('div', { className: 'pick' }, ...[...S.monitors.map(m => [m.name, m.id]), ['Follow the mouse', 'mouse']].map(([n, v]) => { const b = btn(n, () => run('setting', { key: 'screen', value: v }), ''); b.setAttribute('aria-pressed', s.screen === v); return b; }))) : null,
        el('div', { className: 'pages' }, el('p', { style: 'margin:0 0 6px', textContent: S.mac ? 'Open in System Settings' : 'Open in Windows Settings' }), el('div', { className: 'chips' }, ...[['Wi-Fi', 'network-wifi'], ['Bluetooth', 'bluetooth'], ['Display', 'display'], [S.mac ? 'Night Shift' : 'Night light', 'nightlight'], ['Sound', 'sound'], ['Updates', 'windowsupdate']].map(([n, v]) => btn(n, () => run('winPage', v), ''))))].filter(Boolean);
    }
    return [head, live('stats', el('div', { className: 'status' }, ...status())), el('div', { style: 'margin-top:auto', className: 'sliders' }, volumeRow(),
      ...brightRows(),
      p.error ? el('p', { className: 'hint', textContent: p.error }) : null)];
  }
};
