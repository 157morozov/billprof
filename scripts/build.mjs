import { build } from 'esbuild';
import { cp, mkdir, writeFile, readFile } from 'node:fs/promises';
const dir = 'dist/client';
await mkdir(dir, { recursive: true });
await cp('public', dir, { recursive: true });
const base = { bundle: true, jsx: 'automatic', format: 'esm', minify: true };
await build({
  ...base,
  entryPoints: ['src/main.jsx', 'src/admin.jsx'],
  outdir: dir,
  entryNames: '[name]-[hash]',
  metafile: true,
  define: { BILLPROF_STATIC: 'false' },
}).then(async (result) => {
  const manifest = {};
  for (const [file, info] of Object.entries(result.metafile.outputs)) {
    if (info.entryPoint) manifest[info.entryPoint.split('/').pop().split('.')[0]] = file.split('/').pop();
  }
  await writeFile(dir + '/manifest.json', JSON.stringify(manifest));
});
await build({
  ...base,
  entryPoints: ['scripts/prerender.jsx'],
  platform: 'node',
  packages: 'external',
  define: { PRERENDER: 'true', BILLPROF_STATIC: 'false' },
  outfile: 'dist/prerender.mjs',
});
const { markup } = await import('../dist/prerender.mjs');
await writeFile(dir + '/landing.html', markup);
await writeFile(dir + '/defaults.json', await readFile('src/defaults.json'));
