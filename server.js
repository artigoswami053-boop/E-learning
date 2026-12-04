#!/usr/bin/env node
/*
 * One-click local server for a site cloned with Page Source Copier.
 * No "npm install" needed. Works with Node.js 14+.
 *
 *   node server.js            -> serves the clone, opens your browser
 *   node server.js --offline  -> never contacts the original site
 *   PORT=3000 node server.js  -> choose a port
 *
 * Why a server? Opening index.html directly (file://) breaks ES modules,
 * fetch(), 3D model loading (three.js GLTFLoader), fonts and absolute
 * "/assets/..." paths. Serving over http://localhost fixes all of that.
 *
 * Any file that wasn't captured is fetched live from the original site
 * (and saved into site/_live so it works offline next time).
 */
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');
const { handleChat } = require('./chat-api');

const DIR = __dirname;
const SITE = path.join(DIR, 'site');
const META_FILE = path.join(DIR, '_meta', 'site.json');
const meta = JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
const OFFLINE = process.argv.includes('--offline') || process.env.OFFLINE === '1';
const NO_OPEN = process.argv.includes('--no-open');
let PORT = parseInt(process.env.PORT || '', 10) || 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8', '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.map': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.bmp': 'image/bmp',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.eot': 'application/vnd.ms-fontobject',
  '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.hdr': 'application/octet-stream', '.ktx2': 'image/ktx2', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
const typeOf = (f) => MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
const fixType = (f, t) => {
  const ext = path.extname(f).toLowerCase();
  if (['.js', '.mjs', '.cjs', '.css', '.html', '.wasm', '.svg'].includes(ext)) return MIME[ext]; // strict MIME matters for these
  return t || typeOf(f);
};

function isFile(f) { try { return fs.statSync(f).isFile(); } catch { return false; } }

function lookup(pathname, search) {
  const e = meta.files[pathname + search] || meta.files[pathname];
  if (e) {
    const f = path.join(SITE, e.f);
    if (isFile(f)) return { f, t: fixType(f, e.t) };
  }
  let rel = pathname;
  try { rel = decodeURIComponent(pathname); } catch {}
  const base = path.normalize(path.join(SITE, rel));
  if (!base.startsWith(SITE)) return null;
  for (const c of [base, base + '.html', path.join(base, 'index.html')]) {
    if (isFile(c)) return { f: c, t: typeOf(c) };
  }
  return null;
}

function remoteUrl(pathname, search) {
  if (pathname.startsWith('/_external/')) return 'https://' + pathname.slice('/_external/'.length) + search;
  return meta.origin + pathname + search;
}

function fetchRemote(u, method, headers, body, redirects = 5) {
  return new Promise((resolve, reject) => {
    const lib = u.startsWith('https:') ? https : http;
    const req = lib.request(u, { method, headers }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirects > 0) {
        res.resume();
        const next = new URL(res.headers.location, u).href;
        return resolve(fetchRemote(next, res.statusCode === 303 ? 'GET' : method, headers, body, redirects - 1));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(25000, () => req.destroy(new Error('timeout')));
    if (body && body.length) req.write(body);
    req.end();
  });
}

let saveTimer = null;
function saveMetaSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 1)); } catch {}
  }, 1500);
}

const DROP_HEADERS = new Set(['content-security-policy', 'content-security-policy-report-only', 'x-frame-options',
  'content-encoding', 'content-length', 'transfer-encoding', 'connection', 'strict-transport-security',
  'set-cookie', 'access-control-allow-origin', 'cross-origin-resource-policy', 'cross-origin-embedder-policy',
  'cross-origin-opener-policy', 'alt-svc', 'keep-alive']);

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const pathname = u.pathname;
  const search = u.search;
  const cors = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' };

  if (pathname === '/' && meta.entry && meta.entry !== '/' && !meta.files['/']) {
    res.writeHead(302, { Location: meta.entry });
    return res.end();
  }
  if (pathname === '/api/chat') return handleChat(req, res);   // AI chat support
  if (pathname === '/__snapshot.html') return res.writeHead(302, { Location: '/__snapshot' }) && res.end();

  if (req.method === 'GET' || req.method === 'HEAD') {
    const hit = lookup(pathname, search);
    if (hit) {
      res.writeHead(200, { 'Content-Type': hit.t, ...cors });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(hit.f).pipe(res);
    }
  }

  if (pathname === '/favicon.ico' && OFFLINE) { res.writeHead(204, cors); return res.end(); }
  if (OFFLINE) {
    res.writeHead(404, { 'Content-Type': 'text/plain', ...cors });
    return res.end('Not in clone (offline mode): ' + pathname);
  }

  // Not captured -> fetch it from the original website.
  const target = remoteUrl(pathname, search);
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', async () => {
    try {
      const fwd = {
        'user-agent': req.headers['user-agent'] || 'Mozilla/5.0',
        accept: req.headers.accept || '*/*',
        'accept-language': req.headers['accept-language'] || 'en',
        'accept-encoding': 'identity',
        referer: meta.origin + '/',
      };
      if (req.headers['content-type']) fwd['content-type'] = req.headers['content-type'];
      const r = await fetchRemote(target, req.method, fwd, Buffer.concat(chunks));
      const headers = { ...cors };
      for (const [k, v] of Object.entries(r.headers)) if (!DROP_HEADERS.has(k.toLowerCase())) headers[k] = v;
      headers['Cache-Control'] = 'no-cache';
      res.writeHead(r.status, headers);
      res.end(r.body);
      console.log(`  live  ${r.status}  ${target}`);
      if (req.method === 'GET' && r.status === 200 && r.body.length) {
        const ct = String(r.headers['content-type'] || '');
        const ext = path.extname(pathname) || (/html/.test(ct) ? '.html' : /css/.test(ct) ? '.css' : /javascript/.test(ct) ? '.js' : /json/.test(ct) ? '.json' : '');
        const name = '_live/' + crypto.createHash('sha1').update(pathname + search).digest('hex').slice(0, 16) + ext.slice(0, 9);
        fs.mkdirSync(path.join(SITE, '_live'), { recursive: true });
        fs.writeFile(path.join(SITE, name), r.body, () => {});
        meta.files[pathname + search] = { f: name, t: ct };
        saveMetaSoon();
      }
    } catch (e) {
      if (pathname === '/favicon.ico') { res.writeHead(204, cors); return res.end(); }
      res.writeHead(502, { 'Content-Type': 'text/plain', ...cors });
      res.end('Could not load ' + target + ' : ' + e.message);
      console.log(`  fail       ${target}  (${e.message})`);
    }
  });
});

function openBrowser(url) {
  if (NO_OPEN) return;
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && PORT < 8200) { PORT++; server.listen(PORT, '127.0.0.1'); }
  else { console.error(e); process.exit(1); }
});
server.on('listening', () => {
  const url = `http://localhost:${PORT}${meta.entry || '/'}`;
  console.log('\n  Clone of: ' + meta.url);
  console.log('  Live version (JS, animations, 3D):  ' + url);
  console.log(`  Frozen snapshot (no JS):            http://localhost:${PORT}/__snapshot`);
  console.log(OFFLINE ? '  Mode: OFFLINE (missing files return 404)' : '  Missing files are fetched from the original site automatically.');
  console.log('  Press Ctrl+C to stop.\n');
  openBrowser(url);
});
server.listen(PORT, '127.0.0.1');
