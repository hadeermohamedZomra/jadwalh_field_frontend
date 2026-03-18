/**
 * Run Playwright e2e tests with the NO_COLOR / FORCE_COLOR conflict resolved.
 *
 * Cursor/IDEs often inject both FORCE_COLOR and NO_COLOR into the terminal env.
 * When both are present every new Node process (including Playwright workers
 * spawned on retries) emits:
 *   "Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set."
 *
 * Deleting NO_COLOR in the parent is not enough — Playwright forks workers that
 * can re-inherit the IDE-injected vars.  Setting NODE_NO_WARNINGS=1 suppresses
 * the warning in every child process tree.
 */
import { spawnSync } from 'child_process'

delete process.env.NO_COLOR
process.env.NODE_NO_WARNINGS = '1'

const args = process.argv.slice(2)
const result = spawnSync('npx', ['playwright', 'test', ...args], {
  stdio: 'inherit',
  env: process.env,
  shell: true,
})

process.exit(result.status ?? 1)
