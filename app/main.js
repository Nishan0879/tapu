const { app, BrowserWindow, Tray, Menu, screen, ipcMain, clipboard, ClipboardItem, nativeImage, shell, globalShortcut, session, powerSaveBlocker, safeStorage } = require('electron');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const QR = require('qrcode');
const { createPhoneServer, addresses } = require('./phone');
const startHelper = require('./helper'), today = require('./today');
const os = require('os'), startBridge = require('./bridge'), startUpdates = require('./update'), startCapture = require('./capture'), programs = require('./programs'), old = require('./old'), startEdges = require('./edges'), startTube = require('./tube');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();
else old.takeData();
const id = () => crypto.randomBytes(6).toString('hex');
const HOTKEY = 'Control+Shift+Space', MAC = process.platform === 'darwin';
const SIZES = { idle: [150, 32], pop: [330, 32], open: [664, 404] };
// Height of the MacBook notch, or 0. Only the built-in screens with a notch are taller than 16:10.
function notch() {
  if (!MAC) return 0;
  const d = screen.getPrimaryDisplay(), b = d.bounds;
  return d.internal && b.width / b.height < 1.57 ? Math.max(32, d.workArea.y - b.y) : 0;
}
let shownNotch = 0;

let win, tray, mode = 'idle', hidden = false;
let store = { notes: [], shelf: [], pins: [], align: 'center', pauseClip: false,
  todos: [], reminders: [], zones: [], apps: [], city: null, cal: '', hideFull: true, copyNotice: true, downloadNotice: !MAC, appNotices: false, screen: '',
  replies: [], shots: [], seenApps: [], mutedApps: [], focusMode: true, focusDays: {}, look: 'island', size: 'normal', hiddenTabs: [], edges: true, edgesTold: false, songOn: 'YouTube' };   // on a Mac this needs a permission, so it starts off
let clips = [];            // unpinned history lives in memory only
let helper = null, pc = { media: null, mediaOk: false, vol: null, mute: false, bright: null, error: '' }, art = { key: '', url: '' }, fullHidden = false;
let edges = null, tube = null;
let updates = null, updateState = { version: app.getVersion(), next: '', busy: '', error: '' };
let monitorTimer = null;
let timer = null, watch = null, events = [], calError = '', weather = null, weatherError = '', awake = null, download = null;
let phone = null, addrIndex = 0, outText = '', phoneInfo = { on: false };

// ---------- saving ----------
const storeFile = () => path.join(app.getPath('userData'), 'orla.json');
function load() {
  let raw;
  try { raw = fs.readFileSync(storeFile(), 'utf8'); } catch { return; }
  try { store = { ...store, ...JSON.parse(raw) }; }
  catch { fs.copyFileSync(storeFile(), storeFile() + '.damaged'); }
  store.shelf = store.shelf.filter(f => fs.existsSync(f.path)); store.shots = store.shots.filter(f => fs.existsSync(f.path));
  clips = store.pins.map(p => ({ ...p, pinned: true }));
}
let saveTimer;
function saveNow() {
  clearTimeout(saveTimer);
  store.pins = clips.filter(c => c.pinned && c.kind === 'text').map(({ id, kind, text, at }) => ({ id, kind, text, at }));
  const tmp = storeFile() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store));
  fs.renameSync(tmp, storeFile());
}
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); };

// ---------- monitors ----------
let shownOn = 0;   // the monitor that shows the island
const withMouse = () => screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
function islandDisplay() {
  const all = screen.getAllDisplays();
  return store.screen === 'mouse' ? withMouse() : all.find(d => String(d.id) === store.screen) || screen.getPrimaryDisplay();
}
// Left to right: "Left monitor", "Right monitor". Windows gives pixels, Electron gives scaled units, so compare in pixels.
function monitors() {
  const all = screen.getAllDisplays(), beside = all.length === 2 && Math.abs(all[0].bounds.x - all[1].bounds.x) >= Math.abs(all[0].bounds.y - all[1].bounds.y);
  const names = all.length === 1 ? ['Monitor'] : all.length === 2 ? (beside ? ['Left monitor', 'Right monitor'] : ['Upper monitor', 'Lower monitor']) : all.map((_, i) => 'Monitor ' + (i + 1));
  return [...all].sort((a, b) => beside || all.length > 2 ? a.bounds.x - b.bounds.x : a.bounds.y - b.bounds.y).map((d, i) => {
    const px = process.platform === 'win32' ? screen.dipToScreenRect(null, d.bounds) : d.bounds, hw = (pc.monitors || []).find(m => Math.abs(m.x - px.x) < 3 && Math.abs(m.y - px.y) < 3);
    return { id: String(d.id), name: names[i], model: d.label || '', internal: !!d.internal, bright: hw && hw.bright >= 0 ? hw.bright : null, known: !!hw };
  });
}
// ---------- window ----------
const ZOOM = { small: .85, normal: 1, large: 1.2, huge: 1.4 }, zoom = () => ZOOM[store.size] || 1;
let tall = false;   // the island is taller while it shows YouTube
const tallHeight = (d, z) => Math.max(SIZES.open[1], Math.min(640, Math.floor(d.workArea.height * .9 / z)));
function place() {
  if (!win || win.isDestroyed()) return;
  const d = islandDisplay(), b = d.bounds, n = store.align === 'center' && d.id === screen.getPrimaryDisplay().id ? notch() : 0;
  shownOn = d.id;
  let [w, h] = SIZES[mode]; const z = n ? 1 : zoom(); if (mode === 'open' && tall) h = tallHeight(d, z); w = Math.round(w * z); h = Math.round(h * z); if (win.webContents.getZoomFactor() !== z) win.webContents.setZoomFactor(z);
  if (n) { if (mode === 'idle') [w, h] = [340, n]; if (mode === 'pop') [w, h] = [340, n + 34]; if (mode === 'open') h += n; }
  if (n !== shownNotch) { shownNotch = n; push(); }
  const at = { left: .25, center: .5, right: .75 }[store.align] || .5;
  let x = Math.round(b.x + b.width * at - w / 2);
  x = Math.max(b.x, Math.min(x, b.x + b.width - w));
  win.setBounds({ x, y: b.y, width: w, height: h });
}
function createWindow() {
  win = new BrowserWindow({
    ...(MAC ? { type: 'panel', enableLargerThanScreen: true, hiddenInMissionControl: true, roundedCorners: false } : {}),
    width: 150, height: 32, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false,
    fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false, title: 'Orla',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  spaces();
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('did-finish-load', () => place());
  win.once('ready-to-show', () => { place(); win.showInactive(); });
  win.on('blur', () => send('blur'));
}
// On a Mac the island is on every desktop. It joins full-screen spaces only if the user wants it there.
function spaces() { if (MAC) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: !store.hideFull, skipTransformProcessType: true }); }
const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };

