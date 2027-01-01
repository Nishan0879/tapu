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
  // new in 0.6
  say(await p.evaluate(() => order.length === 10 && !order.includes('msgs') && !HELPERS.ask), 'helpers: ' + await p.evaluate(() => order.join(' ')));
  sh('open -g -a TextEdit'); await S(3000);
  fs.writeFileSync('/tmp/o.js', `ObjC.import('AppKit'); const l = $.NSWorkspace.sharedWorkspace.runningApplications, o = []; for (let i = 0; i < l.count; i++) { const a = l.objectAtIndex(i), p = a.activationPolicy; o.push([ObjC.unwrap(a.localizedName), typeof p, String(p)]); } JSON.stringify(o.slice(0, 40))`); log.push('- raw: ' + sh('osascript -l JavaScript /tmp/o.js').slice(0, 900));
  const more = await p.evaluate(async () => { await run('stats'); await new Promise(r => setTimeout(r, 5000)); await run('stats'); await new Promise(r => setTimeout(r, 4500)); return run('stats'); }); say(more.speed && more.apps.length > 0, 'internet speed and open apps: ' + JSON.stringify([more.speed, more.apps])); await p.evaluate(() => { open(); go('pc'); sub.pc = 'Status'; render(); }); const te = (more.apps.find(a => /textedit/i.test(a.id)) || {}).id; if (te) { await p.evaluate(i => run('closeApp', i), te); await S(2500); say(/ERROR/.test(sh('pgrep -x TextEdit')), 'an open app closes'); } await S(3000); await shot('status');
  const progs = await p.evaluate(() => run('programs')); say(progs.length > 5, `search finds ${progs.length} apps, for example ${progs.slice(0, 3).join(', ')}`);
  execSync(`printf 'Order 2048 is ready' > /tmp/t.txt && textutil -convert html /tmp/t.txt -output /tmp/t.html -fontsize 60 && qlmanage -t -s 900 -o /tmp /tmp/t.html`, { stdio: 'ignore' });
  await p.evaluate(() => run('capture')); await S(1500); sh('killall screencapture'); sh(`osascript -e 'set the clipboard to (read (POSIX file "/tmp/t.html.png") as «class PNGf»)'`); await S(4000); s = await st(); say(s.shots.length === 1, 'a screenshot is kept: ' + JSON.stringify(s.shots.map(x => [x.name, x.size])));
  if (s.shots[0]) { const r = await p.evaluate(i => run('readShot', i), s.shots[0].id); const t = sh('pbpaste'); say(!r.error && /2048/.test(t), `text in the picture: ${JSON.stringify(r)} "${t}"`); await p.evaluate(() => go('shot')); await S(600); await shot('capture'); }
  s = await st(); if (typeof s.pc.mic === 'boolean') { await p.evaluate(() => run('mic')); await S(2500); const a = (await st()).pc.mic; await p.evaluate(() => run('mic')); await S(2500); say(a === !s.pc.mic && (await st()).pc.mic === s.pc.mic, 'microphone off and on'); } else log.push('- NOT POSSIBLE HERE: microphone button, this Mac has no microphone');
  await p.evaluate(() => close()); await S(1200);
  const edge = 'edge/build/Tapu Edge.app/Contents/MacOS/TapuEdge'; sh('defaults write np.tapu.edge Island -int 1');
  const level = async (arg, want) => { const e = spawn(edge, ['--hidden', '--demo', arg], { stdio: 'ignore' }); let ok = false; for (let i = 0; i < 30 && !ok; i++) { await S(200); ok = await p.evaluate(want); } if (arg !== 'tapu') await shot('edge-' + arg); e.kill(); await S(1800); return ok; };
  await S(200); say(await level('left', () => mode === 'pop' && document.querySelector('#island').dataset.act === 'brightness'), 'Tapu Edge: a slide shows in the island'); say(await level('tapu', () => mode === 'open'), 'Tapu Edge: a corner opens Tapu'); await p.evaluate(() => { setMode('open'); render(); }); await S(500);
  await p.evaluate(() => run('setting', { key: 'look', value: 'night' })); await S(500); await shot('night'); await p.evaluate(() => run('setting', { key: 'look', value: 'island' }));
  // the layout for a MacBook with a notch, drawn on this Mac
  await p.evaluate(() => { S.notch = 37; shape(); render(); }); await S(500); await shot('notch-open');
  await p.evaluate(() => { close(); }); await S(1200); say((await p.evaluate(() => innerWidth)) < 400, 'island closes'); say(!errs.length, 'no page errors ' + errs.join('; '));
} catch (e) { say(false, 'test stopped: ' + e.message.split('\n')[0]); }
say(dead === null, 'app still runs at the end'); app.kill(); await S(2500); say(dead !== null || app.signalCode, 'app quits');
log.push('', '```', out.split('\n').filter(l => !/DevTools listening/.test(l)).slice(0, 25).join('\n'), '```'); fs.writeFileSync(`${dir}/${name}.md`, log.join('\n') + '\n'); process.exit(0);
