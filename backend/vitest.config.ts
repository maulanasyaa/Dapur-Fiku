import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./tests/setup.ts'],
    // Semua test memakai satu database, jadi file dijalankan bergantian.
    fileParallelism: false,
  },
});