// Close a hover-opened island when the pointer leaves it. A clicked (focused) island stays open.
// The app of each of the last messages, for a click on the message. The window gets only a number, not the app.
const messages = new Map(); let messageNo = 0, inbox = [];   // the list of messages is never saved
const remember = target => { messages.set(++messageNo, target); messages.delete(messageNo - 80); return messageNo; };
const keepMessage = app => typeof app !== 'string' || !app || app.length > 250 || /["',\/\x00-\x1f]/.test(app) ? 0 : remember({ app });
const quiet = () => store.focusMode && timer?.running && timer.focus && timer.phase !== 'break';
function onToast(t) {
  if (!store.appNotices) return;
  const clean = (v, n) => String(v || '').replace(/[ \t]+/g, ' ').trim().slice(0, n), m = { id: id(), at: Date.now(), app: clean(t.app, 60) || 'Other', title: clean(t.title, 200), body: clean(t.body, 1000) };
  if (!store.seenApps.includes(m.app)) { store.seenApps = [...store.seenApps, m.app].slice(-60); save(); }
  if (store.mutedApps.includes(m.app)) return push();
  m.open = keepMessage(t.open); m.unread = true; inbox = [m, ...inbox].slice(0, 50); push();
  if (!quiet()) send('pop', { msg: m.open, who: 'msgs', text: [m.app, m.title, m.body].filter(Boolean).map(s => s.replace(/\s+/g, ' ').slice(0, 80)).join(': '), long: true });
}
let outside = 0;
setInterval(() => {
  if (store.screen === 'mouse' && mode === 'idle' && win && !win.isDestroyed() && withMouse().id !== shownOn) place();
  if (mode !== 'open' || !win || win.isFocused()) { outside = 0; return; }
  const p = screen.getCursorScreenPoint(), b = win.getBounds();
  const inside = p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;
  outside = inside ? 0 : outside + 1;
  if (outside === 4) send('leave');
}, 150);

// ---------- state ----------
const state = () => ({
  clips: clips.map(({ png, ...c }) => c), notes: store.notes, pauseClip: store.pauseClip,
  mac: MAC, notch: shownNotch, shelf: store.shelf, phone: phoneInfo, outText, hotkey: 'Ctrl+Shift+Space',
  tube: tube?.state || { on: false }, pc: { ...pc, monitors: undefined }, monitors: monitors(), art, timer, watch, todos: store.todos, reminders: store.reminders, zones: store.zones, apps: store.apps,
  events, calOn: !!store.cal, calError, weather, weatherError, city: store.city?.name || '', download, awake: awake !== null, update: updateState, edge: edges?.state || { can: false },
  replies: store.replies, shots: store.shots, inbox, seenApps: store.seenApps, mutedApps: store.mutedApps, focus: focusTime(), quiet: !!quiet(),
  settings: { look: store.look, size: store.size, hiddenTabs: store.hiddenTabs, focusMode: store.focusMode, align: store.align, screen: store.screen || String(screen.getPrimaryDisplay().id), hideFull: store.hideFull, copyNotice: store.copyNotice, downloadNotice: store.downloadNotice, appNotices: store.appNotices, songOn: store.songOn, login: app.getLoginItemSettings().openAtLogin, canLogin: app.isPackaged }
});
const push = () => send('state', state());

// ---------- clipboard ----------
const EXCLUDE = `electron application/osclipboard;format="${MAC ? 'org.nspasteboard.ConcealedType' : 'ExcludeClipboardContentFromMonitorProcessing'}"`;
let last = null, lastImageAt = 0, imageGap = 2500, busy = false;
const sha = b => crypto.createHash('sha1').update(b).digest('hex');
function addClip(c) {
  const old = clips.find(x => x.key === c.key || (c.kind === 'text' && x.text === c.text));
  if (old) { clips = [old, ...clips.filter(x => x !== old)]; old.at = Date.now(); }
  else clips.unshift({ id: id(), at: Date.now(), ...c });
  let loose = 0;
  clips = clips.filter(x => x.pinned || ++loose <= 30);
  push();
}
const shots = startCapture({ helper: () => helper, newId: () => id() });
async function pollClipboard(first) {
  if (busy) return;
  busy = true;
  try {
    const text = await clipboard.readText();
    if (text) {
      const key = 't' + sha(text);
      if (key !== last) {
        last = key;
        const secret = await clipboard.has(EXCLUDE).catch(() => false);   // set by password managers
        if (!first && !store.pauseClip && !secret && text.trim() && text.length < 500000) {
          addClip({ kind: 'text', text, key });
          if (store.copyNotice) send('pop', { who: 'clip', text: 'Copied ' + text.trim().replace(/\s+/g, ' ').slice(0, 60) });
        }
      }
    } else if (Date.now() - lastImageAt > (shots.waits() ? 500 : imageGap) && await clipboard.has('image/png')) {
      const t = Date.now();
      const item = (await clipboard.read()).find(i => i.types.includes('image/png'));
      if (item) {
        const png = Buffer.from(await (await item.getType('image/png')).arrayBuffer());
        const key = 'i' + sha(png);
        if (key !== last) {
          last = key;
          if (!first && shots.waits()) {
            try { store.shots = [shots.keep(png), ...store.shots].slice(0, 24); save(); push(); send('pop', { who: 'shot', text: 'Screenshot saved', show: true }); }
            catch (e) { send('pop', { who: 'shot', text: 'The screenshot was not saved. ' + e.message, long: true }); }
          } else if (!first && !store.pauseClip) {
            const img = nativeImage.createFromBuffer(png), s = img.getSize();
            addClip({ kind: 'image', key, png, size: `${s.width} × ${s.height}`, thumb: img.resize({ height: Math.min(120, s.height) }).toDataURL() });
            if (store.copyNotice) send('pop', { who: 'clip', text: `Copied an image, ${s.width} × ${s.height}` });
          }
        }
      }
      lastImageAt = Date.now();
      imageGap = Math.max(2500, (lastImageAt - t) * 40);   // big images are checked less often
    }
  } catch { /* another program is holding the clipboard; the next poll tries again */ }
  busy = false;
}
async function copyClip(c) {
  if (c.kind === 'text') { last = 't' + sha(c.text); await clipboard.writeText(c.text); }
  else { await clipboard.write([new ClipboardItem({ 'image/png': new Blob([c.png], { type: 'image/png' }) })]); }
}

// ---------- shelf ----------
async function addFiles(paths) {
  for (const p of paths) {
    if (!p || store.shelf.some(f => f.path === p)) continue;
    let st; try { st = fs.statSync(p); } catch { continue; }
    let icon = '';
    try { icon = (await nativeImage.createThumbnailFromPath(p, { width: 96, height: 96 })).toDataURL(); }
    catch { try { icon = (await app.getFileIcon(p, { size: 'large' })).toDataURL(); } catch { } }
    store.shelf.unshift({ id: id(), path: p, name: path.basename(p), size: st.isDirectory() ? null : st.size, icon });
  }
  save(); push();
}

// ---------- phone ----------
async function phoneRefresh() {
  if (!phone) phoneInfo = { on: false };
  else {
    const list = addresses();
    if (!list.length) phoneInfo = { on: true, url: '', error: 'This computer is not on a network. Connect it to Wi-Fi, then turn this on again.' };
    else {
      const a = list[addrIndex % list.length];
      const url = `http://${a.address}:${phone.port}/${phone.token}/`;
      phoneInfo = { on: true, url, net: a.name, more: list.length > 1, qr: await QR.toDataURL(url, { margin: 1, width: 360, color: { dark: '#000000', light: '#ffffff' } }) };
    }
  }
  push();
}
async function phoneOn() {
  if (phone) return phoneRefresh();
  addrIndex = 0;
  try {
    phone = await createPhoneServer({
      saveDir: path.join(app.getPath('downloads'), 'Orla'),
      getState: () => ({ text: outText, files: store.shelf.filter(f => f.size != null).map(({ id, name, size }) => ({ id, name, size })) }),
      getFile: fid => store.shelf.find(f => f.id === fid && f.size != null),
      onText: async t => {
        const c = { kind: 'text', text: t, key: 't' + sha(t) };
        await copyClip(c); addClip(c);
        send('pop', { who: 'send', text: 'From phone: ' + t.trim().replace(/\s+/g, ' ').slice(0, 50) });
      },
      onFile: async p => { await addFiles([p]); send('pop', { who: 'send', text: 'From phone: ' + path.basename(p) }); },
      onIdle: () => phoneOff()
    });
    await phoneRefresh();
  } catch (e) { phone = null; phoneInfo = { on: false, error: 'Phone transfer did not start: ' + e.message }; push(); }
}
function phoneOff() { if (phone) phone.close(); phone = null; outText = ''; return phoneRefresh(); }

// ---------- Windows controls ----------
function startWindows() {
  helper = startHelper({
    testScript: app.isPackaged ? null : process.env.ORLA_TEST_HELPER,
    onStop: error => { pc = { ...pc, media: null, error }; push(); },
    onMessage: m => {
      if (m.log) return console.log('helper', m.log);
      if (MAC && m.media && m.media.key !== art.key) loadArt(m.media);
      if (m.note !== undefined && m.note !== pc.note) { pc.note = m.note; push(); }
      if (m.ready) { if (store.appNotices) helper?.send({ c: 'toasts', v: true }); return; }
      if (m.ocr) return shots.answer(m.ocr);
      if (m.toast) return onToast(m.toast);
      if ('toastError' in m) { store.appNotices = false; pc.note = m.toastError; save(); send('pop', { who: 'msgs', text: m.toastError, long: true }); return push(); }
      if ('bright' in m) { pc.bright = m.bright; return push(); }
      if (m.monitors) { pc.monitors = m.monitors; return push(); }
      if (m.status) {
        const s = m.status, now = Date.now(), was = pcMore;
        // no speed for the first answer, or after a change of network
        const speed = was.at && now - was.at < 20000 && s.rx >= was.rx && s.tx >= was.tx ? { down: (s.rx - was.rx) * 1000 / (now - was.at), up: (s.tx - was.tx) * 1000 / (now - was.at) } : null;
        pcMore = { at: now, rx: s.rx, tx: s.tx, speed, apps: [].concat(s.apps || []).filter(a => a && a.id).slice(0, 3).map(a => ({ id: String(a.id), name: String(a.name || a.id).slice(0, 60), mem: +a.mem || 0 })) };
        return;
      }
      if ('art' in m) {
        // the cover format is not stated, so let Electron decode it
        const img = m.art ? nativeImage.createFromBuffer(Buffer.from(m.art, 'base64')) : null;
        art = { key: m.key, url: img && !img.isEmpty() ? img.resize({ height: 320 }).toDataURL() : '' };
        return push();
      }
      const old = pc.media, was = JSON.stringify([old?.key, old?.playing, pc.mediaOk, pc.error]);
      pc = { ...pc, media: m.media || null, mediaOk: m.mediaOk, error: '' };
      const mic = typeof m.mic === 'boolean' ? m.mic : null, micNew = mic !== (pc.mic ?? null); pc.mic = mic;
      if (m.vol != null) { pc.vol = m.vol; pc.mute = m.mute; }
      if (JSON.stringify([pc.media?.key, pc.media?.playing, pc.mediaOk, pc.error]) !== was || micNew) push(); else send('live', pc);
      if (pc.media?.playing && old && old.key !== pc.media.key) send('pop', { who: 'music', text: [pc.media.title, pc.media.artist].filter(Boolean).join(', ') });
      // a full-screen video on one monitor does not hide the island on the other
      const full = !!m.full && (!m.fullAt || process.platform !== 'win32' || screen.getDisplayNearestPoint(screen.screenToDipPoint({ x: m.fullAt[0] + 5, y: m.fullAt[1] + 5 })).id === shownOn);
      const hide = full && store.hideFull && mode === 'idle';
      if (hide && !fullHidden) { fullHidden = true; win.hide(); }
      if (!full && fullHidden) { fullHidden = false; if (!hidden) win.showInactive(); }
    }
  });
}

async function loadArt({ key, art: from }) {
  art = { key, url: '' };
  if (!/^https:\/\/[a-z0-9.-]+\.(scdn|spotifycdn)\.com?\//.test(from || '')) return;
  try {
    const img = nativeImage.createFromBuffer(Buffer.from(await (await fetch(from, { signal: AbortSignal.timeout(8000) })).arrayBuffer()));
    if (art.key === key && !img.isEmpty()) { art = { key, url: img.resize({ height: 320 }).toDataURL() }; push(); }
  } catch { }
}

// ---------- timer, reminders, event alerts ----------
const alert = (who, text, msg = 0) => {
  if (fullHidden && !hidden) { fullHidden = false; win.showInactive(); }
  send('pop', { who, text, msg, alert: true });
};
const told = new Set();
let ticked = 0, focusSaved = 0;
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function focusTime() {
  let week = 0; for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); week += store.focusDays[dayKey(d)] || 0; }
  return { today: store.focusDays[dayKey(Date.now())] || 0, week };
}
function tick() {
  const now = Date.now();
  if (timer?.running && timer.focus && timer.phase !== 'break' && ticked) {
    const k = dayKey(now); store.focusDays[k] = (store.focusDays[k] || 0) + Math.max(0, Math.min(2000, now - ticked));
    if (now - focusSaved > 6e4) { focusSaved = now; for (const old of Object.keys(store.focusDays).slice(0, -30)) delete store.focusDays[old]; save(); }
  }
  ticked = now;
  if (timer?.running && timer.endsAt <= now) {
    if (timer.breaks) {
      const rest = timer.phase !== 'break', mins = rest ? 5 : timer.minutes;
      alert('timer', rest ? 'Focus is done. Take a 5 minute break.' : 'Break is over. Focus again.');
      timer = { ...timer, phase: rest ? 'break' : 'focus', total: mins * 6e4, endsAt: now + mins * 6e4 };
    } else { alert('timer', `${timer.minutes} minute timer is done`); timer = null; }
    push();
  }
  const due = store.reminders.filter(r => r.at <= now);
  for (const r of due) {
    alert('timer', r.text);
    if (r.every) r.at += Math.ceil((now - r.at + 1) / (r.every * 6e4)) * r.every * 6e4;
  }
  if (due.length) { store.reminders = store.reminders.filter(r => r.at > now); save(); push(); }
  for (const e of events) {
    const key = e.start + e.title;
    if (!e.allDay && e.link && !told.has('now' + key) && e.start - now <= 6e4 && now - e.start < 5 * 6e4) { told.add('now' + key); told.add(key); alert('today', `${e.title} ${e.start > now ? 'starts now' : 'has started'}. Click to join.`, remember({ url: e.link })); }
    if (!e.allDay && !told.has(key) && e.start > now && e.start - now <= 10 * 6e4) {
      told.add(key); alert('today', `${e.title} in ${Math.max(1, Math.round((e.start - now) / 6e4))} min`);
    }
  }
}

