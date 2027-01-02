// Music and volume on a Mac, through AppleScript. macOS asks the user one time per player.
const { spawn, execFile } = require('child_process'), readline = require('readline');
const POLL = `
ObjC.import('AppKit');
const me = Application.currentApplication(); me.includeStandardAdditions = true;
const out = $.NSFileHandle.fileHandleWithStandardOutput;
const say = o => out.writeData($(JSON.stringify(o) + '\\n').dataUsingEncoding(4));
const isOpen = id => $.NSRunningApplication.runningApplicationsWithBundleIdentifier(id).count > 0;
const PLAYERS = [['com.spotify.client', 'Spotify', 1000], ['com.apple.Music', 'Music', 1]];
function read([id, name, unit]) {
  if (!isOpen(id)) return null;
  const a = Application(id), state = String(a.playerState());
  if (state !== 'playing' && state !== 'paused') return null;
  const t = a.currentTrack, title = t.name(), artist = t.artist();
  let art = ''; if (name === 'Spotify') { try { art = t.artworkUrl(); } catch (e) { } }
  return { title, artist, app: id, playing: state === 'playing', pos: a.playerPosition(), dur: t.duration() / unit, key: title + '|' + artist, art };
}
while (true) {
  let media = null, note = '';
  for (const p of PLAYERS) {
    try { const m = read(p); if (m && m.title && (!media || (m.playing && !media.playing))) media = m; }
    catch (e) { if (e.errorNumber === -1743) note = 'Allow Orla to control ' + p[1] + ': System Settings, Privacy & Security, Automation.'; }
  }
  const o = { media, mediaOk: true, note };
  try { const v = me.getVolumeSettings(); if (typeof v.outputVolume === 'number') { o.vol = v.outputVolume; o.mute = !!v.outputMuted; } if (typeof v.inputVolume === 'number') { o.mic = v.inputVolume === 0; o.micLevel = v.inputVolume; } } catch (e) { }
  say(o);
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(1));
}`;
const IDS = ['com.spotify.client', 'com.apple.Music'];
// The text in a picture, read by macOS on this computer
const OCR = `function run(a) { ObjC.import('Vision'); ObjC.import('AppKit');
  const r = $.VNRecognizeTextRequest.alloc.init; r.recognitionLevel = 0; r.usesLanguageCorrection = true; try { r.automaticallyDetectsLanguage = true; } catch (e) { }
  const h = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(a[0]), $()), ok = h.performRequestsError($.NSArray.arrayWithObject(r), null);
  if (!ok) return JSON.stringify({ error: 'macOS could not read this picture.' });
  const out = [], list = r.results; for (let i = 0; i < list.count; i++) { const c = list.objectAtIndex(i).topCandidates(1); if (c.count) out.push(ObjC.unwrap(c.objectAtIndex(0).string)); }
  return JSON.stringify({ text: out.join('\\n') }); }`;
// The apps in the Dock: name and place
const OPEN = `ObjC.import('AppKit'); const l = $.NSWorkspace.sharedWorkspace.runningApplications, o = []; for (let i = 0; i < l.count; i++) { const a = l.objectAtIndex(i); if (Number(a.activationPolicy) !== 0) continue; try { o.push([ObjC.unwrap(a.localizedName), ObjC.unwrap(a.bundleURL.path), ObjC.unwrap(a.bundleIdentifier) || '']); } catch (e) { } } JSON.stringify(o)`;
const CLOSE = `function run(a) { ObjC.import('AppKit'); const l = $.NSRunningApplication.runningApplicationsWithBundleIdentifier(a[0]); for (let i = 0; i < l.count; i++) l.objectAtIndex(i).terminate; }`;
const read = (cmd, args, ms = 15000) => new Promise(done => execFile(cmd, args, { timeout: ms, maxBuffer: 2e7 }, (e, out) => done(e && !out ? '' : String(out))));
async function status() {
  const [net, ps, apps] = await Promise.all([read('/usr/sbin/netstat', ['-ibn']), read('/bin/ps', ['-axo', 'rss=,comm=']), read('/usr/bin/osascript', ['-l', 'JavaScript', '-e', OPEN])]);
  let rx = 0, tx = 0;
  // one line for each network, the one with "<Link#" has the totals. The busiest network is the one in use.
  for (const l of net.split('\n')) { const c = l.trim().split(/\s+/); if (!/^en\d/.test(c[0]) || !/^<Link#/.test(c[2] || '') || c.length < 10) continue; const n = c.slice(-7).map(Number), i = n[2], o = n[5]; if (i + o > rx + tx) { rx = i; tx = o; } }
  const use = ps.split('\n').map(l => /^\s*(\d+)\s+(.*)$/.exec(l)).filter(Boolean); let list = []; try { list = JSON.parse(apps); } catch { }
  return { rx, tx, apps: list.filter(([, , id]) => id && id !== 'com.apple.finder' && id !== 'np.orla.island').map(([name, path, id]) => ({ id, name, mem: use.reduce((a, m) => a + (m[2].startsWith(path + '/') ? m[1] * 1024 : 0), 0) })).sort((a, b) => b.mem - a.mem).slice(0, 3) };
}
module.exports = function startMacHelper({ onMessage, onStop }) {
  let child, fails = 0, closed = false, player = '', micNow = 75, micWas = 75;
  const run = (...args) => execFile('/usr/bin/osascript', args, { timeout: 8000 }, () => { });
  (function go() {
    const started = Date.now(); let err = '', done = false;
    child = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', POLL]);
    child.stderr.on('data', d => { err = (err + d).slice(-400); });
    readline.createInterface({ input: child.stdout }).on('line', l => { try { const m = JSON.parse(l); if (m.micLevel > 0) micNow = m.micLevel; player = IDS.includes(m.media?.app) ? m.media.app : ''; onMessage(m); } catch { } });
    const end = e => {
      if (done || closed) return; done = true;
      fails = Date.now() - started > 60000 ? 1 : fails + 1;
      if (fails > 3) onStop('Orla cannot reach the music controls. ' + (e || err).trim().split('\n')[0].slice(0, 160)); else setTimeout(go, 2000 * fails);
    };
    child.on('error', e => end(e.message)); child.on('exit', () => end());
  })();
  const js = code => { if (player) run('-l', 'JavaScript', '-e', `const a = Application('${player}'); ${code}`); };
  return {
    send: ({ c, v, id, path }) => {
      if (c === 'toggle') js('a.playpause()'); if (c === 'next') js('a.nextTrack()'); if (c === 'prev') js('a.previousTrack()');
      if (c === 'seek') js(`a.playerPosition = ${Number(v) || 0}`);
      if (c === 'vol') run('-e', `set volume output volume ${Math.max(0, Math.min(100, Math.round(Number(v) || 0)))}`);
      if (c === 'mic') { if (v) { micWas = micNow || micWas; run('-e', 'set volume input volume 0'); } else run('-e', `set volume input volume ${micWas}`); }
      if (c === 'status') status().then(s => onMessage({ status: s })).catch(() => { });
      if (c === 'closeApp') run('-l', 'JavaScript', '-e', CLOSE, String(v));
      if (c === 'ocr') read('/usr/bin/osascript', ['-l', 'JavaScript', '-e', OCR, path]).then(t => { let r; try { r = JSON.parse(t); } catch { r = { error: 'macOS did not answer. Try again.' }; } onMessage({ ocr: { id, ...r } }); });
      if (c === 'mute') run('-e', `set volume output muted ${v ? 'true' : 'false'}`);
    },
    close: () => { closed = true; child?.kill(); }
  };
};
