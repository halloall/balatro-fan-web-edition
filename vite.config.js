import { defineConfig } from 'vite'

// GitHub Pages project sites live under /<repo>/. The workflow passes that
// path in PAGES_BASE_PATH; local and Freebuff builds use the root.
const pagesBase = process.env.PAGES_BASE_PATH
const base = pagesBase ? `${pagesBase.replace(/\/+$/, '')}/` : '/'

export default defineConfig({
  base,
})
