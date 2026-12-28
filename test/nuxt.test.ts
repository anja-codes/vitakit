/**
 * The Nuxt module's setup, against a stand-in Nuxt: how content is loaded, and
 * how development reacts to edits and to component overrides.
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Nuxt } from '@nuxt/schema'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import vitakit from '../src/nuxt'
import { project } from './support/project'

const mocks = vi.hoisted(() => ({
  loadContent: vi.fn(async () => ({ pages: [{ route: '/research/' }], publications: {}, issues: [] })),
  addPrerenderRoutes: vi.fn(),
  addTemplate: vi.fn(),
  installModule: vi.fn(async (_module: unknown, _options: Record<string, any>) => {}),
  updateTemplates: vi.fn(async () => {}),
}))
vi.mock('../src/content', () => ({ loadContent: mocks.loadContent }))
vi.mock('@nuxt/kit', () => ({
  defineNuxtModule: (module: unknown) => module,
  createResolver: (url: string) => ({ resolve: (path: string) => resolve(dirname(fileURLToPath(url)), path) }),
  addComponentsDir: vi.fn(async () => {}),
  addImportsDir: vi.fn(),
  addPrerenderRoutes: mocks.addPrerenderRoutes,
  addTemplate: mocks.addTemplate,
  addTypeTemplate: vi.fn(),
  installModule: mocks.installModule,
  updateTemplates: mocks.updateTemplates,
}))
vi.mock('@nuxt/icon', () => ({ default: { name: '@nuxt/icon' } }))

const packagedDir = fileURLToPath(new URL('../src/runtime/components', import.meta.url))
type Component = { pascalName: string, filePath: string }
const packaged = (name = 'VitaDate'): Component => ({ pascalName: name, filePath: resolve(packagedDir, `${name}.vue`) })
const local = (filePath: string, pascalName = 'VitaDate'): Component => ({ pascalName, filePath })
const DATE = local('/project/app/components/VitaDate.vue')
const ENTRY = local('/project/app/components/VitaEntry.vue', 'VitaEntry')

/** Run the module's setup against a stand-in Nuxt that records hooks. */
async function setup({ rootDir = '/project', srcDir = '/project/app', dev = true, options = {} as Record<string, unknown>, icon = undefined as Record<string, unknown> | undefined } = {}) {
  const hooks = new Map<string, ((...args: unknown[]) => unknown)[]>()
  const restart = vi.fn()
  const emit = async (name: string, ...args: unknown[]) => {
    for (const handler of hooks.get(name) ?? []) await handler(...args)
  }
  const nuxt = {
    options: { rootDir, srcDir, dev, buildDir: '/project/.nuxt', app: { baseURL: '/sub/' }, alias: {}, css: [], build: { transpile: [] }, watch: [], runtimeConfig: { public: {} as Record<string, unknown> }, ...icon ? { icon } : {} },
    hook: (name: string, handler: (...args: unknown[]) => unknown) => hooks.set(name, [...hooks.get(name) ?? [], handler]),
    callHook: async (name: string) => name === 'restart' ? restart() : undefined,
  }
  await (vitakit as unknown as { setup: (options: object, nuxt: Nuxt) => Promise<void> }).setup({ katexCss: false, ...options }, nuxt as unknown as Nuxt)
  return {
    nuxt,
    hooks,
    restart,
    /** Nuxt's component scan, as the `components:extend` hook sees it. */
    scan: (...components: Component[]) => emit('components:extend', components),
    watch: (event: string, path: string) => emit('builder:watch', event, path),
    /** The layouts once Nuxt has assembled the app, starting from `layouts`. */
    layouts: async (layouts: Record<string, { name: string, file: string }> = {}) => {
      const app = { layouts }
      await emit('app:templates', app)
      return app.layouts
    },
  }
}

beforeEach(() => vi.clearAllMocks())

