import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://parastoofalakaflaki.github.io',
  trailingSlash: 'never',
  build: { format: 'directory' },
});
