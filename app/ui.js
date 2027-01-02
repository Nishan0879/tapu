const $ = s => document.querySelector(s), island = $('#island'), room = $('#room');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const btn = (text, onclick, cls = 'link', props = {}) => el('button', { type: 'button', textContent: text, onclick, className: cls, ...props });
const run = (name, arg) => orla.do(name, arg);
const MACOS = navigator.platform.startsWith('Mac'), all = ['clip', 'notes', 'send', 'shelf', 'music', 'today', 'timer', 'shot', 'msgs', 'find', 'pc'].filter(k => !(MACOS && k === 'msgs'));
let order = all;   // the helpers that show
let S = null, tab = 'clip', mode = 'idle', filter = '', noteId = null, cooldown = 0, shrink, popTimer, message = '', popFrom = null, popAlert = false, popMsg = 0;

// ---------- opening and closing ----------
function setMode(m) {
  if (m === mode) return;
  clearTimeout(shrink);
  const growing = m === 'open' || (m === 'pop' && mode === 'idle');
  mode = m;
  const paint = () => { island.dataset.mode = m; $('#panel').inert = m !== 'open'; };
  if (growing) run('mode', m).then(() => requestAnimationFrame(paint));
  else { paint(); tubePlace(); cooldown = Date.now() + 450; shrink = setTimeout(() => run('mode', m), 340); }
}
let openedAt = 0;
// The click that opens the island must not also press what appears under the pointer.
island.addEventListener('click', e => { if (Date.now() - openedAt < 380) { e.stopPropagation(); e.preventDefault(); } }, true);
const open = () => { clearTimeout(popTimer); popMsg = 0; island.classList.remove('level', 'message'); if (mode !== 'open') { openedAt = Date.now(); if (popFrom) { tab = popFrom; popFrom = null; } showPeek(); setMode('open'); render(); } };
const close = () => { if (mode === 'open') { message = ''; speaking = false; setMode('idle'); document.activeElement?.blur(); } };

let hover, typedIn = false;
// A message waits while the pointer is on it, so there is time to click it.
const onMessage = () => popMsg && mode === 'pop';
const endPop = () => { popFrom = null; popAlert = false; popMsg = 0; island.classList.remove('alert', 'message'); if (mode === 'pop') { setMode('idle'); setTimeout(showPeek, 300); } };
island.addEventListener('mouseenter', () => { if (onMessage()) return clearTimeout(popTimer); if (mode !== 'open' && Date.now() > cooldown) hover = setTimeout(open, 130); });
island.addEventListener('mouseleave', () => { clearTimeout(hover); if (onMessage()) { clearTimeout(popTimer); popTimer = setTimeout(endPop, 1500); } });
island.addEventListener('mousedown', e => {
  if (e.button === 1 && mode !== 'open') { e.preventDefault(); return run('media', 'toggle'); }
  clearTimeout(hover);
  if (onMessage()) { if (e.button) return; run('openMessage', popMsg); clearTimeout(popTimer); cooldown = Date.now() + 1200; return endPop(); }
  open(); run('focus'); });
let speaking = false;   // the voice typing bar of Windows takes the focus; keep the note open
orla.on('blur', () => { if (!speaking) close(); }); orla.on('leave', close);
orla.on('toggle', () => mode === 'open' ? close() : open());
addEventListener('keydown', e => {
  if (e.key === 'Escape') close();
  // Typing with no field selected starts a search
  if (mode === 'open' && !e.ctrlKey && !e.metaKey && !e.altKey && /^[\p{L}\p{N}]$/u.test(e.key) && !e.target.closest?.('input,textarea') && (tab === 'music' || order.includes('find'))) { typedIn = true; if (tab === 'music') return room.querySelector('[data-keep=song]')?.focus();   // on the Music page, typing searches for a song
    go('find'); const f = room.querySelector('[data-keep=find]'); if (f) { query = ''; f.value = ''; f.focus(); } return; }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && order[e.key - 1]) { e.preventDefault(); go(order[e.key - 1]); }
});