// ---------- calendar and weather ----------
const seal = t => safeStorage.isEncryptionAvailable() ? 'e:' + safeStorage.encryptString(t).toString('base64') : 'p:' + Buffer.from(t).toString('base64');
const unseal = t => { const b = Buffer.from(t.slice(2), 'base64'); return t[0] === 'e' ? safeStorage.decryptString(b) : b.toString(); };
const why = e => /decrypt/i.test(e.message) ? 'Paste your calendar link again. This copy of Orla cannot open the saved one.' : /fetch failed|timeout|abort/i.test(e.message) ? 'No answer. Check your internet connection.' : e.message;
async function refreshCalendar() {
  if (!store.cal) return;
  const at = store.cal;
  try { const list = await today.loadCalendar(unseal(at)); if (store.cal !== at) return; events = list; calError = ''; } catch (e) { calError = why(e); }
  push();
}
async function refreshWeather() {
  if (!store.city) return;
  const c = store.city;
  try { const w = await today.loadWeather(c); if (store.city !== c) return; weather = w; weatherError = ''; } catch (e) { weatherError = why(e); }
  push();
}

// ---------- finished downloads ----------
let watching = false;
function watchDownloads() {
  if (watching || (MAC && !store.downloadNotice)) return;
  watching = true;
  const dir = app.getPath('downloads'), known = new Set(), checking = new Set();
  try { fs.readdirSync(dir).forEach(n => known.add(n)); } catch { return; }
  const temp = /(\.(crdownload|part|partial|tmp|opdownload|download)|^desktop\.ini)$/i;
  const size = p => { try { const s = fs.statSync(p); return s.isFile() ? s.size : -1; } catch { return -1; } };
  try {
    fs.watch(dir, (_, name) => {
      if (!name || known.has(name) || checking.has(name) || temp.test(name)) return;
      checking.add(name);
      const p = path.join(dir, name); let was = -2;
      const check = () => {
        const s = size(p);
        if (s < 0) return checking.delete(name);
        if (s !== was || !s) { was = s; if (s) return setTimeout(check, 1200); return checking.delete(name); }
        checking.delete(name); known.add(name); download = { path: p, name };
        push(); if (store.downloadNotice) send('pop', { who: 'shelf', text: 'Downloaded ' + name });
      };
      check();
    }).on('error', () => { });
  } catch { }
}

