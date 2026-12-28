<script setup lang="ts">
/**
 * One icon, in the colour of the text around it, 1em in size: one of vitakit's
 * (`{ name: 'github' }`), bundled with the site and never fetched, or an SVG of
 * the project's (`{ src: '/icons/sky.svg' }`), drawn as a mask so that it is
 * coloured the same way.
 */
import NuxtIcon from '@nuxt/icon/runtime/components/index.js'

defineProps<{ icon: { name: string } | { src: string } }>()
</script>

<template>
  <NuxtIcon v-if="'name' in icon" :name="`vitakit:${icon.name}`" mode="svg" class="vita-icon" />
  <span
    v-else
    class="vita-icon vita-icon--file"
    :style="{ '--vita-icon': `url(${JSON.stringify(icon.src)})` }"
    aria-hidden="true"
  />
</template>
