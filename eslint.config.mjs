// ESLint 9 flat config, required by eslint-config-next@16 (peer: eslint>=9).
// eslint-config-next now ships native flat-config exports — no FlatCompat
// legacy-shim needed (that combination produced a circular-JSON crash from
// eslint-plugin-react's schema).
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
  ...nextCoreWebVitals,
  {
    ignores: ["playwright-report/**", "test-results/**", ".next/**"],
  },
];

export default config;
