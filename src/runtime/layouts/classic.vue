<script setup lang="ts">
/**
 * The layout "classic": the name and the menu in a header, the page below,
 * a footer with the profile's links as icons and vitakit's credit; on small
 * screens the menu opens from the side.
 *
 * That first paragraph is what `vitakit theme` says of it. Used as the site's
 * default layout unless the project has its own
 * `app/layouts/default.vue`; `vitakit eject layout` writes this file there.
 * Colours and widths come from the theme's tokens only, so it fits any theme.
 */
import { useMobileMenu, useProfile } from '#imports'

const profile = useProfile()
// The menu on small screens: open, closed, and focus and scrolling around it.
const { menuOpen, menuButton, closeButton, openMenu, closeMenu } = useMobileMenu()
</script>

<template>
  <div class="vita-layout-classic">
    <!-- `inert` keeps the page behind the open menu from being focused or clicked. -->
    <div class="min-h-screen flex flex-col" :inert="menuOpen">
      <!-- Shows problems while developing; a build fails on them instead. -->
      <VitaIssues />

      <header class="vita-header border-b border-pale bg-header text-header-ink">
        <div class="mx-auto flex max-w-content items-center gap-x-6 px-4 py-6">
          <NuxtLink to="/" class="vita-site-name text-header-ink no-underline">
            {{ profile.name }}
          </NuxtLink>

          <!-- Desktop navigation -->
          <nav class="ml-auto hidden gap-4 text-sm lg:flex" aria-label="Main">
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
            class="-mr-2 ml-auto rounded p-2 text-header-ink hover:bg-header-ink/10 lg:hidden"
            aria-controls="mobile-menu"
            :aria-expanded="menuOpen"
            @click="openMenu"
          >
            <span class="sr-only">Open menu</span>
            <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
            </svg>
          </button>
        </div>
      </header>

      <main class="mx-auto w-full max-w-content flex-1 px-4 py-10">
        <slot />
      </main>

      <footer class="border-t border-pale">
        <!-- Centred on small screens; on wider ones, the credit goes to the right. -->
        <!-- Rows apart enough for the fox of vitakit's credit to leap into. -->
        <div class="mx-auto flex max-w-content flex-wrap items-center justify-center gap-x-6 gap-y-5 px-4 py-6 text-center text-sm text-muted sm:justify-start sm:text-left">
          <p>&copy; {{ new Date().getFullYear() }} {{ profile.name }}</p>
          <VitaSocials class="justify-center sm:justify-start" />
          <!-- Your footer from content/profile.yml, and vitakit's credit. -->
          <div v-if="profile.footerHtml || profile.credit" class="flex flex-wrap items-end justify-center gap-x-4 gap-y-2 text-xs text-faint sm:ml-auto">
            <VitaMarkdown v-if="profile.footerHtml" :html="profile.footerHtml" />
            <VitaCredit />
          </div>
        </div>
      </footer>
    </div>

    <!-- Mobile slide-over menu -->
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
        enter-from-class="translate-x-full"
        leave-active-class="transition-transform duration-200 ease-in"
        leave-to-class="translate-x-full"
      >
        <div
          v-if="menuOpen"
          id="mobile-menu"
          class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xs flex-col overflow-y-auto bg-paper shadow-xl lg:hidden"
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
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
