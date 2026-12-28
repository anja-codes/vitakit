<script setup lang="ts">
import { defaultLayout, defaultTheme, layouts, themes } from '#build/preview/designs'

// Only the demo ships all designs. Replace one stylesheet rather than
// layering overrides: the other theme must not leak rules into this one.
const theme = ref(defaultTheme)
const layout = ref(defaultLayout)
useHead(() => ({ style: [{ key: 'preview-theme', textContent: themes.get(theme.value) }] }))

// Keep the choice on full navigations too (e.g. links in Markdown).
onMounted(() => {
  try {
    const savedTheme = sessionStorage.getItem('vitakit:theme')
    const savedLayout = sessionStorage.getItem('vitakit:layout')
    if (savedTheme && themes.has(savedTheme)) theme.value = savedTheme
    if (savedLayout && layouts.has(savedLayout)) layout.value = savedLayout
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
  <component :is="layouts.get(layout)">
    <NuxtPage />
  </component>
  <ClientOnly>
    <DesignPicker v-model:theme="theme" v-model:layout="layout" />
  </ClientOnly>
</template>
