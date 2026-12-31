// Starts the packed app on a real Mac and uses it. Writes test-results/<arch>.md and pictures.
import { chromium } from 'playwright-core'; import { spawn, execSync } from 'node:child_process'; import fs from 'node:fs';
const [, , appPath, name] = process.argv, dir = 'test-results'; fs.mkdirSync(dir, { recursive: true });
const log = [], say = (ok, t) => { log.push(`- ${ok ? 'PASS' : 'FAIL'}: ${t}`); console.log(ok, t); }, S = ms => new Promise(r => setTimeout(r, ms));
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 20000 }).trim(); } catch (e) { return 'ERROR ' + ((e.stderr || '') + (e.stdout || '') || e.message).trim(); } };
log.push(`# ${name}`, '', '```', sh('sw_vers'), sh('uname -m'), '```', '');
const v = sh(`codesign --verify --deep --strict --verbose=2 "${appPath}" 2>&1`); say(!/ERROR/.test(v), 'signature is valid. ' + v.split('\n').slice(-2).join(' '));
const app = spawn(`${appPath}/Contents/MacOS/Tapu`, ['--remote-debugging-port=9333']); let out = ''; for (const s of [app.stdout, app.stderr]) s.on('data', d => out += d); let dead = null; app.on('exit', c => dead = c);
let b; for (let i = 0; i < 30 && !b; i++) { await S(1000); b = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); }
say(!!b && dead === null, 'app starts');
try {
  const p = b.contexts()[0].pages()[0]; const errs = []; p.on('pageerror', e => errs.push(e.message)); const st = () => p.evaluate(() => tapu.do('state')), shot = n => p.screenshot({ path: `${dir}/${name}-${n}.png` });
  await S(2500); let g = await p.evaluate(() => [screenX, screenY, innerWidth, innerHeight, screen.width]); say(g[1] === 0, `island is at the top edge: ${g}`);
  sh(`screencapture -x ${dir}/${name}-screen.png`);
  execSync('pbcopy', { input: 'copied on a Mac' }); await S(2500); let s = await st(); say(s.clips.some(c => c.text === 'copied on a Mac'), 'copy history sees a new copy'); say(s.mac === true, 'Mac mode is on');
  await p.evaluate(() => { document.querySelector('#island').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }); await S(1200); g = await p.evaluate(() => [screenX, screenY, innerWidth, innerHeight]); say(g[2] === 664 && g[1] === 0, `island opens: ${g}`); sh(`screencapture -x ${dir}/${name}-open.png`); await shot('clip');
  await p.evaluate(() => { go('pc'); }); await S(4500); await shot('mac'); s = await st(); say(s.pc.mediaOk && !s.pc.error, `music helper runs. volume=${s.pc.vol} note=${s.pc.note || ''} error=${s.pc.error}`);
  await p.evaluate(() => tapu.do('vol', 35)); await S(2500); s = await st(); say(s.pc.vol === null || Math.abs(s.pc.vol - 35) <= 4, `volume control: ${s.pc.vol}`);
  const m = await p.evaluate(() => tapu.do('stats')); say(m.mem.free > 0 && m.mem.free < m.mem.total && m.disk?.total > 0, `status: memory ${(m.mem.free / 1e9).toFixed(1)} of ${(m.mem.total / 1e9).toFixed(1)} GB free, disk ${(m.disk?.free / 1e9).toFixed(0)} GB free`);
  await p.evaluate(async () => { const id = await tapu.do('newNote'); await tapu.do('setNote', { id, text: 'note' }); go('notes'); }); await S(600); await shot('notes');
  await p.evaluate(() => tapu.do('phoneOn')); await S(1500); s = await st(); const u = s.phone.url || ''; const r = u && await fetch(u.replace(/\/\/[^:]+/, '//127.0.0.1')).then(r => r.text()).catch(e => String(e)); say(/Send to the Mac/.test(r), 'phone page answers ' + (s.phone.error || '')); await p.evaluate(() => tapu.do('phoneOff'));
  // the layout for a MacBook with a notch, drawn on this Mac
  await p.evaluate(() => { S.notch = 37; shape(); render(); }); await S(500); await shot('notch-open');
  await p.evaluate(() => { close(); }); await S(1200); say((await p.evaluate(() => innerWidth)) < 400, 'island closes'); say(!errs.length, 'no page errors ' + errs.join('; '));
} catch (e) { say(false, 'test stopped: ' + e.message.split('\n')[0]); }
say(dead === null, 'app still runs at the end'); app.kill(); await S(2500); say(dead !== null || app.signalCode, 'app quits');
log.push('', '```', out.split('\n').filter(l => !/DevTools listening/.test(l)).slice(0, 25).join('\n'), '```'); fs.writeFileSync(`${dir}/${name}.md`, log.join('\n') + '\n'); process.exit(0);