// ---------- PC status and apps ----------
let cpuWas = null, pcMore = {}, pcAsked = 0;
function stats() {
  const t = os.cpus().reduce((a, c) => { for (const [k, v] of Object.entries(c.times)) { a.all += v; if (k === 'idle') a.idle += v; } return a; }, { all: 0, idle: 0 });
  const cpu = cpuWas && t.all > cpuWas.all ? 1 - (t.idle - cpuWas.idle) / (t.all - cpuWas.all) : null; cpuWas = t;
  let disk = null; try { const d = fs.statfsSync(process.platform === 'win32' ? (process.env.SystemDrive || 'C:') + '\\' : '/'); disk = { free: d.bavail * d.bsize, total: d.blocks * d.bsize }; } catch { }
  let free = os.freemem();
  if (MAC) { const m = process.getSystemMemoryInfo(); free = (m.free + (m.fileBacked || 0) + (m.purgeable || 0)) * 1024; }   // macOS counts cached files as used
  if (Date.now() - pcAsked > (MAC ? 3900 : 2900)) { pcAsked = Date.now(); helper?.send({ c: 'status' }); }
  return { speed: pcMore.speed || null, apps: pcMore.apps || [], cpu, mem: { free, total: os.totalmem() }, disk, up: os.uptime() };
}
function webUrl(u) {
  u = String(u).trim(); if (!/^[a-z][a-z0-9+.-]*:/i.test(u) || /^[\w.-]+:\d/.test(u)) u = 'https://' + u;
  try { const p = new URL(u); if (/^https?:$/.test(p.protocol) && /\.|^localhost$/.test(p.hostname)) return p.href; } catch { }
  return '';
}
async function addApps(paths) {
  for (const p of paths) {
    if (!fs.existsSync(p) || store.apps.some(a => a.path === p)) continue;
    let icon = ''; try { icon = (await app.getFileIcon(p, { size: 'large' })).toDataURL(); } catch { }
    store.apps.push({ id: id(), name: path.basename(p).replace(/\.(lnk|exe|url|app)$/i, ''), path: p, icon });
  }
  save(); push();
}
const MAC_PAGES = { 'network-wifi': 'com.apple.wifi-settings-extension', bluetooth: 'com.apple.BluetoothSettings', display: 'com.apple.Displays-Settings.extension', nightlight: 'com.apple.Displays-Settings.extension?nightShift', sound: 'com.apple.Sound-Settings.extension', windowsupdate: 'com.apple.Software-Update-Settings.extension' };
const PAGES = ['network-wifi', 'bluetooth', 'display', 'nightlight', 'sound', 'batterysaver', 'windowsupdate'];

