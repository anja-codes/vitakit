import { execFileSync } from "node:child_process";
import { cpSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sirv from "sirv";
import { slug } from "github-slugger";
import { defineConfig, type DefaultTheme } from "vitepress";
import { katex } from "@mdit/plugin-katex";
import { transformerTwoslash } from "@shikijs/vitepress-twoslash";

// Only the paired Pages build has another channel to switch to. On main,
// package.json still names the previous release, not the docs being read.
const dev = process.env.VITE_DOCS_CHANNEL === "dev";
const stable = process.env.VITE_DOCS_CHANNEL === "stable";
const { version } = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as { version: string };

const guide: DefaultTheme.SidebarItem[] = [
  {
    text: "Guide",
    items: [
      { text: "Concepts", link: "/guide/concepts" },
      { text: "How do I …?", link: "/guide/how-do-i" },
      { text: "Publishing", link: "/guide/publishing" },
      { text: "Privacy", link: "/guide/privacy" },
      { text: "Troubleshooting", link: "/guide/troubleshooting" },
    ],
  },
  {
    text: "Tutorial",
    items: [
      { text: "Overview", link: "/guide/tutorial/" },
      { text: "1. Create and run", link: "/guide/tutorial/create" },
      { text: "2. Make it yours", link: "/guide/tutorial/make-it-yours" },
      { text: "3. Your CV entries", link: "/guide/tutorial/entries" },
      { text: "4. Publications", link: "/guide/tutorial/publications" },
      { text: "5. A section of your own", link: "/guide/tutorial/own-section" },
      { text: "6. Showing more", link: "/guide/tutorial/showing-more" },
      { text: "7. The PDF", link: "/guide/tutorial/pdf" },
      { text: "8. Check and publish", link: "/guide/tutorial/publish" },
    ],
  },
];

const cli: DefaultTheme.SidebarItem[] = [
  {
    text: "Commands",
    items: [
      { text: "How it works", link: "/cli/" },
      { text: "status, explain, validate", link: "/cli/looking" },
      { text: "add", link: "/cli/add" },
      { text: "customize", link: "/cli/customize" },
      { text: "theme", link: "/cli/theme" },
      { text: "pdf, check, verify", link: "/cli/building" },
      { text: "eject", link: "/cli/eject" },
      { text: "Updating vitakit", link: "/cli/migrating" },
    ],
  },
];

const content: DefaultTheme.SidebarItem[] = [
  {
    text: "Content",
    items: [
      { text: "The content folder", link: "/content/" },
      { text: "Publications and lists", link: "/content/publications" },
      { text: "Field types", link: "/content/field-types" },
      { text: "Built-in sections", link: "/content/sections" },
      { text: "Profile and pages", link: "/content/profile-and-pages" },
      { text: "Schemas", link: "/content/schemas" },
    ],
  },
];

const website: DefaultTheme.SidebarItem[] = [
  {
    text: "Website",
    items: [
      { text: "Pages and routes", link: "/website/" },
      { text: "Placing sections", link: "/website/sections" },
      { text: "Customising entries", link: "/website/entries" },
      { text: "Styling", link: "/website/styling" },
      { text: "Publications", link: "/website/publications" },
      { text: "Components and composables", link: "/website/components" },
    ],
  },
];

const pdf: DefaultTheme.SidebarItem[] = [
  {
    text: "PDF",
    items: [
      { text: "Documents", link: "/pdf/" },
      { text: "Variants and prose", link: "/pdf/variants" },
      { text: "Templates", link: "/pdf/templates" },
      { text: "Styling", link: "/pdf/styling" },
      { text: "Bibliography", link: "/pdf/bibliography" },
      { text: "Building", link: "/pdf/building" },
    ],
  },
];

// A separate static Nuxt site, not a VitePress route. The links use
// target="_self" so the browser, not the docs router, handles navigation.
function buildPreview(base: string) {
  const cwd = fileURLToPath(new URL("../../examples/preview/", import.meta.url));
  const env = { ...process.env, NUXT_APP_BASE_URL: `${base}preview/` };
  execFileSync("pnpm", ["run", "generate"], { cwd, env, stdio: "inherit" });
  execFileSync("pnpm", ["exec", "vitakit", "verify"], { cwd, env, stdio: "inherit" });
  return join(cwd, ".output/public");
}

export default defineConfig({
  title: dev ? "vitakit (dev)" : "vitakit",
  description: "Structured CV data in, academic website and LaTeX CV out.",
  cleanUrls: true,
  buildEnd({ site, outDir }) {
    cpSync(buildPreview(site.base), join(outDir, "preview"), { recursive: true });
  },
  vite: {
    plugins: [{
      name: "vitakit-preview",
      configureServer(server) {
        const base = server.config.base;
        server.middlewares.use(`${base}preview`, sirv(buildPreview(base)));
      },
    }],
  },
  head: dev ? [["meta", { name: "robots", content: "noindex" }]] : [],
  // VitePress does not apply the site base to icons in the document head.
  transformHead({ siteData: { base } }) {
    return [
      ["link", { rel: "icon", href: `${base}favicon.ico`, sizes: "32x32" }],
      ["link", { rel: "icon", href: `${base}favicon.svg`, type: "image/svg+xml" }],
      ["link", { rel: "apple-touch-icon", href: `${base}apple-touch-icon.png` }],
    ];
  },
  sitemap: dev ? undefined : { hostname: "https://vitakit.anja.codes" },
  // docs/README.md is the folder index on GitHub; the site has its own home.
  srcExclude: ["README.md"],
  // same heading IDs as GitHub, so #anchors work in both places
  markdown: {
    anchor: { slugify: slug },
    codeTransformers: [transformerTwoslash()],
    config: (md) => {
      md.use(katex);
    },
  },
  themeConfig: {
    // The logo is the wordmark, so the text title would repeat it.
    logo: { light: "/logo/logo_black.svg", dark: "/logo/logo.svg", alt: "vitakit" },
    siteTitle: false,
    nav: [
      { text: "Guide", link: "/guide/tutorial/", activeMatch: "^/guide/" },
      { text: "CLI", link: "/cli/", activeMatch: "^/cli/" },
      { text: "Content", link: "/content/", activeMatch: "^/content/" },
      { text: "Website", link: "/website/", activeMatch: "^/website/" },
      { text: "PDF", link: "/pdf/", activeMatch: "^/pdf/" },
      {
        text: dev ? "dev" : `v${version}`,
        items: [
          // VitePress prefixes these with the current base. Leave its router
          // when crossing between independent sites, including /vitakit/dev/.
          ...(dev ? [{ text: `Stable (v${process.env.VITE_DOCS_STABLE})`, link: "/../", target: "_self" }] : []),
          ...(stable ? [{ text: "Development (main)", link: "/dev/", target: "_self" }] : []),
          { text: "Changelog", link: "/changelog" },
          { text: "Updating vitakit", link: "/cli/migrating" },
          { text: "Releases on GitHub", link: "https://github.com/anja-codes/vitakit/releases" },
        ],
      },
    ],
    sidebar: {
      "/guide/": guide,
      "/cli/": cli,
      "/content/": content,
      "/website/": website,
      "/pdf/": pdf,
    },
    outline: [2, 3],
    search: { provider: "local" },
    socialLinks: [
      { icon: "github", link: "https://github.com/anja-codes/vitakit" },
    ],
  },
});
