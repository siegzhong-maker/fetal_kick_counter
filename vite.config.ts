import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // 目前应用未在前端直接调用任何大模型接口，GEMINI_API_KEY 等仅可用于本地开发时的内容打磨脚本。
  // 为避免误用，不再透传到前端 bundle 中。
  loadEnv(mode, '.', '');

  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