// ---------- messages from the window ----------
const clipById = i => clips.find(c => c.id === i), fileById = i => store.shelf.find(f => f.id === i) || store.shots.find(f => f.id === i);
// Read the text in a picture and copy it
async function textOf(file) {
  const r = await shots.read(file); if (r.error) return r;
  const t = r.text.trim(); if (!t) return { error: 'No text was found in this picture.' };
  const c = { kind: 'text', text: t, key: 't' + sha(t) }; await copyClip(c); if (!store.pauseClip) addClip(c);
  return { words: t.split(/\s+/).length };
}
const actions = {
  state,
  mode: m => { if (SIZES[m]) { mode = m; outside = 0; place(); } },
  focus: () => win.focus(),
  copy: async i => { const c = clipById(i); if (c) { await copyClip(c); addClip(c); } },
  copyText: async t => { t = String(t); if (t) { const c = { kind: 'text', text: t, key: 't' + sha(t) }; await copyClip(c); addClip(c); } },
  pin: i => { const c = clipById(i); if (c) { c.pinned = !c.pinned; save(); push(); } },
  // music and sound
  media: a => helper?.send({ c: ['toggle', 'next', 'prev'].includes(a) ? a : '' }),
  seek: v => helper?.send({ c: 'seek', v: Math.max(0, +v || 0) }),
  vol: v => { pc.vol = Math.round(+v); helper?.send({ c: 'vol', v: pc.vol }); },
  mute: () => { pc.mute = !pc.mute; helper?.send({ c: 'mute', v: pc.mute }); push(); },
  monitor: ({ id, value }) => {
    const d = screen.getAllDisplays().find(d => String(d.id) === id); value = Math.round(+value); if (!d || MAC || !(value >= 0 && value <= 100)) return;
    const px = process.platform === 'win32' ? screen.dipToScreenRect(null, d.bounds) : d.bounds, hw = (pc.monitors || []).find(m => Math.abs(m.x - px.x) < 3 && Math.abs(m.y - px.y) < 3);
    if (!hw || hw.bright < 0) return;
    hw.bright = value;
    // a monitor needs about 0.1 s for each change, so send only the newest value
    if (!hw.wait) hw.wait = setTimeout(() => { hw.wait = null; helper?.send({ c: 'monitor', x: hw.x, y: hw.y, v: hw.bright }); }, 150);
  },
  closeApp: id => { if ((pcMore.apps || []).some(a => a.id === id)) { helper?.send({ c: 'closeApp', v: id }); pcAsked = 0; } },
  bright: v => { pc.bright = Math.round(+v); helper?.send({ c: 'bright', v: pc.bright }); },
  // timer, stopwatch, reminders, clocks
  startTimer: ({ minutes, breaks, focus }) => { minutes = Math.min(1440, Math.max(1, Math.round(+minutes) || 25)); timer = { minutes, breaks: !!breaks, focus: !!focus, phase: 'focus', total: minutes * 6e4, endsAt: Date.now() + minutes * 6e4, running: true }; push(); },
  pauseTimer: () => { if (!timer) return; timer = timer.running ? { ...timer, running: false, left: Math.max(0, timer.endsAt - Date.now()) } : { ...timer, running: true, endsAt: Date.now() + timer.left }; push(); },
  stopTimer: () => { timer = null; push(); },
  watch: a => {
    const now = Date.now(), sum = w => w.base + (w.from ? now - w.from : 0);
    if (a === 'reset') watch = null;
    else if (a === 'lap' && watch) watch = { ...watch, laps: [sum(watch), ...watch.laps].slice(0, 50) };
    else if (a === 'toggle') watch = !watch ? { base: 0, from: now, laps: [] } : watch.from ? { ...watch, base: sum(watch), from: 0 } : { ...watch, from: now };
    push();
  },
  addReminder: ({ text, at, every }) => { text = String(text).trim().slice(0, 200); if (!text || !(+at > Date.now())) return; store.reminders.push({ id: id(), text, at: +at, every: Math.max(0, Math.round(+every) || 0) }); store.reminders.sort((a, b) => a.at - b.at); save(); push(); },
  dropReminder: i => { store.reminders = store.reminders.filter(r => r.id !== i); save(); push(); },
  addZone: ({ zone, name }) => { new Intl.DateTimeFormat('en', { timeZone: zone }); name = String(name).slice(0, 40); if (!store.zones.some(z => z.name === name)) store.zones.push({ id: id(), zone, name }); save(); push(); },
  dropZone: i => { store.zones = store.zones.filter(z => z.id !== i); save(); push(); },
  // today
  addTodo: t => { t = String(t).trim().slice(0, 300); if (t) store.todos.unshift({ id: id(), text: t, done: false }); save(); push(); },
  tickTodo: i => { const t = store.todos.find(t => t.id === i); if (t) t.done = !t.done; save(); push(); },
  dropTodo: i => { store.todos = store.todos.filter(t => t.id !== i); save(); push(); },
  clearTodos: () => { store.todos = store.todos.filter(t => !t.done); save(); push(); },
  setCalendar: async u => { calError = ''; try { store.cal = seal(today.calUrl(u)); } catch (e) { calError = e.message; return push(); } save(); await refreshCalendar(); },
  dropCalendar: () => { store.cal = ''; events = []; calError = ''; save(); push(); },
  refreshCalendar,
  setCity: async n => { weatherError = ''; if (!String(n).trim()) { store.city = null; weather = null; save(); return push(); } try { store.city = await today.findCity(String(n).trim()); save(); await refreshWeather(); } catch (e) { weatherError = why(e); push(); } },
  // PC
  stats, addApps: p => addApps(p.map(String)),
  addSite: u => { const url = webUrl(u); if (!url) return false; if (!store.apps.some(a => a.url === url)) store.apps.push({ id: id(), name: new URL(url).hostname.replace(/^www\./, ''), url }); save(); push(); return true; },
  openApp: i => { const a = store.apps.find(a => a.id === i); if (a) return a.url ? shell.openExternal(a.url).then(() => '') : shell.openPath(a.path); },
  dropApp: i => { store.apps = store.apps.filter(a => a.id !== i); save(); push(); },
  winPage: p => { if (PAGES.includes(p)) return shell.openExternal(MAC ? 'x-apple.systempreferences:' + MAC_PAGES[p] : 'ms-settings:' + p); },
  openMessage: n => {
    const to = messages.get(n); if (!to) return false;
    inbox = inbox.map(m => m.open === n ? { ...m, unread: false } : m); push();
    if (to.url) { shell.openExternal(to.url); return true; }
    if (process.platform !== 'win32') return false;
    require('child_process').spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'), ['shell:AppsFolder\\' + to.app], { stdio: 'ignore' }).on('error', () => { });
    return true;
  },
  readMessages: () => { if (inbox.some(m => m.unread)) { inbox = inbox.map(m => ({ ...m, unread: false })); push(); } },
  dropMessage: i => { inbox = i === 'all' ? [] : inbox.filter(m => m.id !== i); push(); },
  muteApp: ({ app, on }) => { app = String(app); store.mutedApps = store.mutedApps.filter(a => a !== app); if (on && store.seenApps.includes(app)) { store.mutedApps.push(app); inbox = inbox.filter(m => m.app !== app); } save(); push(); },
  // quick replies
  setReply: ({ id: i, text }) => { text = String(text).trim().slice(0, 5000); if (!text) return; const r = store.replies.find(r => r.id === i); if (r) r.text = text; else store.replies.unshift({ id: id(), text }); save(); push(); },
  dropReply: i => { store.replies = store.replies.filter(r => r.id !== i); save(); push(); },
  copyReply: async i => { const r = store.replies.find(r => r.id === i); if (r) await copyClip({ kind: 'text', text: r.text }); },
  // screenshots
  capture: () => shots.start(),
  copyShot: async i => { const s = store.shots.find(s => s.id === i); if (!s) return; const png = fs.readFileSync(s.path); last = 'i' + sha(png); await copyClip({ kind: 'image', png }); },
  readShot: async i => { const s = store.shots.find(s => s.id === i); return s ? textOf(s.path) : { error: 'This file is not here now.' }; },
  readClip: async i => {
    const c = clipById(i); if (c?.kind !== 'image') return { error: 'This copy is not here now.' };
    const f = path.join(app.getPath('temp'), 'orla-' + id() + '.png');
    try { fs.writeFileSync(f, c.png); return await textOf(f); } finally { fs.rmSync(f, { force: true }); }
  },
  dropShot: i => { store.shots = store.shots.filter(s => s.id !== i); save(); push(); },
  // search
  programs: async () => { await programs.load(); return programs.names(); },
  openProgram: n => { const p = programs.path(String(n)); return p ? shell.openPath(p) : ''; },
  tube: what => { if (['back', 'outside', 'stop'].includes(what)) tube[what](); }, tubeRect: r => tube.rect(r), tubeLook: l => tube.look(l),
  tall: on => { const was = tall; tall = !!on; if (was !== tall && mode === 'open') place(); const d = islandDisplay(); return tallHeight(d, win.webContents.getZoomFactor()); },
  // YouTube opens inside Orla. The Spotify app opens if it is installed. If not, the website opens.
  songSearch: ({ q, on }) => {
    const t = encodeURIComponent(String(q).trim().slice(0, 200)); if (!t) return;
    store.songOn = on === 'Spotify' ? 'Spotify' : 'YouTube'; save(); push();
    if (store.songOn === 'YouTube') return tube.search(String(q).trim().slice(0, 200));
    const web = () => shell.openExternal('https://open.spotify.com/search/' + t);
    return app.getApplicationNameForProtocol('spotify:') ? shell.openExternal('spotify:search:' + t).catch(web) : web();
  },
  webSearch: q => shell.openExternal('https://www.google.com/search?q=' + encodeURIComponent(String(q).slice(0, 300))),
  // voice and microphone
  dictate: () => { win.focus(); helper?.send({ c: 'dictate' }); },
  mic: () => { if (typeof pc.mic !== 'boolean') return; pc.mic = !pc.mic; helper?.send({ c: 'mic', v: pc.mic }); push(); },
  join: start => { const e = events.find(e => e.link && e.start === start.at && e.title === start.title); if (e) shell.openExternal(e.link); },
  hideTab: ({ tab, on }) => { tab = String(tab).slice(0, 12); if (tab === 'pc') return; store.hiddenTabs = store.hiddenTabs.filter(t => t !== tab); if (on) store.hiddenTabs.push(tab); save(); push(); },
  edges: on => { store.edges = !!on; edges.turn(store.edges); save(); push(); buildTray(); }, edgeSettings: () => edges.settings(),
  checkUpdate: () => updates.check(true), installUpdate: () => updates.install(),
  awake: () => { if (awake !== null) { powerSaveBlocker.stop(awake); awake = null; } else awake = powerSaveBlocker.start('prevent-display-sleep'); push(); },
  setting: ({ key, value }) => {
    if (key === 'login') app.setLoginItemSettings({ openAtLogin: !!value });
    else if (key === 'align' && ['left', 'center', 'right'].includes(value)) { store.align = value; place(); }
    else if (key === 'screen' && (value === 'mouse' || screen.getAllDisplays().some(d => String(d.id) === value))) { store.screen = value; if (fullHidden) { fullHidden = false; if (!hidden) win.showInactive(); } place(); }
    else if (key === 'look' && /^[a-z]{3,10}$/.test(value)) store.look = value;
    else if (key === 'size' && ZOOM[value]) { store.size = value; place(); }
    else if (['focusMode', 'hideFull', 'copyNotice', 'downloadNotice', 'appNotices'].includes(key)) { store[key] = !!value; if (key === 'hideFull') spaces(); if (key === 'downloadNotice') watchDownloads(); if (key === 'appNotices') helper?.send({ c: 'toasts', v: !!value }); }
    save(); push(); buildTray();
  },
  openLink: i => { const c = clipById(i), u = c?.kind === 'text' && /^https?:\/\/\S+$/i.test(c.text.trim()) && webUrl(c.text); if (u) return shell.openExternal(u); },
  shelfDownload: () => { if (download) { const p = download.path; download = null; return addFiles([p]); } },
  dropClip: i => { clips = clips.filter(c => c.id !== i); save(); push(); },
  clearClips: () => { clips = clips.filter(c => c.pinned); push(); },
  pauseClip: () => { store.pauseClip = !store.pauseClip; save(); push(); buildTray(); },
  newNote: () => { const n = { id: id(), text: '', at: Date.now() }; store.notes.unshift(n); save(); push(); return n.id; },
  setNote: ({ id: i, text }) => { const n = store.notes.find(n => n.id === i); if (n) { n.text = String(text); n.at = Date.now(); save(); } },
  dropNote: i => { store.notes = store.notes.filter(n => n.id !== i); save(); push(); },
  addFiles: p => addFiles(p.map(String)),
  openFile: async i => { const f = fileById(i); if (!f) return ''; return shell.openPath(f.path); },
  showFile: i => { const f = fileById(i); if (f) shell.showItemInFolder(f.path); },
  dropFile: i => { store.shelf = store.shelf.filter(f => f.id !== i); save(); push(); },
  phoneOn, phoneOff,
  phoneNext: () => { addrIndex++; return phoneRefresh(); },
  outText: t => { outText = String(t).slice(0, 200000); }
};
ipcMain.handle('do', (e, name, arg) => {
  if (e.sender !== win?.webContents || !Object.hasOwn(actions, name)) throw new Error('unknown action');
  return actions[name](arg);
});
ipcMain.on('drag', (e, i) => {
  const f = fileById(i);
  if (!f || !fs.existsSync(f.path)) return;
  let icon = f.icon ? nativeImage.createFromDataURL(f.icon) : nativeImage.createEmpty();
  if (icon.isEmpty()) icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png'));
  e.sender.startDrag({ file: f.path, icon: icon.resize({ height: 48 }) });
});

