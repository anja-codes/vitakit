<script setup lang="ts">
import { withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
</script>

<template>
  <DefaultTheme.Layout>
    <template #nav-bar-content-after>
      <!-- Leave the docs router for the standalone Nuxt site. -->
      <a class="live-preview" :href="withBase('/preview/')" target="_self">Live preview</a>
    </template>
  </DefaultTheme.Layout>
</template>

<style scoped>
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