describe('loading content', () => {
  it('is strict and public-only for a build, and prerenders every page', async () => {
    const app = await setup({ dev: false })
    expect(mocks.loadContent).toHaveBeenCalledExactlyOnceWith('/project', { strict: true, baseURL: '/sub/', maxVisibility: 'public' })
    expect(mocks.addPrerenderRoutes).toHaveBeenCalledWith(['/research/'])
    expect([...app.hooks.keys()]).toEqual(['app:templates'])
    expect(app.nuxt.options.watch).toEqual([])
  })

  it('fails a build whose pages show a publication list that does not exist', async () => {
    const root = await project({ 'app/pages/index.vue': '<template>\n  <VitaPublications list="recnet" />\n</template>\n' })
    mocks.loadContent.mockResolvedValueOnce({ pages: [], publications: { recent: { count: 0, groups: [] } }, issues: [] } as never)
    await expect(setup({ rootDir: root, dev: false })).rejects.toThrow(/app\/pages\/index\.vue:2: no publication list "recnet"; the lists are recent/)
  })

  it('revalidates custom icons as SVG files appear and disappear, without restarting', async () => {
    const app = await setup()
    await app.watch('add', '../public/icons/group.svg')
    await app.watch('unlink', '/project/public/icons/group.SVG')
    await app.watch('change', '../public/icons/group.svg')
    await app.watch('add', '../public/photo.jpg')
    expect(mocks.updateTemplates).toHaveBeenCalledTimes(2)
    expect(mocks.loadContent).toHaveBeenCalledTimes(3)
    expect(app.restart).not.toHaveBeenCalled()
  })

  it('is lenient in development, and reloads in place when content/ or schemas/ change', async () => {
    const app = await setup()
    expect(mocks.loadContent).toHaveBeenLastCalledWith('/project', expect.objectContaining({ strict: false }))
    expect(app.nuxt.options.watch).toEqual(['../content', '../schemas', '../public'])

    await app.watch('change', '/project/content/talks.yml')
    await app.watch('add', '/project/schemas/outreach.ts')
    await app.watch('change', '/project/app/pages/index.vue')
    expect(mocks.loadContent).toHaveBeenCalledTimes(3)
    expect(mocks.updateTemplates).toHaveBeenCalledTimes(2)
    expect(app.restart).not.toHaveBeenCalled()
  })
})

describe('overriding a packaged component during development', () => {
  it('restarts Nuxt once when an override appears, without needing a watcher event', async () => {
    const app = await setup()
    await app.scan(packaged())
    await app.scan(DATE)
    await app.scan(DATE)
    expect(app.restart).toHaveBeenCalledOnce()
  })

  it('does not restart for the overrides that exist at startup', async () => {
    const app = await setup()
    await app.scan(DATE, ENTRY)
    await app.scan(ENTRY, DATE)
    await app.scan(ENTRY, DATE, local('/project/app/components/MyCard.vue', 'MyCard'))
    expect(app.restart).not.toHaveBeenCalled()
  })

  it.each([
    ['removed', [DATE], [packaged()]],
    ['moved', [DATE], [local('/project/ui/VitaDate.vue')]],
    ['several at once', [packaged(), packaged('VitaEntry')], [DATE, ENTRY]],
  ])('restarts once when overrides are %s', async (_change, before, after) => {
    const app = await setup()
    await app.scan(...before)
    await app.scan(...after)
    await app.scan(...before)
    expect(app.restart).toHaveBeenCalledOnce()
  })

  it.each([
    ['a different component in a Vita/ directory', local('/project/app/components/Other/VitaDate.vue', 'OtherVitaDate')],
    ['a Vita-prefixed component vitakit does not ship', local('/project/app/components/VitaNotPackaged.vue', 'VitaNotPackaged')],
    ['the packaged component itself', packaged()],
    ['a component from a dependency', local('/project/node_modules/other/VitaDate.vue')],
    ['a component outside the project', local('/project-other/VitaDate.vue')],
    ['a virtual component', local('virtual:VitaDate')],
  ])('ignores %s', async (_case, component) => {
    const app = await setup()
    await app.scan(packaged())
    await app.scan(packaged(), component)
    expect(app.restart).not.toHaveBeenCalled()
  })

  it.each([
    ['in the root', '/project', '/project/components/VitaDate.vue'],
    ['in srcDir', '/project/frontend', '/project/frontend/components/VitaDate.vue'],
    ['in srcDir outside the root', '/elsewhere/app', '/elsewhere/app/components/VitaDate.vue'],
    ['in a nested directory Nuxt resolved to the name', '/project/app', '/project/app/components/Vita/Date.vue'],
  ])('counts an override %s', async (_case, srcDir, filePath) => {
    const app = await setup({ srcDir })
    await app.scan(packaged())
    await app.scan(local(filePath))
    expect(app.restart).toHaveBeenCalledOnce()
  })
})

