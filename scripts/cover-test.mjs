// Plays a page with a cover picture in Edge and looks if the Windows helper finds the cover. Usage: node scripts/cover-test.mjs helper.ps1 ...
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const S = ms => new Promise(r => setTimeout(r, ms)), out = []; const say = t => { console.log(t); out.push(t); };
const rate = 8000, n = rate * 90, wav = Buffer.alloc(44 + n); wav.write('RIFF', 0); wav.writeUInt32LE(36 + n, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(n, 40);
for (let i = 0; i < n; i++) wav[44 + i] = 128 + Math.round(40 * Math.sin(i * 2 * Math.PI * 300 / rate));
const page = `<title>x</title><audio id=a src=a.wav controls></audio><script>navigator.mediaSession.metadata = new MediaMetadata({ title: 'Test song', artist: 'Test band', artwork: [{ src: 'c.png', sizes: '256x256', type: 'image/png' }] });</script>`;
const files = { '/': ['text/html', page], '/a.wav': ['audio/wav', wav], '/c.png': ['image/png', fs.readFileSync('app/icon.png')] };
http.createServer((q, r) => { const f = files[q.url]; if (!f) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': f[0], 'Content-Length': Buffer.byteLength(f[1]), 'Accept-Ranges': 'none' }); r.end(f[1]); }).listen(8125, '127.0.0.1');
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); await p.goto('http://127.0.0.1:8125/'); await p.evaluate(() => document.querySelector('#a').play()); await S(5000);
say('playing in Edge: ' + await p.evaluate(() => !document.querySelector('#a').paused && document.querySelector('#a').currentTime > 1));
for (const f of process.argv.slice(2)) {
  const c = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', f], { stdio: ['pipe', 'pipe', 'pipe'] }); let buf = ''; const logs = new Set(); let media = '', best = -1;
  c.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); try { const m = JSON.parse(l); if (m.log) logs.add(m.log); if (m.media) media = m.media.title; if ('art' in m) best = Math.max(best, (m.art || '').length); } catch { } } }); c.stderr.on('data', d => logs.add('stderr ' + String(d).slice(0, 300)));
  await S(25000); c.stdin.end(); c.kill(); say(`${best > 1000 ? 'PASS' : 'FAIL'}  ${f}: media "${media}", cover ${best} characters${logs.size ? ', ' + [...logs].join(' / ') : ''}`);
}
fs.mkdirSync('test-results', { recursive: true }); fs.writeFileSync('test-results/cover.txt', out.join('\n') + '\n'); await b.close(); process.exit(0);
