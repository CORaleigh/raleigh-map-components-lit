// vite.config.ts
import { defineConfig } from "vite";
import { resolve } from "path";
import dts from "vite-plugin-dts"; // optional, only if you want .d.ts for TS users
import cssInjectedByJsPlugin from "vite-plugin-css-injected-by-js";

export default defineConfig({
  define: {
    "process.env": {}, // fixes browser "process is not defined"
  },  
  build: {
    lib: {
      entry: resolve(__dirname, "src/main.ts"),
      name: "RaleighMapComponentsLit",
      fileName: (format) => `raleigh-map-components-lit.${format}.js`,
      formats: ["es"],
    },
    rollupOptions: {
      external: [], // keeping lit bundled in for CDN drop-in use
    },
  },
  plugins: [
    // remove if you don't care about TS consumers
    dts({ insertTypesEntry: true }),
    cssInjectedByJsPlugin()
  ],
});