// ---------- tray ----------
function buildTray() {
  if (!tray) {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: MAC ? 18 : 32 }));
    tray.setToolTip('Orla'); if (!MAC) tray.on('click', () => toggle());
  }
  const spot = (label, v) => ({ label, type: 'radio', checked: store.align === v, click: () => { store.align = v; save(); place(); push(); } });
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open the island', accelerator: HOTKEY, registerAccelerator: false, click: toggle },
    { label: hidden ? 'Show the island' : 'Hide the island', click: () => { hidden = !hidden; hidden ? win.hide() : win.showInactive(); buildTray(); } },
    { type: 'separator' },
    { label: 'Position', submenu: [spot('Left', 'left'), spot('Center', 'center'), spot('Right', 'right')] },
    ...(edges?.state.can ? [{ label: MAC ? 'Trackpad edges' : 'Touchpad edges', submenu: [{ label: 'On', type: 'checkbox', checked: store.edges, click: () => actions.edges(!store.edges) }, { label: 'Settings', enabled: store.edges, click: () => edges.settings() }] }] : []),
    { label: 'Pause clipboard history', type: 'checkbox', checked: store.pauseClip, click: actions.pauseClip },
    { label: MAC ? 'Open at login' : 'Start with Windows', type: 'checkbox', enabled: app.isPackaged, checked: app.getLoginItemSettings().openAtLogin, click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    { label: 'Quit Orla', click: () => app.quit() }
  ]));
}
function toggle() {
  if (hidden || fullHidden) { hidden = fullHidden = false; win.showInactive(); buildTray(); }
  if (mode !== 'open') win.focus();
  send('toggle');
}

