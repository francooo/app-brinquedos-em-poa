// Gera a função da Vercel no formato Build Output API (v3). O bundle único evita
// depender de como a Vercel resolve os pacotes TypeScript do monorepo.
import { build } from 'esbuild';
import { mkdir, rm, writeFile } from 'node:fs/promises';

const out = '.vercel/output';
const fn = `${out}/functions/index.func`;

await rm(out, { recursive: true, force: true });
await mkdir(fn, { recursive: true });
await build({
  entryPoints: ['src/vercel.ts'],
  outfile: `${fn}/index.js`,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['pg-native'],
});
await writeFile(
  `${fn}/.vc-config.json`,
  JSON.stringify({
    runtime: 'nodejs22.x',
    handler: 'index.js',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
    regions: ['gru1'],
    maxDuration: 300,
  }),
);
await writeFile(`${fn}/package.json`, JSON.stringify({ type: 'commonjs' }));
await writeFile(`${out}/config.json`, JSON.stringify({
  version: 3,
  routes: [{ src: '/.*', dest: '/index' }],
  // Segundas-feiras às 6h em Porto Alegre (9h UTC).
  crons: [{ path: '/cron/discovery', schedule: '0 9 * * 1' }],
}));