describe('the layout', () => {
  const PACKAGED = fileURLToPath(new URL('../src/runtime/layouts/classic.vue', import.meta.url))
  const OWN = { name: 'default', file: '/project/app/layouts/default.vue' }

  it('is the packaged "classic" one by default, next to the project\'s other layouts', async () => {
    const app = await setup({ dev: false })
    const blog = { name: 'blog', file: '/project/app/layouts/blog.vue' }
    expect(await app.layouts({ blog })).toEqual({ blog, default: { name: 'default', file: PACKAGED } })
  })

  it('is the project\'s own app/layouts/default.vue when there is one, in a build and while developing', async () => {
    const app = await setup()
    // Nuxt keeps the list between rebuilds: the packaged entry is there when the file appears.
    const layouts = await app.layouts()
    expect(layouts.default!.file).toBe(PACKAGED)
    expect(await app.layouts({ ...layouts })).toEqual({ default: { name: 'default', file: PACKAGED } })
    expect(await app.layouts({ default: OWN })).toEqual({ default: OWN })
    expect(await app.layouts({})).toEqual({ default: { name: 'default', file: PACKAGED } })
  })

  it('is the one vitakit.layout names, and a name that does not exist fails a build with the ones that do', async () => {
    const app = await setup({ dev: false, options: { layout: 'classic' } })
    expect((await app.layouts()).default!.file).toBe(PACKAGED)
    const invalid = await setup({ dev: false, options: { layout: 'clasic' } })
    expect(await invalid.layouts({ default: OWN })).toEqual({ default: OWN })
    await expect(invalid.layouts())
      .rejects.toThrow('nuxt.config.ts: vitakit.layout: there is no layout "clasic"; the layouts are "centered", "classic"')
  })

  it('is "classic" meanwhile when vitakit.layout names none while developing, and the banner says so, after content reloads too', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = await setup({ options: { layout: 'clasic' } })
    expect((await app.layouts()).default!.file).toBe(PACKAGED)

    const written = () => JSON.parse(mocks.addTemplate.mock.calls[0]![0].getContents().replace(/^export default /, '')) as { issues: unknown[] }
    const issue = { where: 'nuxt.config.ts', message: 'vitakit.layout: there is no layout "clasic"; the layouts are "centered", "classic". Until then, the site uses "classic".' }
    expect(written().issues).toEqual([issue])
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[vitakit] 1 problem(s):\n  nuxt.config.ts: vitakit.layout: there is no layout "clasic"'))

    await app.watch('change', '/project/content/talks.yml')
    expect(written().issues).toEqual([issue])
    await app.layouts({ default: OWN })
    expect(written().issues).toEqual([])
    await app.layouts({})
    expect(written().issues).toEqual([issue])
    error.mockRestore()
  })
})

describe('the icons', () => {
  const VITAKIT_ICONS = Object.keys(JSON.parse(readFileSync(new URL('../src/runtime/icons.json', import.meta.url), 'utf8')).icons).map(name => `vitakit:${name}`)

  it('are vitakit\'s own collection, bundled, and nothing is ever fetched', async () => {
    await setup({ dev: false })
    expect(mocks.installModule).toHaveBeenCalledOnce()
    const [module, options] = mocks.installModule.mock.calls[0]!
    expect(module).toEqual({ name: '@nuxt/icon' })
    expect(options).toMatchObject({ provider: 'none', fallbackToApi: false, serverBundle: false })
    expect(options.customCollections).toEqual([expect.objectContaining({ prefix: 'vitakit' })])
    expect(options.clientBundle.icons).toEqual(VITAKIT_ICONS)
    expect(VITAKIT_ICONS).toContain('vitakit:orcid')
  })

  it('keep a project\'s own icon settings, and add to its collections and bundle', async () => {
    const mine = { prefix: 'mine', icons: {} }
    await setup({ dev: false, icon: { provider: 'iconify', customCollections: [mine], clientBundle: { icons: ['mine:a'], scan: true } } })
    const options = mocks.installModule.mock.calls[0]![1]
    expect(options.provider).toBe('iconify')
    expect(options.customCollections).toEqual([mine, expect.objectContaining({ prefix: 'vitakit' })])
    expect(options.clientBundle).toEqual({ scan: true, icons: ['mine:a', ...VITAKIT_ICONS] })
  })
})

describe('the credit', () => {
  it('shows unless vitakit.credit is false', async () => {
    expect((await setup({ dev: false })).nuxt.options.runtimeConfig.public.vitakit).toEqual({ credit: true })
    expect((await setup({ dev: false, options: { credit: false } })).nuxt.options.runtimeConfig.public.vitakit).toEqual({ credit: false })
  })
})
