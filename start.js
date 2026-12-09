const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const rootDir = __dirname;
const nextDir = path.join(rootDir, '.next');
const buildIdPath = path.join(nextDir, 'BUILD_ID');
const standaloneDir = path.join(nextDir, 'standalone');
const standaloneServer = path.join(standaloneDir, 'server.js');

const port = String(process.env.PORT || process.env.SERVER_PORT || 3000);
// Ignore OS/Docker container HOSTNAME (e.g. hex container ID); always bind 0.0.0.0 unless BIND_HOST is set
const hostname = process.env.BIND_HOST || '0.0.0.0';

process.env.PORT = port;
process.env.HOSTNAME = hostname;
process.env.NODE_ENV = 'production';

function copyDirIfMissing(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: false });
}

// Auto-build if .next has not been built yet (useful on panels that only run npm install && npm start)
if (!fs.existsSync(buildIdPath)) {
  console.log('[start.js] .next/BUILD_ID not found, running next build...');
  const nextBin = path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'next.cmd' : 'next');
  const res = spawnSync(nextBin, ['build'], { cwd: rootDir, stdio: 'inherit', env: process.env });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}

if (fs.existsSync(standaloneServer)) {
  // Ensure static assets & public files are present inside .next/standalone
  copyDirIfMissing(path.join(nextDir, 'static'), path.join(standaloneDir, '.next', 'static'));
  copyDirIfMissing(path.join(rootDir, 'public'), path.join(standaloneDir, 'public'));

  console.log(`[start.js] Starting standalone server on http://${hostname}:${port}`);
  require(standaloneServer);
} else {
  console.log(`[start.js] Starting next start on http://${hostname}:${port}`);
  const nextBin = path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'next.cmd' : 'next');
  const res = spawnSync(nextBin, ['start', '-H', hostname, '-p', port], {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
  });
  process.exit(res.status || 0);
}
