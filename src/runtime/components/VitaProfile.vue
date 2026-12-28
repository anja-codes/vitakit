<script setup lang="ts">
/**
 * Who you are, from `content/profile.yml`: the portrait, the name, the title
 * and affiliation, the email address. The links are not here: the layout shows
 * them (`VitaSocials`). Anything in the default slot goes below the email,
 * e.g. `<VitaSocials />` to show them here as well.
 */
import { useProfile } from '#imports'

const profile = useProfile()
</script>

<template>
  <header class="vita-profile">
    <img
      v-if="profile.avatar"
      :src="profile.avatar"
      alt=""
      width="128"
      height="128"
      class="vita-profile__avatar"
    >
    <div class="vita-profile__text">
      <h1 class="vita-profile__name">
        {{ profile.name }}
      </h1>
      <!-- One line, "position · affiliation"; each part its own element, so that
           a layout can set them on two lines (centered does). -->
      <p v-if="profile.title || profile.affiliation" class="vita-profile__role">
        <span v-if="profile.title" class="vita-profile__title">{{ profile.title }}</span>
        <span v-if="profile.title && profile.affiliation" class="vita-profile__separator"> · </span>
        <span v-if="profile.affiliation" class="vita-profile__affiliation">
          <a v-if="profile.affiliation.url" :href="profile.affiliation.url">{{ profile.affiliation.label }}</a>
          <template v-else>{{ profile.affiliation.label }}</template>
        </span>
      </p>
      <p v-if="profile.email" class="vita-profile__email">
        <a :href="`mailto:${profile.email}`">{{ profile.email }}</a>
      </p>
      <slot />
    </div>
  </header>
</template>