// ---------- resting pill ----------
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(t % 60).padStart(2, '0'); };
const timerLeft = () => S.timer.running ? S.timer.endsAt - Date.now() : S.timer.left;
const watchNow = () => S.watch ? S.watch.base + (S.watch.from ? Date.now() - S.watch.from : 0) : 0;
let peekKey = '';
function showPeek(k) {
  k = k || (S?.timer?.running || S?.watch?.from ? 'timer' : S?.pc.media?.playing ? 'music' : tab);
  if (k !== peekKey) { peekKey = k; $('#peek').innerHTML = figure(k); }
}
function tick() {
  $('#clock').textContent = S?.timer?.running ? mmss(timerLeft()) : S?.watch?.from ? mmss(watchNow() - 999) : new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (mode === 'idle') showPeek();
  const day = String(new Date().getDate()); for (const n of document.querySelectorAll('.day')) if (n.textContent !== day) n.textContent = day;   // the date on the calendar
  const n = (S?.inbox || []).filter(m => m.unread).length, u = $('#unread'); u.hidden = !n; u.textContent = n > 9 ? '9+' : n;
  if (mode === 'open') room.querySelectorAll('[data-live]').forEach(n => LIVE[n.dataset.live]?.(n));
}
setInterval(tick, 250);
let sound;
function chime() {
  try {
    sound ||= new AudioContext(); sound.resume();
    [523, 659, 784, 659, 784].forEach((f, i) => {
      const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + .05 + i * .19;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g).connect(sound.destination); o.start(t); o.stop(t + .55);
    });
  } catch { }
}
let alertTimer;
// A slide from the touchpad edges
const LEVEL_FACE = { volume: 'music', media: 'music', brightness: 'pc', tabs: 'pc', zoom: 'pc', desktops: 'pc' };
orla.on('level', l => {
  if (mode === 'open' || onMessage() || (popAlert && mode === 'pop')) return;
  const n = $('#level'), bar = l.level !== null; popFrom = null;
  n.querySelector('b').textContent = l.text; n.querySelector('small').textContent = l.sub; n.querySelector('span').hidden = !bar; n.querySelector('i').style.width = (l.level || 0) * 100 + '%';
  island.classList.add('level'); island.dataset.act = l.act; showPeek(LEVEL_FACE[l.act]); setMode('pop');
  clearTimeout(popTimer); popTimer = setTimeout(() => { if (mode === 'pop') { setMode('idle'); setTimeout(() => { island.classList.remove('level'); showPeek(); }, 300); } }, 1100);
});
const popHere = (who, text) => onPop({ who, text });
const onPop = p => {
  if (p.alert) chime();
  if (mode === 'open') {
    if (p.alert) { const a = $('#alert'); a.textContent = p.text; a.msg = p.msg; a.hidden = false; clearTimeout(alertTimer); alertTimer = setTimeout(() => a.hidden = true, 9000); }
    return;
  }
  if (popAlert && mode === 'pop' && !p.alert) return;   // a reminder is more important than a copy notice
  if (onMessage() && !p.msg && !p.alert) return;   // so is a message
  popAlert = !!p.alert; popFrom = p.who; popMsg = p.msg || 0; island.classList.remove('level'); island.classList.toggle('message', !!popMsg);
  $('#poptext').textContent = p.text; $('#island').classList.toggle('alert', popAlert); showPeek(p.who); setMode('pop');
  clearTimeout(popTimer); if (!(popMsg && island.matches(':hover'))) popTimer = setTimeout(endPop, p.alert ? 9000 : popMsg ? 7000 : p.long ? 5000 : 2200);
};
orla.on('pop', onPop);
$('#alert').onclick = () => { const a = $('#alert'); a.hidden = true; if (a.msg) run('openMessage', a.msg); };

// ---------- tabs ----------
for (const k of all) {
  const b = el('button', { type: 'button', onclick: () => go(k), title: HELPERS[k].name });
  b.innerHTML = figure(k); b.append(el('span', { textContent: HELPERS[k].name }));
  b.setAttribute('role', 'tab'); b.setAttribute('aria-label', HELPERS[k].name); b.dataset.k = k; $('#tabs').append(b);
}
$('#tabs').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
  go(order[(order.indexOf(tab) + d + order.length) % order.length]); $('#tabs [aria-selected=true]').focus();
});
function go(k) { tab = k; speaking = false; sliding = false; message = ''; showPeek(); render(); }

