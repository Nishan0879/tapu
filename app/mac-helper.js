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
    catch (e) { if (e.errorNumber === -1743) note = 'Allow Tapu to control ' + p[1] + ': System Settings, Privacy & Security, Automation.'; }
  }
  const o = { media, mediaOk: true, note };
  try { const v = me.getVolumeSettings(); if (typeof v.outputVolume === 'number') { o.vol = v.outputVolume; o.mute = !!v.outputMuted; } } catch (e) { }
  say(o);
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(1));
}`;
const IDS = ['com.spotify.client', 'com.apple.Music'];
module.exports = function startMacHelper({ onMessage, onStop }) {
  let child, fails = 0, closed = false, player = '';
  const run = (...args) => execFile('/usr/bin/osascript', args, { timeout: 8000 }, () => { });
  (function go() {
    const started = Date.now(); let err = '', done = false;
    child = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', POLL]);
    child.stderr.on('data', d => { err = (err + d).slice(-400); });
    readline.createInterface({ input: child.stdout }).on('line', l => { try { const m = JSON.parse(l); player = IDS.includes(m.media?.app) ? m.media.app : ''; onMessage(m); } catch { } });
    const end = e => {
      if (done || closed) return; done = true;
      fails = Date.now() - started > 60000 ? 1 : fails + 1;
      if (fails > 3) onStop('Tapu cannot reach the music controls. ' + (e || err).trim().split('\n')[0].slice(0, 160)); else setTimeout(go, 2000 * fails);
    };
    child.on('error', e => end(e.message)); child.on('exit', () => end());
  })();
  const js = code => { if (player) run('-l', 'JavaScript', '-e', `const a = Application('${player}'); ${code}`); };
  return {
    send: ({ c, v }) => {
      if (c === 'toggle') js('a.playpause()'); if (c === 'next') js('a.nextTrack()'); if (c === 'prev') js('a.previousTrack()');
      if (c === 'seek') js(`a.playerPosition = ${Number(v) || 0}`);
      if (c === 'vol') run('-e', `set volume output volume ${Math.max(0, Math.min(100, Math.round(Number(v) || 0)))}`);
      if (c === 'mute') run('-e', `set volume output muted ${v ? 'true' : 'false'}`);
    },
    close: () => { closed = true; child?.kill(); }
  };
};
