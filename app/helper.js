// Starts windows-helper.ps1 and keeps it running.
const { spawn } = require('child_process'), path = require('path'), readline = require('readline');
module.exports = process.platform === 'darwin' && !process.env.TAPU_TEST_HELPER ? require('./mac-helper') : function startHelper({ onMessage, onStop, testScript }) {
  let child, fails = 0, closed = false;
  const script = path.join(__dirname, 'windows-helper.ps1').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
  function go() {
    const started = Date.now();
    if (testScript) child = spawn('node', [testScript]);
    else if (process.platform === 'win32') child = spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], { windowsHide: true });
    else return onStop('This part works only on Windows.');
    let err = '', done = false;
    child.stderr.on('data', d => { err = (err + d).slice(-600); });
    child.stdin.on('error', () => { });
    readline.createInterface({ input: child.stdout }).on('line', l => { try { onMessage(JSON.parse(l)); } catch { } });
    const end = e => {
      if (done || closed) return; done = true; child = null;
      fails = Date.now() - started > 60000 ? 1 : fails + 1;
      if (fails > 3) onStop('Tapu cannot reach the Windows controls. ' + (e || err).trim().split('\n')[0].slice(0, 160));
      else setTimeout(go, 2000 * fails);
    };
    child.on('error', e => end(e.message)); child.on('exit', () => end());
  }
  go();
  return { send: o => { if (child?.stdin.writable) child.stdin.write(JSON.stringify(o) + '\n'); }, close: () => { closed = true; child?.stdin.end(); child?.kill(); } };
};
