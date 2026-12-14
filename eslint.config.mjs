import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    // The second static export the e2e tests serve (npm run build:e2e).
    "out-platform/**",
    "build/**",
    "next-env.d.ts",
    // Test coverage reports, generated and gitignored.
    "coverage/**",
    // Illustrator ExtendScript, not browser or Node JavaScript.
    "scripts/templates/*.jsx",
  ]),
]);

export default eslintConfig;
