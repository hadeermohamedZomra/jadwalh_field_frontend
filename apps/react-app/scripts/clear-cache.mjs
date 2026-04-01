/**
 * Clears local caches that can make CSS/JS/component edits look "stuck":
 * - Vite dependency pre-bundle (node_modules/.vite)
 * - Production build output (dist/)
 * - Stray Vite config timestamp chunks (vite.config.ts.timestamp-*.mjs)
 * - ESLint cache (.eslintcache)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const reactAppRoot = path.join(__dirname, '..')
const repoRoot = path.join(reactAppRoot, '..', '..')

const removeIfExists = (target, label) => {
  if (!fs.existsSync(target)) return
  fs.rmSync(target, { recursive: true, force: true })
  console.log(`Removed ${label}:`, target)
}

for (const dir of [
  ['Vite pre-bundle', path.join(reactAppRoot, 'node_modules', '.vite')],
  ['Vite pre-bundle (root)', path.join(repoRoot, 'node_modules', '.vite')],
  ['build output', path.join(reactAppRoot, 'dist')],
]) {
  removeIfExists(dir[1], dir[0])
}

try {
  const entries = fs.readdirSync(reactAppRoot)
  for (const name of entries) {
    if (name.startsWith('vite.config.ts.timestamp-') && name.endsWith('.mjs')) {
      removeIfExists(path.join(reactAppRoot, name), 'Vite timestamp chunk')
    }
  }
} catch {
  // ignore
}

removeIfExists(path.join(reactAppRoot, '.eslintcache'), 'ESLint cache')

console.log('Done. Restart the dev server (npm run dev).')
