import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const settings = realpathSync(fileURLToPath(new URL('../', import.meta.url)))

function create() {
  const { values, positionals } = parseArgs({
    options: { workspace: { type: 'string' } },
    allowPositionals: true,
  })
  const [name] = positionals
  if (positionals.length !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || !values.workspace)
    throw new Error('使い方は node scripts/new-project.mjs <発表名> --workspace <フォルダ>。発表名は小文字の英数字とハイフンにしてください。')

  const workspace = realpathSync(values.workspace)
  const fromSettings = relative(settings, workspace)
  if (!statSync(workspace).isDirectory() || !(fromSettings === '..' || fromSettings.startsWith('..' + sep) || isAbsolute(fromSettings)))
    throw new Error('slidev-settings の外にある既存のフォルダを指定してください。')

  const drafts = join(workspace, 'slides')
  const deck = join(drafts, name)
  const metadata = JSON.parse(readFileSync(join(settings, 'package.json'), 'utf8'))
  const starter = readFileSync(join(settings, 'slides.md'), 'utf8')
  const separator = starter.indexOf('\n---\n')
  const frontmatter = starter.slice(0, separator)
  if (separator < 0 || !/^theme: \.\/$/m.test(frontmatter))
    throw new Error('ひな形の先頭に theme: ./ が見つかりません。')
  const markdown = frontmatter.replace(/^theme: \.\/$/m, 'theme: ' + metadata.name) + starter.slice(separator)

  mkdirSync(drafts, { recursive: true })
  if (realpathSync(drafts) !== drafts)
    throw new Error('作成先の slides/ は指定したフォルダ内のディレクトリにしてください。')
  mkdirSync(deck)
  try {
    const theme = join(deck, 'theme')
    const figure = join(deck, 'figure')
    mkdirSync(theme)
    mkdirSync(figure)

    const packed = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', theme], {
      cwd: settings,
      encoding: 'utf8',
    })
    const [{ filename }] = JSON.parse(packed)
    const manifest = {
      name,
      private: true,
      scripts: {
        dev: metadata.scripts.dev,
        present: 'slidev-present',
        'export:pdf': metadata.scripts['export:pdf'],
      },
      devDependencies: {
        ...metadata.devDependencies,
        [metadata.name]: 'file:theme/' + filename,
      },
    }

    writeFileSync(join(deck, 'slides.md'), markdown)
    writeFileSync(join(deck, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
    writeFileSync(join(deck, '.gitignore'), 'node_modules/\ndist/\n/slides-export.pdf\n.DS_Store\n')
    writeFileSync(join(figure, 'README.md'), '# 図の出典\n\n図ごとに、元データや引用元、作図スクリプト、使うスライドを記録する。\n')
  }
  catch (error) {
    rmSync(deck, { recursive: true, force: true })
    throw error
  }
  console.log(deck)
}

try {
  create()
}
catch (error) {
  console.error(error.code === 'EEXIST' ? '発表フォルダがすでにあります。' : error.message)
  process.exitCode = 1
}
