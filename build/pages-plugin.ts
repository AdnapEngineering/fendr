import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** Every address the app has besides "/", and what Cloudflare shows for any other. */
export const PAGES = ['cars', 's', 'restore', 'test', '404'];

/** Gives each page its own copy of index.html, so that only addresses that exist are found. */
export function pagesPlugin(): Plugin {
  let out = 'dist';
  return {
    name: 'fendr-pages',
    apply: 'build',
    configResolved(config) {
      out = join(config.root, config.build.outDir);
    },
    writeBundle() {
      for (const page of PAGES) copyFileSync(join(out, 'index.html'), join(out, `${page}.html`));
    },
  };
}
