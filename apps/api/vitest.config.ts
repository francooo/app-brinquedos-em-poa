import { defineConfig } from 'vitest/config';

// Os arquivos dividem o mesmo banco de teste.
export default defineConfig({ test: { fileParallelism: false } });
