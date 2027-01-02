import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import boundaries from "eslint-plugin-boundaries";
import reactDom from "eslint-plugin-react-dom";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

const layers = ["app", "pages", "features", "shared"];
const slicedLayers = ["pages", "features"];

export default defineConfig([
  {
    linterOptions: {
      reportUnusedDisableDirectives: "warn",
    },
  },

  // ====================
  // Ignore
  // ====================
  globalIgnores(["**/dist/**", "dist-ssr/**", "**/build/**", "**/coverage/**", "**/.vite/**"]),

  // ====================
  // TypeScript
  // ====================
  {
    files: ["**/*.{ts,tsx}"],

    extends: [js.configs.recommended, tseslint.configs.recommended, prettier],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",

      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },

    plugins: {
      "simple-import-sort": simpleImportSort,
    },

    rules: {
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",

      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],

      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
        },
      ],
    },
  },

  // ====================
  // App (React)
  // ====================
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.config.ts"],

    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite, reactDom.configs.recommended, prettier],

    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },

    plugins: {
      boundaries,
    },

    settings: {
      "boundaries/root-path": import.meta.dirname,
      "boundaries/files": [{ category: "entrypoint", pattern: "src/main.tsx" }],
      "boundaries/elements": [
        ...slicedLayers.map((type) => ({ type, pattern: `src/${type}/*` })),
        ...layers.map((type) => ({ type, pattern: `src/${type}` })),
      ],
      "import/resolver": {
        typescript: { project: `${import.meta.dirname}/tsconfig.app.json` },
        node: { extensions: [".js", ".jsx", ".ts", ".tsx", ".json"] },
      },
    },

    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          checkUnknownLocals: true,
          policies: [
            { disallow: { to: { file: { categories: "entrypoint" } } } },
            ...layers.map((type, index) => ({
              from: { element: { type } },
              disallow: { to: { element: { type: layers.slice(0, index + 1) } } },
            })),
          ],
        },
      ],

      "react-refresh/only-export-components": "error",

      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },

  // ====================
  // Node (config files)
  // ====================
  {
    files: ["**/*.config.{js,ts}", "tests/e2e/**/*.ts"],

    extends: [js.configs.recommended, tseslint.configs.recommended, prettier],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",

      globals: {
        ...globals.node,
      },
    },

    plugins: {
      "simple-import-sort": simpleImportSort,
    },

    rules: {
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      "no-console": "off",
    },
  },
]);
