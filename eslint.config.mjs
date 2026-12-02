// ESLint (flat config): chyby v JavaScriptu a pravidla React hooks.
// Stejný přístup jako ve fotbal-ai a akcni-kuchar (docs/REPO-STANDARD.md). Spouští: npm run lint / make lint.
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

export default [
  { ignores: ["dist/**", "node_modules/**", ".wrangler/**", ".venv/**", "public/data/**"] },
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser },
    },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none", varsIgnorePattern: "^[A-Z_]" }],
      "no-empty": ["error", { allowEmptyCatch: true }],
      // pevné mezery (a 5 Kč, 14 h) v textech jsou česká typografie, ne chyba
      "no-irregular-whitespace": ["error", { skipStrings: true, skipTemplates: true, skipJSXText: true }],
      // nastavení z localStorage / adresy se načítá po vykreslení (useEffect → setState) záměrně – stejně jako
      // v akcni-kuchar; pravidlo pro React Compiler sem nepasuje
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: ["src/worker.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: ["public/sw.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: ["scripts/**/*.mjs", "test/**/*.mjs", "*.config.{js,mjs}"],
    languageOptions: { ecmaVersion: 2023, sourceType: "module", globals: { ...globals.node } },
    rules: { "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }] },
  },
  {
    files: ["test/e2e.mjs"],                         // page.evaluate() běží v prohlížeči
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
