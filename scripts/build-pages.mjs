import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { DOCUMENT_PATHS } from '../src/document-paths.js';

const out = 'dist/pages';
const base = (process.env.PAGES_BASE ?? '/billprof').replace(/\/+$/, '');

await rm(out, { recursive: true, force: true });
await cp('public', out, { recursive: true });

const template = await readFile('public/index.html', 'utf8');
const shell = template.replaceAll(/(href|src)="\//g, (_, attribute) => `${attribute}="${base}/`);
await writeFile(out + '/index.html', shell);

for (const route of Object.values(DOCUMENT_PATHS)) {
  const directory = out + route;
  await mkdir(directory, { recursive: true });
  await writeFile(directory + '/index.html', shell);
}

await build({
  entryPoints: ['src/main.jsx'],
  outfile: out + '/app.js',
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  define: {
    'process.env.NODE_ENV': '"production"',
    BILLPROF_STATIC: 'true',
  },
});
