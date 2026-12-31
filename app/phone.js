// A tiny web page on your own Wi-Fi. It runs only while "Phone" is turned on.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { pipeline } = require('stream/promises');
const MAC = process.platform === 'darwin';
const PAGE = fs.readFileSync(path.join(__dirname, 'phone.html'), 'utf8').replace(/\bPC\b/g, MAC ? 'Mac' : 'PC');
const IDLE = 30 * 60 * 1000, MAX_TEXT = 1e6;

function addresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces()))
    for (const a of list) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) out.push({ name, address: a.address });
  const virtual = /vethernet|vmware|virtualbox|docker|wsl|nord|tap|tun|vpn|tailscale|loopback/i;
  const rank = a => (virtual.test(a.name) ? 10 : 0) + (/wi-?fi|wlan|wireless/i.test(a.name) ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b));
}
function cleanName(n) {
  n = String(n || '').split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '').slice(-150);
  if (!n || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = 'file_' + n;
  return n;
}
function freePath(dir, name) {
  const e = path.extname(name), b = path.basename(name, e);
  let p = path.join(dir, name);
  for (let i = 2; fs.existsSync(p) || fs.existsSync(p + '.part'); i++) p = path.join(dir, `${b} ${i}${e}`);
  return p;
}
function createPhoneServer({ saveDir, getState, getFile, onText, onFile, onIdle }) {
  const token = crypto.randomBytes(12).toString('base64url');
  let timer; const touch = () => { clearTimeout(timer); timer = setTimeout(onIdle, IDLE); };
  const server = http.createServer(async (req, res) => {
    res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store');
    const end = (code, body = '', type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type }); res.end(body); };
    try {
      const u = new URL(req.url, 'http://x');
      const [, t, what = '', arg] = u.pathname.split('/');
      if (t !== token) return end(404, 'Not found');
      const route = req.method + ' ' + what;
      if (route !== 'GET state') touch();
      if (route === 'GET ') return end(200, PAGE, 'text/html; charset=utf-8');
      if (route === 'GET state') return end(200, JSON.stringify(getState()), 'application/json');
      if (route === 'POST text') {
        const parts = []; let n = 0;
        for await (const c of req) { n += c.length; if (n > MAX_TEXT) return end(413, 'Too long'); parts.push(c); }
        const text = Buffer.concat(parts).toString('utf8');
        if (!text.trim()) return end(400, 'Empty');
        await onText(text); return end(200, 'ok');
      }
      if (route === 'POST file') {
        fs.mkdirSync(saveDir, { recursive: true });
        const to = freePath(saveDir, cleanName(u.searchParams.get('name'))), part = to + '.part';
        try { await pipeline(req, fs.createWriteStream(part, { flags: 'wx' })); } catch (e) { fs.rmSync(part, { force: true }); throw e; }
        fs.renameSync(part, to);
        await onFile(to); touch(); return end(200, 'ok');
      }
      if (route === 'GET file') {
        const f = getFile(arg);
        if (!f || !fs.existsSync(f.path)) return end(404, 'This file was moved or deleted on the computer');
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': fs.statSync(f.path).size, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}` });
        await pipeline(fs.createReadStream(f.path), res); return;
      }
      end(404, 'Not found');
    } catch { if (!res.headersSent) end(500, 'Failed'); else res.destroy(); }
  });
  server.requestTimeout = 0;   // large files on slow Wi-Fi
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(0, '0.0.0.0', () => { touch(); ok({ token, port: server.address().port, close: () => { clearTimeout(timer); server.close(); server.closeAllConnections(); } }); });
  });
}
module.exports = { createPhoneServer, addresses, cleanName };
