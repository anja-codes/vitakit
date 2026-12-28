/**
 * The menu a layout opens on small screens (below Tailwind's `lg`): open and
 * closed, and everything around it -- closed after navigating, on Escape and
 * when the window grows past `lg`; page scrolling locked while it is open,
 * without the page shifting; focus moved into it and back to its button.
 *
 * The layout binds `menuButton` and `closeButton` as template refs, and
 * renders the panel while `menuOpen`.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, useRoute, watch } from '#imports'

export function useMobileMenu() {
  const route = useRoute()
  const menuOpen = ref(false)
  const menuButton = ref<HTMLButtonElement | null>(null)
  const closeButton = ref<HTMLButtonElement | null>(null)

  const openMenu = () => { menuOpen.value = true }
  const closeMenu = () => { menuOpen.value = false }

  // Close after navigating, so the new page is visible.
  watch(() => route.fullPath, closeMenu)

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') closeMenu()
  }

  function unlockPage() {
    const root = document.documentElement
    root.style.overflow = ''
    root.style.paddingRight = ''
    document.removeEventListener('keydown', onKeydown)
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
      // After the page behind is no longer `inert`, which takes a render: an
      // element in an inert part cannot take focus.
      await nextTick()
      menuButton.value?.focus()
    }
  })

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

  return { menuOpen, menuButton, closeButton, openMenu, closeMenu }
}
