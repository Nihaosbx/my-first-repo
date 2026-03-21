import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    proxy: {
      '/api/deepseek': {
        target: 'https://ark.cn-beijing.volces.com',  // 火山引擎地址
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/deepseek/, '/api/v3')  // 注意是 /api/v3
      }
    }
  }
})
