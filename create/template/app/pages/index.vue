<script setup lang="ts">
/**
 * The landing page: who you are, then the prose from
 * `content/pages/index.md`, then a few recent items: the list `recent` of
 * `content/publication-lists.yml`, and the newest talks.
 *
 * This file is yours — reorder it, delete parts, add your own markup.
 */
const profile = useProfile()
const page = usePage('/')
const talks = useSection('talks')
const publications = usePublicationList('recent')

useHead({
  title: profile.name,
  meta: [{ name: 'description', content: profile.summary }],
})
</script>

<template>
  <div>
    <!-- Portrait, name, title and email from content/profile.yml. Your links
         are in the footer; to show them here too: <VitaProfile><VitaSocials /></VitaProfile> -->
    <VitaProfile />

    <VitaMarkdown v-if="page" class="mt-8" :html="page.bodyHtml" />

    <section v-if="publications.count" class="mt-10">
      <h2 class="text-xl font-semibold">
        Recent publications
      </h2>
      <VitaPublications list="recent" class="mt-3" />
      <p class="mt-3 text-sm">
        <NuxtLink to="/publications/">
          All publications →
        </NuxtLink>
      </p>
    </section>

    <section v-if="talks.length" class="mt-10">
      <h2 class="text-xl font-semibold">
        Recent talks
      </h2>
      <VitaSection :entries="talks" :limit="3" class="mt-3" />
      <p class="mt-3 text-sm">
        <NuxtLink to="/cv/#talks">
          All talks →
        </NuxtLink>
      </p>
    </section>
  </div>
</template>
