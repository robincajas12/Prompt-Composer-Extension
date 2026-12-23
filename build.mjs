import * as esbuild from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Build script for the Prompt Composer extension (replaces webpack).
 *
 *   node build.mjs           -> production build into dist/
 *   node build.mjs --watch   -> rebuild on change (does not re-copy static assets)
 *
 * Output layout (consumed by Chrome at dist/):
 *   dist/content.js, dist/background.js, dist/options.js
 *   dist/manifest.json, dist/options.html, dist/options.css, dist/_locales/
 */

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const watch = process.argv.includes('--watch');

/** @type {import('esbuild').BuildOptions} */
const buildOptions = {
  entryPoints: {
    content: path.join(root, 'src/content.ts'),
    background: path.join(root, 'src/background.ts'),
    options: path.join(root, 'src/options.ts'),
    popup: path.join(root, 'src/popup.ts'),
  },
  bundle: true,
  outdir: dist,
  format: 'iife',
  platform: 'browser',
  target: ['chrome108', 'firefox115'],
  sourcemap: true,
  legalComments: 'none',
  logLevel: 'info',
};

/** Copies everything in the manifest besides the JS bundles. */
async function copyStaticAssets() {
  await mkdir(dist, { recursive: true });
  await mkdir(path.join(dist, 'styles/vendor'), { recursive: true });
  await Promise.all([
    cp(path.join(root, 'manifest.json'), path.join(dist, 'manifest.json')),
    cp(path.join(root, 'options.html'), path.join(dist, 'options.html')),
    cp(path.join(root, 'options.css'), path.join(dist, 'options.css')),
    cp(path.join(root, 'popup.html'), path.join(dist, 'popup.html')),
    cp(path.join(root, 'popup.css'), path.join(dist, 'popup.css')),
    cp(path.join(root, '_locales'), path.join(dist, '_locales'), { recursive: true }),
    cp(path.join(root, 'styles'), path.join(dist, 'styles'), { recursive: true }),
    cp(path.join(root, 'node_modules/driver.js/dist/driver.css'), path.join(dist, 'styles/vendor/driver.css')),
  ]);
}

if (watch) {
  // Clean once, then keep the bundles up to date.
  await rm(dist, { recursive: true, force: true });
  await copyStaticAssets();
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  console.log('[build] watching src/ … (static assets copied once at startup)');
} else {
  await rm(dist, { recursive: true, force: true });
  await copyStaticAssets();
  await esbuild.build(buildOptions);
  console.log('[build] done → dist/');
}
