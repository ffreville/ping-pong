// @ts-check
import { defineConfig } from 'astro/config';

// Site publié sur GitHub Pages : https://ffreville.github.io/ping-pong/
export default defineConfig({
  site: 'https://ffreville.github.io',
  base: '/ping-pong',
  trailingSlash: 'always',
});
