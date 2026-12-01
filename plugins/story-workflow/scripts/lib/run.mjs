import { spawn } from 'node:child_process';

const KILL_WAIT_MS = 1500;

// Resolves once the tree is killed, so a caller that exits right after cannot leave the grandchildren running.
function killTree(child) {
  if (!child.pid) return Promise.resolve();
  if (process.platform === 'win32') {
    return new Promise((done) => {
      const killer = spawn('taskkill', ['/T', '/F', '/PID', String(child.pid)], { windowsHide: true, stdio: 'ignore' });
      const giveUp = setTimeout(done, KILL_WAIT_MS);
      killer.on('error', () => { child.kill(); clearTimeout(giveUp); done(); });
      killer.on('exit', () => { clearTimeout(giveUp); done(); });
    });
  }
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    child.kill('SIGKILL');
  }
  return Promise.resolve();
}

// Runs a shell command and resolves { code, stdout, stderr, timedOut }. A command past timeoutMs is killed with its
// whole process tree and resolves at once with code 124 and timedOut true.
export function runCommand({ command, cwd, timeoutMs = 600000 }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, { cwd, shell: true, windowsHide: true, detached: process.platform !== 'win32' });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child).then(() => resolve({ code: 124, stdout, stderr, timedOut: true }));
    }, timeoutMs);
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (!timedOut) resolve({ code: code ?? 1, stdout, stderr, timedOut: false });
    });
  });
}