app.on('second-instance', () => { if (win) toggle(); });
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { setTimeout(() => app.exit(0), 4000); if (win) { try { saveNow(); } catch { } } if (phone) phone.close(); helper?.close(); });
app.whenReady().then(async () => {
  if (MAC) { app.dock?.hide(); Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }])); }   // the Edit menu makes Cmd+C and Cmd+V work
  load();
  session.defaultSession.setPermissionRequestHandler((_, __, cb) => cb(false));
  tube = startTube({ getWin: () => win, onChange: () => push(), openOutside: u => shell.openExternal(u), onEscape: () => { win.webContents.focus(); send('leave'); } });
  edges = startEdges({ onChange: e => {
    push(); if (e.pads > 0 && !store.edgesTold) { store.edgesTold = true; save(); setTimeout(() => send('pop', { who: 'pc', text: !e.allowed ? 'Trackpad edges: open Mac, Edges' : e.key ? `Hold \` and slide on a ${MAC ? 'trackpad' : 'touchpad'} edge` : `Slide on an edge of your ${MAC ? 'trackpad' : 'touchpad'}`, long: true }), 1500); }
  } });
  createWindow(); buildTray();
  globalShortcut.register(HOTKEY, toggle);
  for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(ev, () => { place(); push(); clearTimeout(monitorTimer); monitorTimer = setTimeout(() => helper?.send({ c: 'monitors' }), 3000); });
  startWindows(); watchDownloads();
  startBridge({ canShow: () => mode !== 'open' && !hidden && !fullHidden, onLevel: l => send('level', l), onOpen: toggle, onHello: m => edges.hello(m) });
  let toldVersion = '';
  updates = startUpdates({ openPage: u => shell.openExternal(u), onChange: s => { updateState = s; push(); if (s.next && s.next !== toldVersion) { toldVersion = s.next; send('pop', { who: 'pc', text: `Orla ${s.next} is ready to install` }); } } });
  await old.takeStart(); push(); buildTray();
  edges.turn(store.edges);
  if (app.isPackaged) { setTimeout(() => updates.check(), 20000); setInterval(() => updates.check(), 12 * 36e5); }
  setInterval(tick, 500);
  refreshCalendar(); refreshWeather();
  setInterval(refreshCalendar, 10 * 6e4); setInterval(refreshWeather, 30 * 6e4);
  await pollClipboard(true);
  setInterval(pollClipboard, 700);
});
