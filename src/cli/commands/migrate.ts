import type { CommandSpec } from '../command'
import { finish } from '../finish'

export const migrate: CommandSpec = {
  name: 'migrate',
  summary: 'update a project written for an earlier vitakit',
  positionals: [],
  options: {
    'dry-run': { type: 'boolean', description: 'show what would be written, write nothing' },
    'yes': { type: 'boolean', description: 'ask nothing and write' },
  },
  project: true,
  help: run => `
Updates old settings and keeps the original CV design. If your profile has no
credit setting, proposes credit: true for the footer. Set credit: false in
content/profile.yml to opt out. Everything is shown before writing; what cannot be
changed safely is listed for you to do by hand. Running it again changes
nothing that is up to date.

  ${run.bin('vitakit', 'migrate --dry-run')}
  ${run.bin('vitakit', 'migrate')}

Then check the project: \`${run.bin('vitakit', 'validate')}\``,

  async run(context, { values }) {
    const { Workspace } = await import('../plan')
    const { migrateCvDesign, migrateFooterCredit, migratePublicationLists, migrateSectionComponents } = await import('../migrations')
    const ws = new Workspace(context.root)
    const notes = { before: [] as string[], after: [] as string[] }
    await migratePublicationLists(context.root, ws, notes)
    await migrateSectionComponents(context.root, ws, notes)
    await migrateFooterCredit(context.root, ws, notes)
    await migrateCvDesign(context.root, ws, notes)
    if (values['dry-run']) return finish(context, ws, values, { before: [...notes.before, ...notes.after] })
    notes.after.push(`Check the project: \`${context.run.bin('vitakit', 'validate')}\``)
    return finish(context, ws, values, notes)
  },
}
