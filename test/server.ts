// Test fixtures and built documentation use real HTTP stylesheet loading.
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const productionDocs = process.env.DECLASS_DOCS_OUTPUT;
const docsPath = productionDocs ? process.env.DECLASS_DOCS_BASE_PATH! : '/declass-css/';
const docsRoot = productionDocs ? realpath(productionDocs) : Promise.resolve(path.resolve(root, 'docs/public'));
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
    if (pathname === docsPath.slice(0, -1)) {
      response.writeHead(308, { Location: docsPath }).end();
      return;
    }
    const documentation = pathname.startsWith(docsPath);
    if (!documentation && (productionDocs || !/^\/(src|build|examples|test)\//.test(pathname))) {
      response.writeHead(404).end();
      return;
    }
    const allowedRoot = documentation ? await docsRoot : root;
    let requested = path.resolve(allowedRoot, documentation ? pathname.slice(docsPath.length) : `.${pathname}`);
    if ((await stat(requested)).isDirectory()) requested = path.join(requested, 'index.html');
    const file = await realpath(requested);
    const relative = path.relative(allowedRoot, file);
    const type = path.basename(file) === 'LICENSE' && documentation ? types['.txt'] : types[path.extname(file)];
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
