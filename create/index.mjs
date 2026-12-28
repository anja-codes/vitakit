#!/usr/bin/env node
/**
 * pnpm create @anja.codes/vitakit [directory] [--theme <name>] [--layout <name>]
 * npm create @anja.codes/vitakit [directory] [--theme <name>] [--layout <name>]
 *
 * Copies the template, substitutes the few things that are personal, picks a
 * deployment workflow, and writes the project for the package manager that ran
 * it. Deliberately the *only* scaffolding step vitakit has:
 * everything afterwards is editing files in a repository you own.
 */
import { readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { chooseOne, detectPackageManager, LAYOUTS, scaffold, THEMES } from './scaffold.mjs'
import { chooseDeployment, deploymentHelp, deploymentInstructions } from './deployments.mjs'

function slugify(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-site'
}

async function main() {
  const packageManager = detectPackageManager(process.env.npm_config_user_agent)
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      'help': { type: 'boolean', short: 'h' },
      'deployment-help': { type: 'boolean' },
      'theme': { type: 'string' },
      'layout': { type: 'string' },
    },
  })
  if (values.help) {
    console.log(`Usage: ${packageManager} create @anja.codes/vitakit [directory] [options]\n\n  --theme <name>     How the site looks: ${THEMES.join(', ')} (default ${THEMES[0]})\n  --layout <name>    Where things are: ${LAYOUTS.join(', ')} (default ${LAYOUTS[0]})\n  --help, -h         Show this help without creating a project\n  --deployment-help  Explain deployment targets without creating a project\n\nThemes and layouts: https://vitakit.anja.codes/website/styling#themes\n`)
    console.log(deploymentHelp())
    return
  }
  if (values['deployment-help']) {
    console.log(deploymentHelp())
    return
  }
  for (const [option, value, names] of [['theme', values.theme, THEMES], ['layout', values.layout, LAYOUTS]]) {
    if (value !== undefined && !names.includes(value)) throw new Error(`there is no ${option} "${value}"; the ${option}s are ${names.join(', ')}`)
  }

  const [directoryArgument] = positionals
  const interactive = process.stdin.isTTY && !process.env.VITAKIT_CREATE_DEFAULTS

  const answers = {
    name: 'Your Name',
    title: 'Postdoctoral Researcher',
    affiliation: 'Department of Mathematics, University of Graz',
    email: 'you@example.org',
    deployment: 'github-pages',
    theme: values.theme ?? THEMES[0],
    layout: values.layout ?? LAYOUTS[0],
    packageManager,
  }

  let directory = directoryArgument

  if (interactive) {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const ask = async (question, fallback) => {
      const answer = (await rl.question(`${question} (${fallback}) `)).trim()
      return answer || fallback
    }

    console.log('\nvitakit — a website and a LaTeX CV from one set of files.\n')
    answers.name = await ask('Your name:', answers.name)
    answers.title = await ask('Your position:', answers.title)
    answers.affiliation = await ask('Affiliation:', answers.affiliation)
    answers.email = await ask('Email:', answers.email)
    directory ??= await ask('Directory:', slugify(answers.name))
    // A theme can be changed any time later (`vitakit theme use`), so the
    // question only offers the names; the documentation shows them.
    answers.theme = await chooseOne(ask, 'theme', THEMES, values.theme)
    answers.layout = await chooseOne(ask, 'layout', LAYOUTS, values.layout)

    try {
      answers.deployment = await chooseDeployment(ask)
    } finally {
      rl.close()
    }
  }

  directory ??= slugify(answers.name)
  answers.slug = slugify(basename(directory))
  const target = resolve(process.cwd(), directory)

  if (existsSync(target) && (await readdir(target)).length) {
    throw new Error(`${directory} already exists and is not empty`)
  }

  await scaffold(target, answers)

  console.log(`\nCreated ${directory}\n`)
  const pm = answers.packageManager
  const run = pm === 'npm' ? 'npm run' : 'pnpm'
  const step = (command, comment) => console.log(`  ${command.padEnd(20)}${comment ? `# ${comment}` : ''}`.trimEnd())
  step('cd ' + directory)
  step(`${pm} install`)
  step(`${run} dev`, 'http://localhost:3000')
  step(`${run} pdf`, 'cv-tex/cv.pdf (needs LaTeX)')
  step(`${run} check`, 'what CI runs')
  console.log()
  console.log('Edit content/ to make it yours. Keep sensitive CV source private.\n')
  console.log(`${deploymentInstructions(answers.deployment, pm)}\n`)
}

main().catch((error) => {
  // Node's message for an unknown option goes on about positionals: its first sentence says it.
  const message = (error instanceof Error ? error.message : String(error)).replace(/\. To specify a positional argument.*$/s, '')
  console.error(`\n@anja.codes/create-vitakit: ${message}\n`)
  process.exit(1)
})
