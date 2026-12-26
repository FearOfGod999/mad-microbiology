import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig(({ mode }) => {
  const pages = mode === "pages";
  return {
    base: "./",
    plugins: pages ? [] : [viteSingleFile()],
    build: {
      outDir: pages ? "docs" : "dist",
      assetsInlineLimit: pages ? 0 : 10000000,
    },
  };
});
