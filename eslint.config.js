import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import reactDom from "eslint-plugin-react-dom";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  {
    linterOptions: {
      reportUnusedDisableDirectives: "warn",
    },
  },

  // ====================
  // Ignore
  // ====================
  globalIgnores(["**/dist/**", "**/build/**", "**/coverage/**", "**/.vite/**"]),

  // ====================
  // App (React + TS)
  // ====================
  {
    files: ["src/**/*.{ts,tsx}"],

    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      reactDom.configs.recommended,
      prettier,
    ],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",

      globals: {
        ...globals.browser,
      },

      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },

    plugins: {
      "simple-import-sort": simpleImportSort,
    },

    rules: {
      "react-refresh/only-export-components": "error",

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

      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },

  // Generated Supabase types (do not edit manually)
  {
    files: ["src/shared/api/supabase/database.types.ts"],
    rules: {
      "@typescript-eslint/no-redundant-type-constituents": "off",
    },
  },

  // ====================
  // Node (config files)
  // ====================
  {
    files: ["**/*.config.{js,ts}", "e2e/**/*.ts"],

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
