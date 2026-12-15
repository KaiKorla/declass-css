// Test fixtures and built documentation use real HTTP stylesheet loading.
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    if (pathname === '/declass-css') {
      response.writeHead(308, { Location: '/declass-css/' }).end();
      return;
    }
    const documentation = pathname.startsWith('/declass-css/');
    if (!documentation && !/^\/(src|build|examples|test)\//.test(pathname)) {
      response.writeHead(404).end();
      return;
    }
    const allowedRoot = documentation ? path.resolve(root, 'docs/public') : root;
    let requested = path.resolve(allowedRoot, documentation ? pathname.slice('/declass-css/'.length) : `.${pathname}`);
    if ((await stat(requested)).isDirectory()) requested = path.join(requested, 'index.html');
    const file = await realpath(requested);
    const relative = path.relative(allowedRoot, file);
    const type = types[path.extname(file)];
    if (relative.startsWith('..') || path.isAbsolute(relative) || !type || !(await stat(file)).isFile()) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(4173, '127.0.0.1', () => process.stdout.write('Fixture server: http://127.0.0.1:4173\n'));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
