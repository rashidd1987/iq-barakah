const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const linen = require('../src/theme/linen.json')

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const html = read('../miniapp.html')
const source = read('src/theme/colors.ts')
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
})
const context = { exports: {}, require(name) {
  if (name === './variants.json') return require('../src/theme/variants.json')
  assert.equal(name, './linen.json')
  return linen
} }
vm.runInNewContext(outputText, context)
const { themes } = context.exports

test('PWA, Telegram and startup assets share the same default palette', () => {
  assert.equal(themes.classic.light, linen)
  const block = html.split('/* BEGIN LINEN')[1].split('/* END LINEN')[0]
  const vars = Object.fromEntries(Array.from(block.matchAll(/--iq-(\w+):\s*([^;]+);/g), m => [m[1], m[2]]))
  assert.deepEqual(vars, linen, 'Run python3 ACTIVE/miniapp/sync_guide.py')
  const tokens = Array.from(html.matchAll(/var\(--iq-(\w+)/g), m => m[1])
  for (const palette of Object.values(themes)) {
    for (const theme of Object.values(palette)) {
      for (const token of new Set(tokens)) assert.ok(theme[token], token)
    }
  }
  const manifest = JSON.parse(read('public/manifest.webmanifest'))
  const { web } = JSON.parse(read('app.json')).expo
  for (const color of [manifest.theme_color, manifest.background_color, web.themeColor, web.backgroundColor]) {
    assert.equal(color.toLowerCase(), linen.bg)
  }
  assert.ok(read('public/startup-guard.html').includes('background:' + linen.bg))
  assert.ok(html.includes('name="theme-color" content="' + linen.bg + '"'))
})

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(channel => {
    const s = parseInt(channel, 16) / 255
    return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4
  })
  return r * .2126 + g * .7152 + b * .0722
}

test('readable labels, buttons and chart fills on all supported palettes', () => {
  for (const [palette, variants] of Object.entries(themes)) {
    for (const [mode, colors] of Object.entries(variants)) {
      const check = (fg, bg, min) => {
        const a = luminance(colors[fg]), b = luminance(colors[bg])
        const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
        assert.ok(ratio >= min, `${palette} ${mode} ${fg}/${bg} ${ratio.toFixed(2)}`)
      }
      for (const bg of ['bg', 'card', 'panel']) {
        for (const fg of ['text', 'sub', 'muted', 'step', 'accent']) check(fg, bg, 4.5)
      }
      check('onPrimary', 'g2', 4.5)
      check('gold', 'track', 3)
    }
  }
})
