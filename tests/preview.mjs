// The interactive checks need clean URLs, video ranges and the same 404 as Pages.
// Serve a fresh public build only. Never run production Functions or accept form writes.
import http from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { basename, extname, join } from 'node:path';
import { buildStatic, listPublicFiles } from '../tools/build-static.mjs';

const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  avif: 'image/avif',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
  mp4: 'video/mp4',
  webm: 'video/webm',
  vtt: 'text/vtt',
  xml: 'application/xml',
  webmanifest: 'application/manifest+json',
  json: 'application/json',
  pdf: 'application/pdf',
  csv: 'text/csv',
  txt: 'text/plain; charset=utf-8',
};
const check = process.argv.includes('--check');
if (process.argv.slice(2).some((x) => x !== '--check'))
  throw Error('Usage: node tests/preview.mjs [--check]');
const { directory } = buildStatic();
const files = new Set(listPublicFiles());
const redirects = new Map(
  readFileSync(join(directory, '_redirects'), 'utf8')
    .split('\n')
    .filter((row) => row.startsWith('/'))
    .map((row) => row.trim().split(/\s+/)),
);

const server = http.createServer((req, res) => {
  const end = (status, headers = {}) => res.writeHead(status, headers).end();
  if (!['GET', 'HEAD'].includes(req.method)) return end(405);
  let pathname, search;
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    pathname = decodeURIComponent(url.pathname);
    search = url.search;
  } catch {
    return end(400);
  }
  if (!pathname.startsWith('/') || pathname.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(pathname))
    return end(400);
  const target = redirects.get(pathname);
  if (target) return end(301, { Location: target + search });
  let file = pathname.slice(1);
  if (file.endsWith('.html') && files.has(file))
    return end(308, { Location: encodeURI(pathname.replace(/(?:index)?\.html$/, '')) + search });
  if (!file || file.endsWith('/')) file += 'index.html';
  else if (files.has(file + '/index.html')) return end(308, { Location: encodeURI(pathname) + '/' + search });
  else if (files.has(file + '.html')) file += '.html';
  const found = files.has(file) && !basename(file).startsWith('_');
  if (!found) file = '404.html';
  const path = join(directory, file);
  const { size } = statSync(path);
  const headers = {
    'Content-Type': types[extname(path).slice(1)] || 'application/octet-stream',
    'Content-Length': size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  };
  let code = found ? 200 : 404,
    options;
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (found && range) {
    const start = Number(range[1]),
      endByte = range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start > endByte) return end(416, { 'Content-Range': 'bytes */' + size });
    options = { start, end: endByte };
    code = 206;
    headers['Content-Length'] = endByte - start + 1;
    headers['Content-Range'] = 'bytes ' + start + '-' + endByte + '/' + size;
  }
  res.writeHead(code, headers);
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(path, options);
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
});
const port = check ? 0 : Number(process.env.SITE_TEST_PORT || 8891);
server.listen(port, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
console.log('Preview at ' + origin + '/');
if (check) {
  const run = async (name, engine) => {
    console.log('Checking ' + name + ' in ' + engine);
    const child = spawn(process.execPath, [`tests/${name}-browser.cjs`], {
      stdio: 'inherit',
      env: {
        ...process.env,
        ENGINE: engine,
        SITE_TEST_PORT: String(server.address().port),
        WIDTHS: engine === 'webkit' ? '375,820,1280' : '320,390,768,1024,1440',
      },
    });
    const [code] = await once(child, 'exit');
    if (code !== 0) throw Error('Failed ' + name + ' in ' + engine);
  };
  try {
    for (const engine of ['chromium', 'webkit']) {
      for (const name of [
        'commerce',
        'navigation',
        'site-motion',
        'product-examples',
        'guide-library',
        'worksheets',
        'tools',
        'web-design',
        'vector',
      ])
        await run(name, engine);
    }
    await run('tariffshield-copy', 'chromium');
    await run('duty-mobile-results', 'chromium');
    console.log('All local browser suites passed.');
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
