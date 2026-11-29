// The ESLint config every kit app shares, placed in the app as
// platform/eslint.mjs. The app's eslint.config.mjs spreads it and adds its
// own ignores (README, "ESLint"). It replaces eslint-config-next, which
// bundles plugins that stop at ESLint 9.
//
// Order matters: the parser and the plugins' rules first, then oxlint's
// switch-off list last, so a rule oxlint already runs (react, import,
// jsx-a11y, nextjs and the rest) is not run twice. oxlint reads the
// .oxlintrc.json at the app's root, one folder above this file.
import { fileURLToPath } from 'node:url'
import nextPlugin from '@next/eslint-plugin-next'
import oxlint from 'eslint-plugin-oxlint'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const oxlintrc = fileURLToPath(new URL('../.oxlintrc.json', import.meta.url))

export default [
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' },
    },
  },
  // TypeScript's own rules (no any, no @ts-ignore, no require and the rest),
  // which eslint-config-next/typescript used to bring. Before oxlint's list,
  // so a rule oxlint already runs is switched off here.
  ...tseslint.configs.recommended,
  // The recommended set holds the React Compiler rules.
  reactHooks.configs.flat.recommended,
  {
    plugins: { '@next/next': nextPlugin },
    rules: { ...nextPlugin.configs.recommended.rules, ...nextPlugin.configs['core-web-vitals'].rules },
  },
  ...oxlint.buildFromOxlintConfigFile(oxlintrc),
]