// Eyes follow the pointer.
addEventListener('mousemove', e => {
  if (mode !== 'open') return;
  for (const eye of document.querySelectorAll('#tabs .eye')) {
    const r = eye.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2, d = Math.hypot(dx, dy) || 1, m = Math.min(2.2, d / 20);
    eye.lastChild.setAttribute('transform', `translate(${dx / d * m} ${dy / d * m})`);
  }
});

// ---------- rooms ----------
const empty = (title, text) => el('div', { className: 'empty' }, el('b', { textContent: title }), el('p', { className: 'hint', textContent: text }));
let sliding = false;
const rooms = {
  ...moreRooms,
  clip() {
    const head = pick('clip', ['Copied', 'Replies'], sub.clip === 'Replies' ? null : el('span', { className: 'hint last', textContent: '' }));
    if (sub.clip === 'Replies') return [head, ...replies()];
    const list = el('div', { className: 'list' });
    const fill = () => {
      const q = filter.toLowerCase(), hits = S.clips.filter(c => !q || (c.text || 'image').toLowerCase().includes(q)).sort((a, b) => !!b.pinned - !!a.pinned);
      list.replaceChildren(...hits.map(c => {
        const main = el('button', { type: 'button', className: 'main', title: 'Copy again', onclick: async () => { await run('copy', c.id); close(); } });
        if (c.kind === 'image') main.append(el('img', { src: c.thumb, alt: '' }), 'Image, ' + c.size); else { const col = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.text.trim()); if (col) main.append(el('i', { className: 'swatch', style: 'background:' + col[0] })); main.append(c.text.trim().replace(/\s+/g, ' ').slice(0, 200)); }
        return el('div', { className: 'clip' }, main,
          c.kind === 'text' && /^https?:\/\/\S+$/i.test(c.text.trim()) ? btn('Open', () => run('openLink', c.id)) : null,
          c.kind === 'image' ? btn('Copy text', async e => { e.target.textContent = 'Reading'; const r = await run('readClip', c.id); popText(r); }) : null,
          c.kind === 'text' ? btn(c.pinned ? 'Unpin' : 'Pin', () => run('pin', c.id), 'link' + (c.pinned ? ' on' : '')) : null,
          btn('Delete', () => run('dropClip', c.id)));
      }));
      if (!hits.length) list.append(el('p', { className: 'hint', textContent: 'Nothing here matches.' }));
    };
    const search = el('input', { placeholder: 'Search what you copied', value: filter, oninput: e => { filter = e.target.value; fill(); } });
    search.dataset.keep = 'search'; search.setAttribute('aria-label', 'Search what you copied');
    const pause = btn(S.pauseClip ? 'Resume' : 'Pause', () => run('pauseClip'));
    if (!S.clips.length) return [head, empty(S.pauseClip ? 'History is paused' : 'Copy something', S.pauseClip ? 'New copies are not kept until you resume.' : 'Your last 30 copies wait here. Click one to copy it again.'), el('div', { className: 'row' }, pause)];
    fill();
    head.lastChild.replaceWith(search); head.append(pause, btn('Clear', () => run('clearClips'), 'link', { title: 'Delete all copies that are not pinned' }));
    head.querySelector('.grow').remove();
    return [head, message ? el('p', { className: 'hint', textContent: message }) : null, list];
  },
  notes() {
    const add = btn('New note', async () => { noteId = await run('newNote'); render(); room.querySelector('textarea')?.focus(); }, 'btn');
    if (!S.notes.length) return [empty('Write it before you lose it', 'Notes save by themselves on this computer.'), el('div', { className: 'row' }, add)];
    const cur = S.notes.find(n => n.id === noteId) || S.notes[0]; noteId = cur.id;
    const title = t => t.trim().split('\n')[0].slice(0, 60) || 'Empty note';
    const list = el('div', { className: 'list' }, ...S.notes.map(n => {
      const b = btn(title(n.text), () => { noteId = n.id; render(); }, 'item'); b.setAttribute('aria-current', n === cur); return b;
    }));
    const area = el('textarea', { value: cur.text, placeholder: 'Type here', oninput: e => { cur.text = e.target.value; list.querySelector('[aria-current=true]').textContent = title(cur.text); run('setNote', { id: cur.id, text: cur.text }); } });
    area.dataset.keep = 'note' + cur.id; area.setAttribute('aria-label', 'Note');
    return [el('div', { className: 'notes' }, el('aside', {}, add, list),
      el('section', {}, area, el('div', { className: 'row' }, S.mac ? null : btn(speaking ? 'Done' : 'Speak', async () => { speaking = !speaking; render(); const n = room.querySelector('textarea'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); if (speaking) await run('dictate'); }, 'btn quiet', { title: 'Type with your voice. This opens the voice typing of Windows.' }), el('span', { className: 'grow' }), btn('Copy note', async () => { await run('copyText', cur.text); }), btn('Delete note', () => run('dropNote', cur.id)))))];
  },
  send() {
    const p = S.phone;
    if (!p.on) return [empty('Your phone, no cable', p.error || 'Turn this on, then scan the code with your phone. Both must be on the same Wi-Fi. Text and files go directly between them.'), el('div', { className: 'row' }, btn('Turn on', () => run('phoneOn'), 'btn'))];
    if (p.error) return [empty('No network', p.error), el('div', { className: 'row' }, btn('Turn off', () => run('phoneOff'), 'btn'))];
    const area = el('textarea', { value: S.outText, placeholder: 'Text here shows on your phone', oninput: e => { S.outText = e.target.value; run('outText', e.target.value); } });
    area.dataset.keep = 'out'; area.setAttribute('aria-label', 'Text for your phone');
    return [el('div', { className: 'phone' }, el('img', { src: p.qr, alt: 'QR code for your phone' }), el('div', {},
      el('p', { className: 'hint', textContent: 'Scan with your phone camera. Your phone can also download the files on your shelf.' }), el('span', { className: 'url', textContent: p.url }), area,
      el('div', { className: 'row' }, btn('Turn off', () => run('phoneOff'), 'btn'), p.more ? btn('Page does not open?', () => run('phoneNext'), 'link', { title: 'Try a different network address. Now using ' + p.net }) : null)))];
  },
  shelf() {
    const got = S.download ? el('div', { className: 'row' }, el('span', { className: 'grow last', textContent: 'Downloaded: ' + S.download.name }), btn('Put on shelf', () => run('shelfDownload'), 'btn')) : null;
    if (!S.shelf.length) return [got, empty('Drop files here', 'Drag a file to the top of the screen. The island opens and holds it. Drag it out again into any app.')];
    return [got, el('div', { className: 'list files' }, ...S.shelf.map(f => {
      const b = el('button', { type: 'button', className: 'file', title: f.path, draggable: true, onclick: async () => { message = await run('openFile', f.id); render(); }, oncontextmenu: () => run('showFile', f.id) }, el('img', { src: f.icon || '', alt: '' }), el('span', { textContent: f.name }));
      b.addEventListener('dragstart', e => { e.preventDefault(); orla.drag(f.id); });
      return el('div', { className: 'cell' }, b, btn('Remove', () => run('dropFile', f.id), 'link x', { title: 'Take it off the shelf. The file is not deleted.' }));
    })), el('p', { className: 'hint', textContent: message || 'Click to open. Right-click to show the folder. Drag out to use.' })];
  }
};

