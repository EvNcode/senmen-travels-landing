import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';

const root = fileURLToPath(new URL('../dist', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

async function isFile(target) {
  try {
    return (await stat(target)).isFile();
  } catch {
    return false;
  }
}

// Resolves "/kz", "/kz/" and "/kz/index.html" to the same page without redirecting.
// The v0 preview proxy strips trailing slashes, so redirects between the two forms loop.
async function findFile(pathname) {
  const base = resolve(root, '.' + pathname);
  if (base !== root && !base.startsWith(root + sep)) return null;
  if (pathname.endsWith('/')) {
    const index = resolve(base, 'index.html');
    return await isFile(index) ? index : null;
  }
  if (!extname(pathname)) {
    const index = resolve(base, 'index.html');
    if (await isFile(index)) return index;
    if (await isFile(base + '.html')) return base + '.html';
  }
  if (await isFile(base)) return base;
  const index = resolve(base, 'index.html');
  return await isFile(index) ? index : null;
}

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = await findFile(pathname);
    if (!file) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Страница не найдена');
      return;
    }
    const data = await readFile(file);
    const extension = extname(file);
    const headers = {
      'Content-Type': types[extension] ?? 'application/octet-stream',
      'Content-Length': data.length,
    };
    if (extension === '.mp4') {
      headers['Accept-Ranges'] = 'bytes';
      if (request.headers.range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
        const start = match?.[1] ? Number(match[1]) : Math.max(0, data.length - Number(match?.[2]));
        const end = match?.[1] && match[2] ? Math.min(data.length - 1, Number(match[2])) : data.length - 1;
        if (!Number.isSafeInteger(start) || start > end || !match?.[1] && !match?.[2]) {
          response.writeHead(416, { 'Content-Range': 'bytes */' + data.length, 'Accept-Ranges': 'bytes' }).end();
          return;
        }
        headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + data.length;
        headers['Content-Length'] = end - start + 1;
        response.writeHead(206, headers).end(request.method === 'HEAD' ? undefined : data.subarray(start, end + 1));
        return;
      }
    }
    response.writeHead(200, headers);
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Страница не найдена');
  }
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', function () {
  console.log('Sen&Men · http://127.0.0.1:' + this.address().port);
});
