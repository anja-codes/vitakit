/**
 * Whether vitakit's credit shows in the footer: `vitakit: { credit: false }` in
 * nuxt.config.ts turns it off. A layout uses it to leave out what goes with
 * the credit, such as a separator before it.
 */
import { useRuntimeConfig } from '#imports'

export function useCredit(): boolean {
  return (useRuntimeConfig().public.vitakit as { credit?: boolean } | undefined)?.credit !== false
}
