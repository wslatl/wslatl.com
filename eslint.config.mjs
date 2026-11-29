import { defineConfig, globalIgnores } from 'eslint/config'
import platform from './platform/eslint.mjs'

export default defineConfig([
  // The shared kit's files (platform/, scripts/serve.mjs, scripts/updater/)
  // are linted here with everything else, so nothing the kit ships may give
  // this site a warning. npm run lint:fix leaves them alone: they change only
  // by npm run platform:sync, and platform:check fails if one is edited here.
  globalIgnores(['node_modules/**', '.next/**', '.next-static-history/**', '.updater/**', 'out/**', 'build/**', 'next-env.d.ts']),
  // The kit's config: the React Compiler hook rules and Next's rules, with
  // every rule oxlint already runs switched off (oxlint runs first, see the
  // lint script). It reads .oxlintrc.json at this folder's root.
  ...platform,
])
