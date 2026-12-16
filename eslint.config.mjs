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
    "build/**",
    "next-env.d.ts",
    // Cliente Prisma gerado — código de máquina, não revisável por lint.
    "src/generated/**",
    "control-plane/src/generated/**",
    "control-plane/.next/**",
    // Worker PDF.js minificado copiado no postinstall.
    "public/pdf.worker.min.mjs",
  ]),
]);

export default eslintConfig;
