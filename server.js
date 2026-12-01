const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 3001);
const ROOT = __dirname;
const ZIP_PATH = path.resolve(ROOT, '..', 'atlas-keep.zip');
const BACKUP_PATH = path.resolve(ROOT, '..', 'atlas-files-backup.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.zip': 'application/zip'
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (urlPath === '/atlas-keep.zip' && fs.existsSync(ZIP_PATH)) {
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="atlas-keep.zip"'
    });
    fs.createReadStream(ZIP_PATH).pipe(res);
    return;
  }

  if (urlPath === '/atlas-files-backup.json' && fs.existsSync(BACKUP_PATH)) {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="atlas-files-backup.json"'
    });
    fs.createReadStream(BACKUP_PATH).pipe(res);
    return;
  }

  let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const safePath = path.normalize(path.join(ROOT, rel));
  if (!safePath.startsWith(ROOT) || path.basename(safePath) === 'server.js') {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(safePath, (err, stat) => {
    let target = safePath;
    if (err || !stat.isFile()) {
      target = path.join(ROOT, 'index.html');
    }
    const ext = path.extname(target).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*'
    };
    if (ext === '.html' || path.basename(target) === 'sw.js') {
      headers['Cache-Control'] = 'no-cache';
    } else {
      headers['Cache-Control'] = 'public, max-age=3600';
    }
    res.writeHead(200, headers);
    fs.createReadStream(target).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Atlas Keep Cards listening on http://0.0.0.0:${PORT}`);
});
