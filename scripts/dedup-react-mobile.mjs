/**
 * Remove duplicate React 18 copies for mobile builds.
 *
 * Problem: pnpm installs React 18 inside packages/hooks/node_modules and
 * packages/ui/node_modules (for the web app's peer dependency chain).
 * During Metro bundling, these get picked up instead of the root React 19,
 * causing "Invalid hook call" crashes.
 *
 * This runs as a postinstall script so it works on EAS Build servers too.
 */
import { rmSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const duplicates = [
  'packages/hooks/node_modules/react',
  'packages/ui/node_modules/react',
  'apps/web/node_modules/react',
  'apps/web/node_modules/react-dom',
  'node_modules/styled-jsx/node_modules/react',
  'node_modules/lucide-react/node_modules/react',
  'node_modules/sonner/node_modules/react',
];

let removed = 0;
for (const p of duplicates) {
  const full = resolve(root, p);
  if (existsSync(full)) {
    rmSync(full, { recursive: true });
    removed++;
  }
}

if (removed > 0) {
  console.log(`[dedup-react-mobile] Removed ${removed} duplicate React copies`);
}
