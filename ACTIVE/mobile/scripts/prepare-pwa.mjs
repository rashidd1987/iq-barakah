import { createHash } from 'node:crypto'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { prepareEntry } from './startup-entry.mjs'

const projectRoot = resolve(import.meta.dirname, '..')
const distDir = resolve(projectRoot, 'dist-pwa')
const indexPath = resolve(distDir, 'index.html')
const requestedBasePath = process.env.PWA_BASE_PATH || '/pwa'
const basePath = `/${requestedBasePath.replace(/^\/+|\/+$/g, '')}`
const marker = '__IQB_RELEASE__'

let html = await readFile(indexPath, 'utf8')
html = html.replace(
  '</head>',
  [
    `<meta name="iq-release" content="${marker}">`,
    `<link rel="manifest" href="${basePath}/manifest.webmanifest">`,
    `<link rel="apple-touch-icon" href="${basePath}/icon.png">`,
    '<style>body{accent-color:var(--iq-accent)}#root :focus-visible{outline:2px solid var(--iq-accent);outline-offset:2px}</style>',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
    `<script src="${basePath}/registerSW.js?v=${marker}" async></script>`,
    '</head>',
  ].join(''),
)
const startupGuard = await readFile(resolve(projectRoot, 'public/startup-guard.html'), 'utf8')
html = await prepareEntry(html, distDir, basePath)
if (!html.includes('<div id="root"></div>')) throw new Error('Missing Expo root')
html = html.replace('<div id="root"></div>', '<div id="root"></div>' + startupGuard)
// One identity for the shell, the registration URL and the worker, including
// releases where only the worker or startup recovery logic changed.
const main = html.match(/id="iq-main" src="([^"]+)"/)[1]
const sources = new Map()
const digest = createHash('sha256').update(html)
for (const file of ['manifest.webmanifest', 'registerSW.js', 'sw-native-v2.js']) {
  const source = (await readFile(resolve(distDir, file), 'utf8'))
    .replaceAll('/pwa/', `${basePath}/`).replaceAll('__IQB_MAIN__', main)
  digest.update(file).update(source)
  sources.set(file, source)
}
const version = digest.digest('hex').slice(0, 20)
for (const [file, source] of sources) {
  await writeFile(resolve(distDir, file), source.replaceAll(marker, version))
}
// Existing installations may still update the former worker URL.
await copyFile(resolve(distDir,'sw-native-v2.js'), resolve(distDir,'sw.js'))
await copyFile(resolve(projectRoot, 'assets/icon.png'), resolve(distDir, 'icon.png'))
await writeFile(indexPath, html.replaceAll(marker, version))
