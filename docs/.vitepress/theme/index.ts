import Layout from "./Layout.vue";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import TwoslashFloatingVue from "@shikijs/vitepress-twoslash/client";
import "@shikijs/vitepress-twoslash/style.css";
import "katex/dist/katex.min.css";
import './custom.css'
import { useSyncedCodeGroups } from "./sync-code-groups";

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.use(TwoslashFloatingVue);
  },
  setup() {
    useSyncedCodeGroups();
  },
} satisfies Theme;
