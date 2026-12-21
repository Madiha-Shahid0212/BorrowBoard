import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    // Run tests in Pakistan time (UTC+5) so the UTC-date bug would be caught.
    env: { TZ: 'Asia/Karachi' },
  },
});
