import {defineConfig} from 'vitest/config';
export default defineConfig({test:{environment:'node',include:['tests/multivariate/**/*.test.ts']}});
