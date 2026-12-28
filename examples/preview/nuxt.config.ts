import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-09-06',
  devtools: { enabled: false },
  // Nuxt would otherwise inline both themes at once in the rendered HTML.
  features: { inlineStyles: false },
  modules: ['@anja.codes/vitakit/nuxt'],
  // Render exactly the pages new users get, with a different dataset and shell.
  dir: { pages: '../../scaffolded/app/pages' },
  vite: { plugins: [tailwindcss()] },
  app: { head: {
    htmlAttrs: { lang: 'en' },
    meta: [{ name: 'robots', content: 'noindex' }],
    titleTemplate: '%s · vitakit preview',
  } },
  nitro: { prerender: { failOnError: true, crawlLinks: false } },
})
