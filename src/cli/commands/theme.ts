import { CommandError, UsageError, type CommandSpec } from '../command'
import { table } from '../io'

export const theme: CommandSpec = {
  name: 'theme',
  summary: 'the themes and layouts there are, and switching between them',
  positionals: [{ name: 'action' }, { name: 'name' }],
  usage: run => [
    run.bin('vitakit', 'theme'),
    run.bin('vitakit', 'theme use <name> [--layout <name>]'),
    run.bin('vitakit', 'theme use --layout <name>'),
  ],
  options: {
    'layout': { type: 'string', value: '<name>', description: 'use this layout' },
    'force': { type: 'boolean', description: 'replace the import of your ejected theme; the copy stays' },
    'dry-run': { type: 'boolean', description: 'show what would be written, write nothing' },
    'yes': { type: 'boolean', description: 'do not ask for confirmation' },
  },
  json: true,
  project: true,
  help: run => `
A theme is how the site looks: colours, fonts, the styles of vitakit's classes.
A layout is where things are: header, menu, footer. Any theme works with any
layout. Without arguments, lists both and marks the ones the site uses.

  ${run.bin('vitakit', 'theme')}
  ${run.bin('vitakit', 'theme use tundra')}              the import in main.css
  ${run.bin('vitakit', 'theme use --layout classic')}    vitakit.layout in nuxt.config.ts

Your changes below the theme's import in main.css stay, and keep working with
every theme. While \`${run.script('dev')}\` runs, saving either file is enough.
The PDF's palette of the same name, \\vitapalette in cv-tex/preamble.tex,
changes with the theme while it matches the site's.`,

  async run(context, { positionals, values }) {
    const { io, style, root, json } = context
    const design = await import('../../design')
    const [action, name] = positionals
    const layoutName = typeof values.layout === 'string' ? values.layout : undefined

    if (action === undefined) {
      if (layoutName !== undefined) throw new UsageError('--layout goes with `use`: `theme use --layout <name>`', 'theme')
      const [themes, layouts, current] = await Promise.all([design.themeChoices(), design.layoutChoices(), Promise.all([design.themeOf(root), design.layoutOf(root)])])
      const [usedTheme, usedLayout] = current
      if (json) {
        io.out(`${JSON.stringify({ themes, layouts, theme: usedTheme, layout: usedLayout }, null, 2)}\n`)
        return 0
      }
      const mark = (used: boolean) => used ? style.green('●') : ' '
      const lines = [
        style.bold('Themes'),
        table(themes.map(choice => [mark(usedTheme.kind === 'packaged' && usedTheme.name === choice.name), choice.name, style.dim(choice.description)]), ''),
        usedTheme.kind === 'packaged' ? '' : `  The site uses ${design.describeTheme(usedTheme)}.`,
        '',
        style.bold('Layouts'),
        table(layouts.map(choice => [mark(usedLayout.kind === 'packaged' && usedLayout.name === choice.name), choice.name, style.dim(choice.description)]), ''),
        usedLayout.kind === 'packaged' ? '' : `  The site uses ${design.describeLayout(usedLayout)}.`,
        '',
        `Switch with \`${context.run.bin('vitakit', 'theme use <name>')}\` or \`${context.run.bin('vitakit', 'theme use --layout <name>')}\`.`,
      ]
      io.out(`${lines.filter((line, index) => line !== '' || lines[index - 1] !== '').join('\n')}\n`)
      return 0
    }

    if (action !== 'use') throw new UsageError(`unknown action "${action}"; did you mean \`theme use ${action}\`?`, 'theme')
    if (name === undefined && layoutName === undefined) throw new UsageError('which theme, or which layout? `theme use <name>` or `theme use --layout <name>`', 'theme')

    const { Workspace } = await import('../plan')
    const { finish } = await import('../finish')
    const { resolveAsset } = await import('../../assets')
    const { layoutNames, themeNames, THEME_IMPORT_PREFIX } = await import('../../layouts')
    const ws = new Workspace(root)
    const notes = { before: [] as string[], after: [] as string[] }

    if (name !== undefined) {
      const available = await themeNames(resolveAsset('themes'))
      if (!available.includes(name)) throw new CommandError(`there is no theme "${name}"; the themes are ${available.map(other => `"${other}"`).join(', ')}`)
      const current = await design.themeOf(root)
      if (current.kind === 'missing') throw new CommandError(`there is no ${design.STYLESHEET} to import a theme in`)
      if (current.kind === 'own') {
        throw new CommandError(`${design.STYLESHEET} imports no vitakit theme: its styles are your own. `
          + `To use "${name}", replace them with @import "${THEME_IMPORT_PREFIX}${name}.css"; after @import "tailwindcss";`)
      }
      if (current.kind === 'ejected' && values.force !== true) {
        throw new CommandError(`${design.STYLESHEET} imports your own theme, ${design.EJECTED_THEME}, from \`eject theme\`. `
          + `--force imports vitakit's "${name}" instead; ${design.EJECTED_THEME} stays, for you to compare or delete.`)
      }
      if (current.kind === 'packaged' && current.name === name) notes.before.push(`The site uses the theme "${name}" already.`)
      else {
        const stylesheet = (await ws.read(design.STYLESHEET))!
        const from = current.kind === 'packaged' ? `${THEME_IMPORT_PREFIX}${current.name}.css` : design.EJECTED_IMPORT
        const after = design.importingTheme(stylesheet, from, name)!
        await ws.edit(design.STYLESHEET, after, `imports the theme "${name}"`)
        if (current.kind === 'ejected') notes.after.push(`${design.EJECTED_THEME} is no longer imported; delete it once you have what you need from it.`)
        // The PDF's palette of the same name follows, while it followed the site.
        const preamble = await ws.read(design.PREAMBLE)
        if (preamble !== undefined) {
          const following = current.kind === 'packaged' ? design.choosingPalette(preamble, current.name, name) : undefined
          if (following !== undefined) await ws.edit(design.PREAMBLE, following, `gives the PDF the colours of "${name}"`)
          else if (!design.pdfPalettes(preamble).some(palette => palette.name === name)) {
            notes.after.push(`The PDF keeps its own colours. For those of "${name}", put \\vitapalette{${name}} in ${design.PREAMBLE}, after any \\vitadesign.`)
          }
        }
      }
    }

    if (layoutName !== undefined) {
      const available = await layoutNames(resolveAsset('runtime/layouts'))
      if (!available.includes(layoutName)) throw new CommandError(`there is no layout "${layoutName}"; the layouts are ${available.map(other => `"${other}"`).join(', ')}`)
      const configured = await design.configuredLayout(root)
      const file = (configured.ok && configured.file) || 'nuxt.config.ts'
      if (configured.ok && configured.value === layoutName) notes.before.push(`${file} sets the layout "${layoutName}" already.`)
      else {
        const { setNuxtConfigOption } = await import('../../edit/typescript')
        const source = await ws.read(file)
        if (source === undefined) throw new CommandError(`there is no ${file} to set the layout in`)
        const edited = setNuxtConfigOption(source, 'vitakit', 'layout', layoutName)
        if (edited.ok) await ws.edit(file, edited.value, `uses the layout "${layoutName}"`)
        else ws.paste(file, `vitakit: { layout: '${layoutName}' },`, `cannot be changed safely (${edited.reason}); in defineNuxtConfig({ ... }), set:`)
      }
      if (ws.exists(design.LOCAL_LAYOUT)) {
        notes.after.push(`${design.LOCAL_LAYOUT} is your own layout, and wins over vitakit's: move it away to see "${layoutName}".`)
      }
    }

    notes.after.push(`See it: \`${context.run.script('dev')}\`; \`${context.run.bin('vitakit', 'status')}\` names the theme and layout in use.`)
    return finish(context, ws, values, notes)
  },
}
