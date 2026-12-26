import { readdir, readFile, writeFile } from 'node:fs/promises';

const base = (process.env.PAGES_BASE_PATH ?? '/senmen-travels-landing').replace(/\/$/, '');
if (base && !/^\/[a-zA-Z0-9/_-]+$/.test(base)) {
  throw new Error('Invalid Pages base path');
}

await import('./build.mjs');

async function adjustPaths(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) {
      await adjustPaths(file);
    } else if (/\.(html|css)$/.test(entry.name)) {
      const original = await readFile(file, 'utf8');
      const updated = original
        .replace(/(["'])\/(?!\/)/g, '$1' + base + '/')
        .replace(/(\s)\/images\//g, '$1' + base + '/images/')
        .replace(/url=\/(?!\/)/g, 'url=' + base + '/');
      await writeFile(file, updated, 'utf8');
    }
  }
}

const output = new URL('../dist/', import.meta.url);
await adjustPaths(output);
await writeFile(new URL('.nojekyll', output), '');
