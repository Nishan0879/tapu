// Starts and stops OrlaEdge, the small program that reads the touchpad. It closes by itself when Orla closes.
const { app } = require('electron'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const MAC = process.platform === 'darwin', dir = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..', 'edge', MAC ? 'mac' : '');
const exe = process.env.ORLA_TEST_EDGE || (MAC ? path.join(dir, 'OrlaEdge.app/Contents/MacOS/OrlaEdge') : process.platform === 'win32' ? path.join(dir, 'OrlaEdge.exe') : '');
module.exports = function startEdges({ onChange }) {
  let child = null, on = false, falls = 0;
  const state = { can: !!exe && fs.existsSync(exe), on: false, pads: -1, edges: [], key: 1, allowed: true };
  const set = s => { const was = JSON.stringify(state); Object.assign(state, s); if (JSON.stringify(state) !== was) onChange(state); };
  function start() {
    if (!state.can || child) return;
    const at = Date.now(), c = child = spawn(exe, ['--hidden', '--parent', String(process.pid)], { stdio: 'ignore' });
    let over = false;
    const end = () => { if (over) return; over = true; if (child === c) child = null; set({ pads: -1 }); if (!on) return; if (Date.now() - at > 60000) falls = 0; if (++falls <= 3) setTimeout(() => on && start(), 2000); };   // it stopped: try again, three times
    c.on('error', end); c.on('exit', end);
  }
  return {
    state,
    turn(v) { on = !!v && state.can; set({ on }); if (on) { falls = 0; start(); } else { child?.kill(); child = null; } },
    settings() { if (!state.can) return; if (!on) return; spawn(exe, [], { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); },   // a second copy only shows the window of the first
    hello(m) { if (on) set({ pads: Number(m.pads) || 0, edges: (Array.isArray(m.edges) ? m.edges : []).slice(0, 4).map(Number), key: m.key ? 1 : 0, allowed: m.allowed !== false }); }
  };
};
