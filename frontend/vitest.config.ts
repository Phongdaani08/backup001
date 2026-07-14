import { fileURLToPath } from 'node:url';

const vitestConfig = {
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/features/chat/tests/**/*.test.ts'],
  },
};

export default vitestConfig;
