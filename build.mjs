import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ts = require(process.env.HERETI_TYPESCRIPT_PATH ?? 'typescript')

const path = (relative) => new URL(relative, import.meta.url)
const read = (name) => readFile(path(name), 'utf8')
const site = JSON.parse(await read('site.json'))
const mime = { webp: 'image/webp', ttf: 'font/ttf' }
const files = (await readdir(path('assets/'))).filter(file => Object.hasOwn(mime, file.split('.').at(-1))).sort()
const assets = Object.fromEntries(await Promise.all(files.map(async file => {
  const extension = file.split('.').at(-1)
  const name = file.slice(0, -(extension.length + 1))
  const bytes = await readFile(path('assets/' + file))
  return [name, `data:${mime[extension]};base64,${bytes.toString('base64')}`]
})))
for (const name of (await readdir(path('public/audio/'))).filter(name => name.endsWith('.mp3')).sort()) {
  assets[name.slice(0, -4)] = './audio/' + name
}
const fonts = [
  ['Noto Georgian', 'sans-regular', 400],
  ['Noto Georgian', 'sans-bold', 700],
  ['Noto Georgian Serif', 'serif-bold', 700]
].map(([family, file, weight]) =>
  `@font-face{font-family:"${family}";src:url(${assets[file]}) format("truetype");font-weight:${weight};font-display:swap;unicode-range:U+10A0-10FF,U+1C90-1CBF,U+2D00-2D2F}`
).join('\n')
for (const key of ['sans-regular', 'sans-bold', 'serif-bold']) delete assets[key]

const [model, transfer, editorial, engagement, features, listening, relax, administration, app, styles, relaxStyles, template, fontLicense] = await Promise.all([
  read('src/model.ts'), read('src/transfer.ts'), read('src/editorial.ts'), read('src/engagement.ts'), read('src/public-features.ts'),
  read('src/relax-player.ts'), read('src/relax-station.ts'), read('src/administration.ts'), read('src/app.ts'), read('src/styles.css'), read('src/relax.css'), read('src/index.html'), read('assets/NOTO-LICENSE.txt')
])
const js = ts.transpileModule([model, transfer, editorial, engagement, features, listening, relax, administration, app].join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText
const html = template
  .replace(/<title>[^<]*<\/title>/, () => `<title>${site.title}</title>`)
  .replace('data-theme="hereti"', () => `data-theme="${site.manager ? 'admin' : site.brand}"`)
  .replace('<!-- FONT LICENSE -->', () => '<!--\n' + fontLicense + '-->')
  .replace('/* STYLES */', () => fonts + '\n' + styles + '\n' + relaxStyles)
  .replace('/* APP */', () => `'use strict';\nconst assets = ${JSON.stringify(assets)};\nconst deployment = ${JSON.stringify(site)};\n${js}`.replace(/<\/script/gi, '<\\/script'))
await mkdir(path('public/'), { recursive: true })
const output = path('public/index.html')
await writeFile(output, html)
