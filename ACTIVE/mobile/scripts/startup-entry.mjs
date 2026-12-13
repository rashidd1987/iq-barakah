import {createHash} from 'node:crypto'
import {readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

// Expo exports one classic script. Both URLs must serve the same verified bytes.
// Leave the original immutable asset available to earlier cached HTML.
export async function prepareEntry(html, distDir, basePath) {
  const entries = [...html.matchAll(/<script src="([^"]+\/_expo\/static\/js\/web\/index-[a-f0-9]+\.js)" defer><\/script>/g)]
  if (entries.length !== 1 || !entries[0][1].startsWith(basePath + '/_expo/')) {
    throw new Error('Expected one Expo web entry under the PWA base path')
  }
  const [tag, url] = entries[0]
  const original = await readFile(resolve(distDir, url.slice(basePath.length + 1)), 'utf8')
  // A late primary response must not run Metro or register the React root twice.
  const code = 'if (!window.__iqbStarted) {\nwindow.__iqbStarted = true;\n' + original + '\n}\n'
  const digest = createHash('sha256').update(code).digest()
  const main = '_expo/static/js/web/index-' + digest.toString('hex').slice(0,32) + '.js'
  const fallback = 'launch-' + digest.toString('hex').slice(0,32) + '.js'
  await Promise.all([main, fallback].map(name => writeFile(resolve(distDir, name), code)))
  const integrity = 'sha256-' + digest.toString('base64')
  return html.replace(tag, `<script id="iq-main" src="${basePath}/${main}" data-fallback="${basePath}/${fallback}" integrity="${integrity}" defer></script>`)
}
