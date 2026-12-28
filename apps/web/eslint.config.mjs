import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The jelly landing (ported from Jellico) drives a WebGL engine through shared mutable objects on purpose.
  // These React Compiler hints do not apply there (the compiler is not enabled).
  {
    files: ["src/components/jelly-landing/**"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/rules-of-hooks": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // copied from liquidglass.onemorethink.dev and kept as they are
    "src/components/liquid-glass/{dom-snapshot,engine,glass-adapt}.ts",
    "src/components/liquid-glass/glass-{layer,surface,lens,tab-bar}.tsx",
    "src/components/liquid-glass/glass-tab-bar-motion.ts",
    "src/components/liquid-glass/controls/**",
  ]),
]);

export default eslintConfig;
