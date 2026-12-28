<script setup lang="ts">
import { themes, layouts } from '#build/preview/designs'

const diagrams = new Map(Object.entries({
  classic: 'M6 5h14v2H6zM38 5h18v2H38zM6 12h24v4H6z',
  centered: 'M6 5h10v2H6zM24 5h14v2H24zM46 5h10v2H46zM19 12h24v4H19z',
}))

// Let the browser resolve var(), color-mix() and Tailwind's palette locally,
// without applying any of the inactive themes to the page.
function swatch(css: string) {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  const tokens: Record<string, string> = {}
  function collect(rules: CSSRuleList) {
    for (const rule of rules) {
      if ('cssRules' in rule && rule.cssRules instanceof CSSRuleList) collect(rule.cssRules)
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(':root')) {
        for (const key of rule.style) {
          if (key.startsWith('--')) tokens[key] = rule.style.getPropertyValue(key)
        }
      }
    }
  }
  collect(sheet.cssRules)
  return tokens
}
const layoutNames = Array.from(layouts.keys())
const palettes = Array.from(themes, ([name, css]) => ({ name, tokens: swatch(css) }))

const theme = defineModel<string>('theme', { required: true })
const layout = defineModel<string>('layout', { required: true })
const base = useRuntimeConfig().app.baseURL
const docs = base.endsWith('/preview/') ? base.slice(0, -'preview/'.length) : 'https://vitakit.anja.codes/'
const command = computed(() => `npx vitakit theme use ${theme.value} --layout ${layout.value}`)
const status = ref('')
watch(command, () => { status.value = '' })

async function copy() {
  try {
    await navigator.clipboard.writeText(command.value)
    status.value = 'Copied!'
  } catch {
    status.value = 'Select the command above to copy it.'
  }
}
</script>

<template>
  <aside aria-label="Vitakit live preview" class="preview">
    <div class="dock">
      <a :href="docs" aria-label="Back to vitakit documentation">← vitakit</a>
      <button popovertarget="designs">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M2 7h5m6 0h9M2 17h10m6 0h4" />
          <circle cx="10" cy="7" r="3" /><circle cx="15" cy="17" r="3" />
        </svg>
        Try designs
      </button>
    </div>
    <div id="designs" popover class="panel" @toggle="status = ''">
      <div class="top">
        <strong>Live preview</strong>
        <button popovertarget="designs" popovertargetaction="hide" aria-label="Close preview controls">×</button>
      </div>
      <fieldset>
        <legend>Theme</legend>
        <label v-for="{ name, tokens } in palettes" :key="name">
          <input v-model="theme" type="radio" name="theme" :value="name">
          <span class="palette" :style="tokens" aria-hidden="true" />
          {{ name }}
        </label>
      </fieldset>
      <fieldset>
        <legend>Layout</legend>
        <label v-for="name in layoutNames" :key="name">
          <input v-model="layout" type="radio" name="layout" :value="name">
          <svg width="62" height="32" viewBox="0 0 62 32" aria-hidden="true" fill="currentColor">
            <rect x="1" y="1" width="60" height="30" rx="3" fill="none" stroke="currentColor" opacity=".55" />
            <path :d="diagrams.get(name) ?? 'M6 6h50v2H6zM6 12h18v4H6z'" />
            <path d="M6 20h50v2H6zM6 25h34v2H6z" opacity=".45" />
          </svg>
          {{ name }}
        </label>
      </fieldset>
      <details>
        <summary>Use this design on my site</summary>
        <p>Run this in your project folder:</p>
        <code>{{ command }}</code>
        <p>If your PDF palette matches your current theme, it changes too.</p>
        <div class="actions">
          <button @click="copy">Copy command</button>
          <a :href="`${docs}website/styling`">Edit files instead →</a>
        </div>
        <span role="status">{{ status }}</span>
      </details>
    </div>
  </aside>
</template>

<style scoped>
/* The controls belong to the docs, not to the site being tried out. */
.preview {
  --edge: max(16px, env(safe-area-inset-bottom));
  height: calc(60px + var(--edge));
  font: 500 14px/1.45 system-ui, sans-serif;
  color: #342923;
}
:global(body:has(#mobile-menu) .preview) { visibility: hidden; }
.dock, .panel {
  position: fixed;
  inset: auto 16px var(--edge) auto;
  margin: 0;
  border: 1px solid #e5dcd5;
  border-radius: 18px;
  background: #fffdfa;
  font: inherit;
  color: inherit;
  box-shadow: 0 8px 36px #34292322, 0 2px 6px #34292312;
}
.dock {
  z-index: 30;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 99px;
}
.dock a, .dock button { padding: 11px 16px; font-weight: 650; text-decoration: none; }
.dock a { color: inherit; }
.dock a:hover { color: #a14721; }
.dock button, .actions button {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 99px;
  background: #b45229;
  color: white;
}
.dock button:hover, .actions button:hover { background: #913f1e; }
.panel {
  bottom: calc(var(--edge) + 62px);
  width: min(292px, 100vw - 32px);
  max-height: calc(100dvh - var(--edge) - 78px);
  padding: 16px;
  overflow: auto;
}
.top, .actions { display: flex; align-items: center; justify-content: space-between; }
.top { font-size: 17px; }
.top button { width: 36px; margin: -6px -6px -6px 0; font-size: 24px; color: #61554e; }
fieldset { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 14px 0; }
legend { margin-bottom: 6px; color: #61554e; font-size: 13px; }
label {
  position: relative;
  display: grid;
  place-items: center;
  gap: 6px;
  padding: 9px;
  border-radius: 10px;
  border: 1px solid #dcd1c8;
  overflow-wrap: anywhere;
  text-transform: capitalize;
  cursor: pointer;
}
input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
label:hover { background: #f7f1eb; }
label:has(:checked) { color: #913f1e; background: #fff2e9; border-color: #b45229; box-shadow: inset 0 0 0 1px #b45229; }
label:has(:focus-visible) { outline: 2px solid #342923; outline-offset: 2px; }
.palette {
  width: 60px;
  height: 20px;
  border-radius: 99px;
  box-shadow: inset 0 0 0 1px #34292326;
  background: linear-gradient(90deg, var(--color-ink) 33%, var(--color-primary) 33% 67%, var(--color-paper) 67%);
}
details { border-top: 1px solid #e5dcd5; padding-top: 12px; font-size: 12px; }
summary { font-size: 14px; cursor: pointer; }
details p { margin: 10px 0 5px; }
code { display: block; padding: 9px; border-radius: 8px; background: #f7f1eb; user-select: all; text-wrap: balance; }
.actions { margin-top: 8px; }
.actions a { color: #913f1e; }
.actions button { padding: 8px 12px; }
@media (max-width: 600px) {
  .panel { width: calc(100vw - 32px); }
  label { padding: 8px; display: flex; justify-content: center; font-size: 13px; }
  label svg, .palette { width: 32px; height: 18px; }
}
</style>
