<script setup lang="ts">
/**
 * The layout "classic": the name and the menu in a header, the page below,
 * a footer with the profile's links as icons; on small screens the menu opens
 * from the side.
 *
 * That first paragraph is what `vitakit theme` says of it. Used as the site's
 * default layout unless the project has its own
 * `app/layouts/default.vue`; `vitakit eject layout` writes this file there.
 * Colours and widths come from the theme's tokens only, so it fits any theme.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, useProfile, useRoute, watch } from '#imports'

const profile = useProfile()
const route = useRoute()

// Mobile menu (below the `lg` breakpoint, i.e. md and smaller screens).
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

function openMenu() {
  menuOpen.value = true
}

function closeMenu() {
  menuOpen.value = false
}

// Close after navigating, so the new page is visible.
watch(() => route.fullPath, closeMenu)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMenu()
}

// Lock page scrolling while the menu is open, and move focus into the
// panel (and back to the toggle when it closes).
watch(menuOpen, async (open) => {
  if (!import.meta.client) return
  const root = document.documentElement
  if (open) {
    // Keep the layout from shifting when the scrollbar disappears.
    const scrollbar = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbar > 0) root.style.paddingRight = `${scrollbar}px`
    document.addEventListener('keydown', onKeydown)
    await nextTick()
    closeButton.value?.focus()
  } else {
    unlockPage()
    menuButton.value?.focus()
  }
})

function unlockPage() {
  const root = document.documentElement
  root.style.overflow = ''
  root.style.paddingRight = ''
  document.removeEventListener('keydown', onKeydown)
}

// Close the menu if the window grows past the mobile breakpoint.
let desktopQuery: MediaQueryList | undefined
function onBreakpointChange(event: MediaQueryListEvent) {
  if (event.matches) closeMenu()
}

onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 64rem)')
  desktopQuery.addEventListener('change', onBreakpointChange)
})

onBeforeUnmount(() => {
  desktopQuery?.removeEventListener('change', onBreakpointChange)
  unlockPage()
})
</script>

<template>
  <div>
    <!-- `inert` keeps the page behind the open menu from being focused or clicked. -->
    <div class="min-h-screen flex flex-col" :inert="menuOpen">
      <!-- Shows problems while developing; a build fails on them instead. -->
      <VitaIssues />

      <header class="border-b border-pale bg-header text-header-ink">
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
        <div class="mx-auto flex max-w-content flex-wrap items-center justify-center gap-x-6 gap-y-3 px-4 py-6 text-center text-sm text-muted sm:justify-start sm:text-left">
          <p>&copy; {{ new Date().getFullYear() }} {{ profile.name }}</p>
          <VitaSocials class="justify-center sm:justify-start" />
          <VitaMarkdown class="text-xs text-faint sm:ml-auto" :html="profile.footerHtml" />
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
