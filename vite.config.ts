import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { ElementPlusResolver } from "unplugin-vue-components/resolvers";
import { fileURLToPath, URL } from "node:url";
import checker from 'vite-plugin-checker'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    AutoImport({
      imports: ['vue', 'vue-router', 'pinia'],
      resolvers: [
        ElementPlusResolver({
          importStyle: 'css',   // ★ 新增
        }),
      ],
      dts: 'auto-imports.d.ts',
    }),
    Components({
      resolvers: [
        ElementPlusResolver({
          importStyle: 'css',   // ★ 新增
        }),
      ],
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
    // ★ 只在 --mode analyze 时启用
    mode === 'analyze' && visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true,
      filename: 'dist/stats.html',
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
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
        target: "http://192.168.2.6:8080",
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
}));