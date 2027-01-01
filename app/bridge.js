// Lets Tapu Edge show its slides in the island. A local pipe on this computer only.
// Tapu Edge sends one JSON line; Tapu answers "1" (shown here) or "0" (not shown, Tapu Edge shows its own light).
const net = require('net');
const ACTS = ['hello', 'volume', 'brightness', 'media', 'tabs', 'zoom', 'desktops', 'open'];
const clean = (s, n) => String(s ?? '').replace(/[\x00-\x1f]/g, ' ').slice(0, n);
module.exports = function startBridge({ canShow, onLevel, onOpen }) {
  const where = process.env.TAPU_TEST_PIPE || (process.platform === 'win32' ? '\\\\.\\pipe\\tapu-island' : process.platform === 'darwin' ? require('path').join(require('electron').app.getPath('userData'), 'edge.sock') : '');
  if (!where) return;
  if (!where.startsWith('\\\\')) require('fs').rmSync(where, { force: true });   // left by a copy that did not close
  const server = net.createServer(sock => {
    let buf = ''; sock.setEncoding('utf8'); sock.on('error', () => { });
    sock.on('data', d => {
      buf += d; if (buf.length > 8192) return sock.destroy();
      let i; while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null, ok = canShow();
        try { m = JSON.parse(line); } catch { }
        if (!m || !ACTS.includes(m.act)) ok = false;
        else if (m.act === 'open') { onOpen(); ok = true; }
        else if (m.act !== 'hello' && ok) onLevel({ act: m.act, level: Number.isFinite(m.level) ? Math.max(0, Math.min(1, m.level)) : null, text: clean(m.text, 40), sub: clean(m.sub, 40) });
        sock.write(ok ? '1' : '0');
      }
    });
  });
  server.on('error', () => { });
  server.listen(where);
  return server;
};
