import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { build } from 'esbuild';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const browser = await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  write: false,
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});

const files = (await readdir('public', { recursive: true, withFileTypes: true })).filter(file => file.isFile());
const assets = {
  '/app.js': [mime['.js'], Buffer.from(browser.outputFiles[0].contents).toString('base64')],
};
for (const file of files) {
  const path = file.parentPath + '/' + file.name;
  assets[path.slice('public'.length)] = [mime[extname(path)], (await readFile(path)).toString('base64')];
}

const worker = await build({
  entryPoints: ['worker/index.mjs'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
  banner: { js: 'const ASSETS = ' + JSON.stringify(assets) + ';' },
});

await mkdir('dist/server', { recursive: true });
const temporaryFile = 'dist/server/index.' + process.pid + '.tmp';
await writeFile(temporaryFile, worker.outputFiles[0].contents);
await rename(temporaryFile, 'dist/server/index.js');
