import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://parastooaflaki.github.io',
  trailingSlash: 'never',
  build: { format: 'directory' },
});
