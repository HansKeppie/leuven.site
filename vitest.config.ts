import { defineConfig } from 'vitest/config';
export default defineConfig({ define: { __CITY__: "undefined" }, test: { include: ['tests/**/*.test.ts', 'cities/leuven/tests/**/*.test.ts'], testTimeout: 15000 } });
