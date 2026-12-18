import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: "127.0.0.1",
    // 后端在 server/ 目录，别让 Vite 监听它的 target 产物
    watch: {
      ignored: ["**/server/**"],
    },
    proxy: {
      // 前端用相对路径 /api，开发期由 Vite 转发到 Spring Boot，Cookie 同源可直接生效
      "/api": {
        target: "http://127.0.0.1:8080",
        changeOrigin: false,
      },
    },
  },
  build: {
    // echarts 单独异步分包，体积可预期，不需要通用告警
    chunkSizeWarningLimit: 900,
  },
});