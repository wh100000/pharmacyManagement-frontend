import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { ElementPlusResolver } from "unplugin-vue-components/resolvers";
import { fileURLToPath, URL } from "node:url";
import checker from 'vite-plugin-checker'
import { visualizer } from 'rollup-plugin-visualizer'   // ★ 新增

export default defineConfig({
  plugins: [
    vue(),
    AutoImport({
      imports: ['vue', 'vue-router', 'pinia'],
      resolvers: [ElementPlusResolver()],
      dts: 'auto-imports.d.ts',
    }),
    Components({
      resolvers: [ElementPlusResolver()],
      dts: 'components.d.ts',
    }),
    checker({
      vueTsc: {
        tsconfigPath: './tsconfig.json',
      },
      overlay: {
        initialIsOpen: false,
      },
    }),
    visualizer({                                         // ★ 新增
      open: true,
      gzipSize: true,
      brotliSize: true,
      filename: 'dist/stats.html',
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {                                               // ★ 新增
    rollupOptions: {
      output: {
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'echarts': ['echarts'],
          'axios': ['axios'],
        },
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    open: true,
    proxy: {
      "/api/": {
        target: "http://localhost:8080",
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq, req) => {
            const forwarded = req.headers["x-forwarded-for"];

            let clientIp: string;
            if (Array.isArray(forwarded)) {
              clientIp = forwarded[0].split(",")[0].trim();
            } else if (typeof forwarded === "string") {
              clientIp = forwarded.split(",")[0].trim();
            } else {
              clientIp = req.socket.remoteAddress || "";
            }

            const cleanIp = clientIp.replace(/^::ffff:/, "");

            proxyReq.setHeader("X-Forwarded-For", cleanIp);
            proxyReq.setHeader("X-Real-IP", cleanIp);
          });
        },
      },
    },
  },
});