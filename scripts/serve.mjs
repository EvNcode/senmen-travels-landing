import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';

const root = fileURLToPath(new URL('../dist', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + sep)) {
      response.writeHead(404).end();
      return;
    }
    if (!extname(file)) {
      response.writeHead(308, { Location: encodeURI(path) + '/' }).end();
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
