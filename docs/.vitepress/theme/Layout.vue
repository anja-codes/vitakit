<script setup lang="ts">
import { withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

const dev = import.meta.env.VITE_DOCS_CHANNEL === 'dev'
const stableVersion = import.meta.env.VITE_DOCS_STABLE
</script>

<template>
  <DefaultTheme.Layout>
    <template v-if="dev" #layout-top>
      <div class="dev-notice">
        Unreleased documentation <span aria-hidden="true">·</span>
        <a :href="withBase('/../')" target="_self">Stable v{{ stableVersion }}</a>
      </div>
    </template>
    <template #nav-bar-content-after>
      <!-- Leave the docs router for the standalone Nuxt site. -->
      <a class="live-preview" :href="withBase('/preview/')" target="_self">Live preview</a>
    </template>
  </DefaultTheme.Layout>
</template>

<style scoped>
/* The default theme uses this offset for the nav, sidebar and page. */
:global(html:has(.dev-notice)) { --vp-layout-top-height: 32px; }
.dev-notice {
  position: fixed;
  inset: 0 0 auto;
  z-index: var(--vp-z-index-nav);
  background: var(--vp-c-brand-3);
  color: white;
  display: flex;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
  line-height: 32px;
}
.dev-notice a { text-decoration: underline; font-weight: 600; }
.live-preview {
  margin-left: 20px;
  padding: 0 16px;
  border-radius: 99px;
  background: var(--vp-c-brand-3);
  color: white;
  font-size: 14px;
  font-weight: 600;
  line-height: 36px;
}
.live-preview:hover { background: var(--vp-c-brand-1); color: var(--vp-c-bg); }
@media (max-width: 1099px) {
  .live-preview { margin-left: 4px; padding: 0 12px; font-size: 13px; }
}
</style>
