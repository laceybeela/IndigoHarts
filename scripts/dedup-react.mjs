/**
 * Deduplicate React for Next.js production builds.
 *
 * Problem: Mobile app needs React 19, web app needs React 18. pnpm hoists
 * React 19 to root, causing SSR prerendering failures in Next.js because
 * styled-jsx and other packages pick up the wrong React version.
 *
 * Solution: Replace root's React 19 with a symlink to web's React 18 before
 * the Next.js build. This only runs during `next build`, not during dev.
 */
import { rmSync, existsSync, symlinkSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const webReact = resolve(root, 'apps/web/node_modules/react');
const webReactDom = resolve(root, 'apps/web/node_modules/react-dom');

function replaceWithSymlink(target, linkPath, label) {
  if (!existsSync(target)) {
    console.log(`[dedup-react] WARN: ${label} target not found: ${target}`);
    return;
  }
  if (existsSync(linkPath)) {
    rmSync(linkPath, { recursive: true });
  }
  symlinkSync(target, linkPath);
  console.log(`[dedup-react] ${label}: linked to web app copy`);
}

// Point root react/react-dom to web's React 18
replaceWithSymlink(webReact, resolve(root, 'node_modules/react'), 'root/react');
replaceWithSymlink(webReactDom, resolve(root, 'node_modules/react-dom'), 'root/react-dom');

// Remove any other nested copies
const nested = [
  'node_modules/styled-jsx/node_modules/react',
  'node_modules/next/node_modules/react',
  'node_modules/next/node_modules/react-dom',
  'node_modules/lucide-react/node_modules/react',
  'node_modules/sonner/node_modules/react',
  'packages/hooks/node_modules/react',
  'packages/ui/node_modules/react',
];

for (const p of nested) {
  const full = resolve(root, p);
  if (existsSync(full)) {
    rmSync(full, { recursive: true });
    console.log(`[dedup-react] Removed ${p}`);
  }
}

console.log('[dedup-react] Done — all React resolved to web app React 18');
