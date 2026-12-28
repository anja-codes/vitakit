<script setup lang="ts">
/**
 * The layout "centered": the name in the middle of the header, the menu to its
 * left and the profile's links as icons to its right; the profile centred,
 * the portrait beside a large name; the footer centred, with vitakit's
 * credit; on small screens the menu, with the links, opens from the side.
 *
 * That first paragraph is what `vitakit theme` says of it. Used as the site's
 * default layout unless the project has its own `app/layouts/default.vue`;
 * `vitakit eject layout` writes this file there. Colours and widths come from
 * the theme's tokens only, so it fits any theme: the header is as wide as
 * `--container-wide`, the page as `--container-content`, as in `classic`.
 */
import { useCredit, useMobileMenu, useProfile } from '#imports'

const profile = useProfile()
const credit = useCredit()
// The menu on small screens: open, closed, and focus and scrolling around it.
const { menuOpen, menuButton, closeButton, openMenu, closeMenu } = useMobileMenu()
</script>

<template>
  <div class="vita-layout-centered">
    <!-- `inert` keeps the page behind the open menu from being focused or clicked. -->
    <div class="min-h-screen flex flex-col" :inert="menuOpen">
      <!-- Shows problems while developing; a build fails on them instead. -->
      <VitaIssues />

      <header class="vita-header border-b border-pale bg-header text-header-ink">
        <!-- Three columns: menu, name, links. The outer two share the space left,
             so the name stays in the middle whatever is beside it. -->
        <div class="mx-auto grid max-w-wide grid-cols-[1fr_auto_1fr] items-center gap-x-6 px-4 py-6">
          <!-- Desktop navigation -->
          <nav class="hidden gap-4 text-sm lg:flex" aria-label="Main">
            <NuxtLink
              v-for="item in profile.nav"
              :key="item.url"
              :to="item.url"
              class="text-header-ink no-underline hover:underline"
              active-class="font-semibold"
            >
              {{ item.label }}
            </NuxtLink>
          </nav>

          <!-- Mobile menu toggle -->
          <button
            ref="menuButton"
            type="button"
            class="-ml-2 justify-self-start rounded p-2 text-header-ink hover:bg-header-ink/10 lg:hidden"
            aria-controls="mobile-menu"
            :aria-expanded="menuOpen"
            @click="openMenu"
          >
            <span class="sr-only">Open menu</span>
            <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
            </svg>
          </button>

          <NuxtLink to="/" class="vita-site-name text-center text-header-ink no-underline">
            {{ profile.name }}
          </NuxtLink>

          <!-- The links; on small screens they are in the menu. -->
          <div class="hidden justify-end lg:flex">
            <VitaSocials />
          </div>
        </div>
      </header>

      <!-- The page as narrow as in classic, centred below the profile: lines
           of text stay short enough to read. Only the header is wide. -->
      <main class="mx-auto w-full max-w-content flex-1 px-4 py-10">
        <slot />
      </main>

      <footer class="border-t border-pale">
        <!-- One centred line: the name, the footer from content/profile.yml and
             vitakit's credit; on small screens one below the other. -->
        <div class="mx-auto flex max-w-wide flex-col items-center gap-6 px-4 py-6 text-center text-sm text-muted sm:flex-row sm:items-baseline sm:justify-center sm:gap-3">
          <p>&copy; {{ new Date().getFullYear() }} {{ profile.name }}</p>
          <template v-if="profile.footerHtml">
            <span class="hidden text-faint sm:inline" aria-hidden="true">|</span>
            <VitaMarkdown class="text-xs text-faint" :html="profile.footerHtml" />
          </template>
          <template v-if="credit">
            <span class="hidden text-faint sm:inline" aria-hidden="true">|</span>
            <VitaCredit class="text-xs text-faint" />
          </template>
        </div>
      </footer>
    </div>

    <!-- Mobile slide-over menu, from the left, where its button is -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-opacity duration-300 ease-out"
        enter-from-class="opacity-0"
        leave-active-class="transition-opacity duration-200 ease-in"
        leave-to-class="opacity-0"
      >
        <div
          v-if="menuOpen"
          class="fixed inset-0 z-40 bg-overlay lg:hidden"
          aria-hidden="true"
          @click="closeMenu"
        />
      </Transition>

      <Transition
        enter-active-class="transition-transform duration-300 ease-out"
        enter-from-class="-translate-x-full"
        leave-active-class="transition-transform duration-200 ease-in"
        leave-to-class="-translate-x-full"
      >
        <div
          v-if="menuOpen"
          id="mobile-menu"
          class="fixed inset-y-0 left-0 z-50 flex w-full max-w-xs flex-col overflow-y-auto bg-paper shadow-xl lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div class="flex items-center justify-between border-b border-pale px-4 py-6">
            <span class="vita-site-name">{{ profile.name }}</span>
            <button
              ref="closeButton"
              type="button"
              class="-mr-2 rounded p-2 text-muted hover:bg-paper-muted"
              @click="closeMenu"
            >
              <span class="sr-only">Close menu</span>
              <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav class="flex flex-col px-2 py-4" aria-label="Main">
            <NuxtLink
              v-for="item in profile.nav"
              :key="item.url"
              :to="item.url"
              class="rounded px-2 py-3 text-base no-underline hover:bg-paper-muted"
              active-class="font-semibold"
              @click="closeMenu"
            >
              {{ item.label }}
            </NuxtLink>
          </nav>

          <VitaSocials class="border-t border-pale px-4 py-5" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style>
/* Where things are on the page, in this layout; how they look is the theme's.
   The profile: the portrait, then the name beside it, larger than elsewhere,
   the two centred as a pair; the portrait a little larger on a wide screen;
   on a narrow screen one above the other, centred. Position and affiliation
   on a line each. */
.vita-layout-centered .vita-profile {
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.vita-layout-centered .vita-profile__title,
.vita-layout-centered .vita-profile__affiliation {
  display: block;
}
.vita-layout-centered .vita-profile__separator {
  display: none;
}
.vita-layout-centered .vita-profile .vita-socials {
  justify-content: center;
}

@media (min-width: 40rem) {
  .vita-layout-centered .vita-profile {
    flex-direction: row;
    justify-content: center;
    gap: 2.5rem;
    text-align: left;
  }
  .vita-layout-centered .vita-profile__name {
    font-size: 3rem;
    line-height: 1.1;
  }
  .vita-layout-centered .vita-profile .vita-socials {
    justify-content: flex-start;
  }
}

@media (min-width: 64rem) {
  .vita-layout-centered .vita-profile__avatar {
    width: 10rem;
    height: 10rem;
  }
}
</style>
