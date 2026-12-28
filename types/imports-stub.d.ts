/**
 * Local typecheck stub for Nuxt's `#imports`, so `pnpm typecheck` can resolve
 * it inside `src/runtime/composables/`. In a project, Nuxt provides the real
 * module. Only what the composables use; not shipped (see `files` in
 * package.json).
 */
declare module '#imports' {
  export { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  export function useRoute(): { fullPath: string, path: string }
  export function useRuntimeConfig(): { public: Record<string, unknown> }
}
