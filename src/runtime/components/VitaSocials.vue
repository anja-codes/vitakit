<script setup lang="ts">
/**
 * The profile's links as a row of icons: ORCID, GitHub, a blog. Each one is
 * named for screen readers and as a tooltip; the theme decides whether the
 * names show. `links` defaults to the profile's -- on the website, the public
 * ones, in the order of `content/profile.yml`.
 */
import { computed, useProfile } from '#imports'
import type { ProfileLink } from '@anja.codes/vitakit/shared'

const props = defineProps<{ links?: ProfileLink[] }>()
const profile = useProfile()
const items = computed(() => props.links ?? profile.links)

const isExternal = (url: string) => /^https?:\/\//.test(url)
</script>

<template>
  <ul v-if="items.length" class="vita-socials">
    <li v-for="item in items" :key="item.url">
      <a
        :href="item.url"
        :title="item.name"
        class="vita-socials__link"
        v-bind="isExternal(item.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {}"
      >
        <VitaIcon :icon="item.icon" />
        <span class="vita-socials__name">{{ item.name }}</span>
      </a>
    </li>
  </ul>
</template>
