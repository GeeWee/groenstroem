import { resolve } from "node:path";
import { defineConfig } from "vite";
import candidatesPlugin from "./candidates-plugin.js";

export default defineConfig({
  plugins: [candidatesPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        privacyPolicy: resolve(import.meta.dirname, "privacy-policy.html"),
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Bootstrap's Sass source still uses @import and global functions,
        // which current Dart Sass reports as deprecated.
        quietDeps: true,
        silenceDeprecations: [
          "import",
          "global-builtin",
          "color-functions",
          "if-function",
        ],
      },
    },
  },
});