function render() {
  if (!S || mode !== 'open') return;
  for (const b of $('#tabs').children) { b.hidden = !order.includes(b.dataset.k); const on = b.dataset.k === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
  paint(); tubeSize();
  // keep the cursor and scroll position when the room is redrawn
  const a = document.activeElement, keep = a?.dataset?.keep, sel = keep && [a.selectionStart, a.selectionEnd], typed = Object.fromEntries([...room.querySelectorAll('[data-draft]')].map(n => [n.dataset.keep, n.value])), top = room.querySelector('.list')?.scrollTop, same = room.dataset.tab === tab;
  room.replaceChildren(...rooms[tab]().filter(Boolean)); room.dataset.tab = tab; tick();
  if (same) for (const n of room.querySelectorAll('[data-draft]')) if (typed[n.dataset.keep]) n.value = typed[n.dataset.keep];
  if (same && top) { const l = room.querySelector('.list'); if (l) l.scrollTop = top; }
  if (keep) { const n = room.querySelector(`[data-keep="${CSS.escape(keep)}"]`); if (n) { n.focus(); try { n.setSelectionRange(...sel); } catch { } } }
  tubePlace();
}
// ---------- YouTube ----------
// The YouTube page is a separate view on top of this window. Tell Orla where it goes, or hide it.
let tubeTimer, tubeShown = false, tubeTall = false, tallTimer;
const tubeOn = () => !!S?.tube?.on && tab === 'music';
function tubeSize() {
  const want = tubeOn() && [S.settings.size, S.settings.screen, S.notch].join(); if (want === tubeTall) return; tubeTall = want; clearTimeout(tallTimer);
  if (want) run('tall', true).then(h => { document.body.style.setProperty('--tall', h - 16 + 'px'); document.body.classList.add('tall'); tubePlace(360); });
  else { document.body.classList.remove('tall'); tallTimer = setTimeout(() => run('tall', false), 340); }
}
function tubePlace(wait = 30) {
  clearTimeout(tubeTimer);
  if (tubeOn()) run('tubeLook', { bg: room.style.getPropertyValue('--room'), ink: getComputedStyle(document.body).getPropertyValue('--i').trim() });
  if (!tubeOn() || S.tube.error || S.tube.busy || mode !== 'open' || !$('#alert').hidden) { if (tubeShown) { tubeShown = false; run('tubeRect', null); } return; }
  tubeTimer = setTimeout(() => {
    const n = room.querySelector('.screen'); if (!n || mode !== 'open' || !tubeOn()) return;
    const r = n.getBoundingClientRect(), h = parseFloat(document.body.style.getPropertyValue('--tall')); if (island.getBoundingClientRect().height < h - 2) return tubePlace(60);
    tubeShown = true; run('tubeRect', { x: r.x, y: r.y, width: r.width, height: r.height });
  }, wait);
}
new MutationObserver(() => tubePlace()).observe($('#alert'), { attributes: true, attributeFilter: ['hidden'] });
// ---------- look ----------
const LOOKS = { island: null, night: null, paper: '#f1ece1', mint: '#9fd8bf', sky: '#a5cdf2', rose: '#f6b3c4', lilac: '#c9b8f2', sand: '#ecd3a0' };
function paint() {
  const look = S.settings.look, own = HELPERS[tab].color;
  document.body.classList.toggle('night', look === 'night');
  room.style.setProperty('--own', own); room.style.setProperty('--room', look === 'night' ? `color-mix(in srgb, ${own} 13%, #141922)` : LOOKS[look] || own);
  order = all.filter(k => k === 'pc' || !S.settings.hiddenTabs.includes(k));
  document.body.style.setProperty('--tab', Math.min(42, Math.floor(450 / order.length)) + 'px');
}
function shape() { paint(); if (!order.includes(tab)) tab = order[0]; document.body.classList.toggle('notch', S.notch > 0); document.body.style.setProperty('--nh', S.notch + 'px'); }
orla.on('state', s => { S = s; shape(); if (sliding) S.pc.vol ??= 0; render(); });
orla.on('live', p => { const { vol, mute } = p; const redraw = S && tab === 'music' && !sliding && mute !== S.pc.mute; if (S) S.pc = p; if (redraw) render(); });
run('state').then(s => { S = s; shape(); tick(); render(); });
// battery notices
navigator.getBattery?.().then(b => {
  battery = b; let low = false;
  const look = () => { if (b.charging || b.level > .25) low = false; if (!b.charging && b.level <= .15 && !low) { low = true; popHere('pc', `Battery is at ${Math.round(b.level * 100)}%. Connect the charger.`); } };
  b.addEventListener('levelchange', look); b.addEventListener('chargingchange', () => { look(); if (b.charging) popHere('pc', `Charging, ${Math.round(b.level * 100)}%`); }); look();
});

// ---------- dropping files ----------
let depth = 0;
addEventListener('dragenter', e => { if (![...e.dataTransfer.types].includes('Files')) return; depth++; if (tab !== 'shelf' && !(mode === 'open' && tab === 'pc' && sub.pc === 'Apps')) go('shelf'); open(); island.classList.add('drop'); });
addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; island.classList.remove('drop'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); depth = 0; island.classList.remove('drop'); const p = [...e.dataTransfer.files].map(orla.pathOf).filter(Boolean); if (p.length) run(tab === 'pc' ? 'addApps' : 'addFiles', p); });
