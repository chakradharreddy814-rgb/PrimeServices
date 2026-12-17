/*
 * Starts the API and the Vite client with one command: `npm run dev`.
 *
 * Uses only Node's built-in modules, so no extra packages are needed.
 * Ctrl+C stops both. If one side exits, the other is stopped too.
 */
const { spawn, spawnSync } = require('child_process');
const net = require('net');
const path = require('path');

const root = path.join(__dirname, '..');
const isWindows = process.platform === 'win32';

// vite.config.js proxies /api to this port, so the API must always use it.
// The shell's PORT value is ignored on purpose (a PORT of 0 means "any port"
// and would break the proxy).
const PORT = 5000;
const API_URL = `http://127.0.0.1:${PORT}`;
const API_HEALTH = `${API_URL}/api/health`;

const children = new Set();
let stopping = false;

const COLORS = { server: '\x1b[36m', client: '\x1b[35m' };

function writer(name) {
  const color = COLORS[name] || '\x1b[37m';
  return (line) => {
    if (line.trim()) process.stdout.write(`${color}[${name}]\x1b[0m ${line}\n`);
  };
}

function forward(stream, write) {
  let buffer = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();
    lines.forEach(write);
  });
  // Print a last line that has no trailing newline.
  stream.on('end', () => buffer && write(buffer));
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.signalCode) return;
  if (isWindows) {
    // npm and Vite start their own processes, so remove the whole tree.
    spawnSync('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' });
  } else {
    child.kill('SIGTERM');
  }
}

function shutdown(code) {
  if (stopping) return;
  stopping = true;
  children.forEach(killTree);
  // Give taskkill a moment to run before this process exits.
  setTimeout(() => process.exit(code), 300);
}

function start(name, command, args, cwd, env) {
  const write = writer(name);
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  children.add(child);

  forward(child.stdout, write);
  forward(child.stderr, write);

  child.on('error', (err) => {
    write(`Could not start: ${err.message}`);
    shutdown(1);
  });

  child.on('exit', (code, signal) => {
    children.delete(child);
    if (stopping) return;
    write(`stopped (${signal || `code ${code}`}).`);
    if (name === 'server') {
      write('The API must stay up for the site to show data. Read the error above, fix it, then run npm run dev again.');
    }
    shutdown(code || 1);
  });

  return child;
}

function startClient() {
  if (stopping) return;
  if (isWindows) {
    // npm is a .cmd file on Windows, so run it through the command shell.
    start('client', process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm run dev'], path.join(root, 'client'));
  } else {
    start('client', 'npm', ['run', 'dev'], path.join(root, 'client'));
  }
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    const finish = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(800);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

// Wait until the API answers instead of guessing with a timer.
async function waitForApi(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && !stopping) {
    try {
      const res = await fetch(API_HEALTH, { signal: AbortSignal.timeout(1500) });
      if (res.ok) return true;
    } catch {
      // Not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return false;
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
// Last resort: if this script exits for another reason, still remove the
// child processes. killTree is synchronous, so it is safe here.
process.on('exit', () => children.forEach(killTree));

async function main() {
  if (await isPortOpen(PORT)) {
    console.error(`Port ${PORT} is already in use.`);
    console.error('Another copy of the app (or another program) is using it.');
    console.error('Stop that process first, then run npm run dev again.');
    process.exit(1);
  }

  console.log('\nStarting PrimeServices...');
  console.log(`  API     ${API_URL}`);
  console.log('  Client  http://localhost:5173');
  console.log('  Press Ctrl+C to stop both.\n');

  start('server', process.execPath, ['server.js'], path.join(root, 'server'), { PORT: String(PORT) });

  const ready = await waitForApi(30000);
  if (stopping) return;
  if (!ready) {
    console.error('\nThe API did not answer after 30 seconds. Check the server lines above.');
    console.error('The client will start anyway, so you can fix the issue while it runs.\n');
  }

  startClient();
}

main().catch((err) => {
  console.error('Could not start the app:', err.message);
  shutdown(1);
});
