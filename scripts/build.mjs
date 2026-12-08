// Builds the static site into dist/: bundled script, page, stylesheet, the assets the game uses and the licences.
import { build } from 'esbuild'
import { cp, mkdir, rm, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

await rm(dist, { recursive: true, force: true })
await mkdir(join(dist, 'assets', 'fonts'), { recursive: true })

await build({
  entryPoints: [join(root, 'src', 'shell.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2018'],
  outfile: join(dist, 'main.js'),
  legalComments: 'none'
})

for (const file of ['index.html', 'style.css', 'LICENSE']) {
  await cp(join(root, file), join(dist, file === 'LICENSE' ? 'LICENSE.txt' : file))
}
await cp(join(root, 'CREDITS.txt'), join(dist, 'CREDITS.txt'))
for (const name of await readdir(join(root, 'assets'))) {
  await cp(join(root, 'assets', name), join(dist, 'assets', name), { recursive: true })
}
console.log('Built dist/')
