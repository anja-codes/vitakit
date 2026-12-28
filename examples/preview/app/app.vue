<script setup lang="ts">
import Classic from '@anja.codes/vitakit/runtime/layouts/classic.vue'
import Centered from '@anja.codes/vitakit/runtime/layouts/centered.vue'
import basic from './assets/basic.css?inline'
import tundra from './assets/tundra.css?inline'

// Only the demo ships both designs. Replace one stylesheet rather than
// layering overrides: the other theme must not leak rules into this one.
const theme = ref('basic')
const layout = ref('classic')
useHead(() => ({ style: [{ key: 'preview-theme', textContent: theme.value === 'basic' ? basic : tundra }] }))

// Keep the choice on full navigations too (e.g. links in Markdown).
onMounted(() => {
  try {
    if (sessionStorage.getItem('vitakit:theme') === 'tundra') theme.value = 'tundra'
    if (sessionStorage.getItem('vitakit:layout') === 'centered') layout.value = 'centered'
  } catch { /* Storage is optional. */ }
})
watch([theme, layout], ([nextTheme, nextLayout]) => {
  try {
    sessionStorage.setItem('vitakit:theme', nextTheme)
    sessionStorage.setItem('vitakit:layout', nextLayout)
  } catch { /* Storage is optional. */ }
})
</script>

<template>
  <component :is="layout === 'classic' ? Classic : Centered">
    <NuxtPage />
  </component>
  <ClientOnly>
    <DesignPicker v-model:theme="theme" v-model:layout="layout" />
  </ClientOnly>
</template>
