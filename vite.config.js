import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// SVGs loaded as images can ignore motion preferences. Generate a still
// source for each picture from the same artwork at build and dev time.
function stillPreviews() {
  return {
    name: 'still-previews',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/srcset="(\/images\/\w+\.svg)\?still"/g, (_, path) => {
          const svg = readFileSync(new URL('./public' + path, import.meta.url), 'utf8');
          const still = svg.replace(/<style>[\s\S]*?<\/style>/g, '');
          return 'srcset="data:image/svg+xml;base64,' + Buffer.from(still).toString('base64') + '"';
        });
      },
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [stillPreviews()],
  build: {
    outDir: 'dist',
  },
});
