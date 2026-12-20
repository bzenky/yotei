#!/usr/bin/env node
// Renders orca/images/cover.png (1600×1000) from the plugin's own app, syntax and terminal
// colors, and orca/images/icon.png (the VS Code icon, padded square), with headless Microsoft
// Edge from Windows (WSL). Run after build-orca-theme.mjs:
// node tools/render-orca-cover.mjs

import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pluginDir = join(root, 'orca')
const EDGE = '/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const WIDTH = 1600
const HEIGHT = 1000

const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const manifest = json(join(pluginDir, 'orca-plugin.json'))

// Orca's own fallbacks for the tokens the preview paints and the themes leave out.
function resolveTokens(tokens) {
  const t = { ...tokens }
  t['--card'] ??= t['--background']
  t['--border'] ??= mix(t['--foreground'], t['--background'], 0.16)
  t['--sidebar-border'] ??= t['--border']
  t['--sidebar-accent'] ??= t['--accent']
  t['--tab-active-indicator'] ??= t['--tab-active-foreground'] ?? t['--foreground']
  return t
}

// Longest matching scope prefix wins, then the later rule, as Orca resolves tokenColors.
function scopeColor(theme, scope) {
  let best = { length: -1, color: theme.tokens['--foreground'], fontStyle: '' }
  for (const rule of theme.tokenColors) {
    for (const prefix of [rule.scope].flat()) {
      if ((scope === prefix || scope.startsWith(prefix + '.')) && prefix.length >= best.length) {
        best = { length: prefix.length, color: rule.settings.foreground ?? best.color, fontStyle: rule.settings.fontStyle ?? '' }
      }
    }
  }
  return best
}

function preview(entry) {
  const theme = json(join(pluginDir, entry.path))
  const terminalEntry = manifest.contributes.terminalThemes.find((e) => e.id === entry.id)
  const term = json(join(pluginDir, terminalEntry.path)).terminal
  const t = resolveTokens(theme.tokens)
  const tok = (text, scope) => {
    const { color, fontStyle } = scopeColor(theme, scope)
    const style = `color:${color}${fontStyle.includes('italic') ? ';font-style:italic' : ''}${fontStyle.includes('bold') ? ';font-weight:bold' : ''}`
    return `<span style="${style}">${escape(text)}</span>`
  }
  const kw = (x) => tok(x, 'keyword.control')
  const st = (x) => tok(x, 'storage.type')
  const str = (x) => tok(x, 'string.quoted')
  const fn = (x) => tok(x, 'entity.name.function')
  const ty = (x) => tok(x, 'entity.name.type')
  const num = (x) => tok(x, 'constant.numeric')
  const v = (x) => tok(x, 'variable.other')
  const p = (x) => tok(x, 'punctuation')
  const lines = [
    tok('// Paint the sky the moment before sunrise.', 'comment.line'),
    `${kw('import')} ${p('{')} ${v('palette')} ${p('}')} ${kw('from')} ${str("'./yotei'")}`,
    '',
    `${st('export interface')} ${ty('Sky')} ${p('{')}`,
    `  ${v('hue')}${p(':')} ${ty('number')}`,
    `  ${v('glow')}${p(':')} ${ty('string')}`,
    p('}'),
    '',
    `${st('export function')} ${fn('sunrise')}${p('(')}${tok('sky', 'variable.parameter')}${p(':')} ${ty('Sky')}${p(')')} ${p('{')}`,
    `  ${st('const')} ${v('warmth')} ${tok('=', 'keyword.operator')} ${v('sky')}${p('.')}${v('hue')} ${tok('*', 'keyword.operator')} ${num('0.8')}`,
    `  ${kw('if')} ${p('(')}${v('warmth')} ${tok('>', 'keyword.operator')} ${num('12')}${p(')')} ${kw('return')} ${v('palette')}${p('.')}${v('red')}`,
    `  ${kw('return')} ${p('{')} ${p('...')}${v('palette')}${p(',')} ${v('title')}${p(':')} ${str("'Yotei'")} ${p('}')}`,
    p('}')
  ]
  const files = ['src', '  sky', '    sunrise.ts', '    palette.ts', '  themes', 'package.json', 'README.md']
  const vars = Object.entries(t).map(([k, val]) => `${k}:${val}`).join(';')
  return `<section class="window" style="${vars}">
    <header><span class="brand">yotei</span><span class="theme-name">${escape(entry.title)}</span></header>
    <div class="workspace">
      <aside><h2>EXPLORER</h2>${files.map((f) => `<div class="file ${f.trim() === 'sunrise.ts' ? 'selected' : ''}" style="padding-left:${14 + (f.length - f.trimStart().length) * 7}px"><b></b>${escape(f.trim())}</div>`).join('')}</aside>
      <main>
        <nav><span class="active">sunrise.ts</span><span>palette.ts</span><span>README.md</span></nav>
        <div class="editor">${lines.map((line, i) => `<div class="line"><span class="number">${i + 1}</span><code>${line || ' '}</code></div>`).join('')}</div>
        <div class="terminal" style="background:${term.background};color:${term.foreground}"><pre><span style="color:${term.magenta}">~/yotei</span> <span style="color:${term.cyan}">main</span>
<span style="color:${term.red}">❯</span> git status --short
 <span style="color:${term.yellow}">M</span> src/sky/sunrise.ts
<span style="color:${term.red}">❯</span> <span class="cursor" style="background:${term.cursor}"> </span></pre></div>
      </main>
    </div>
  </section>`
}

function page() {
  const [first] = manifest.contributes.themes.map((e) => json(join(pluginDir, e.path)).tokens)
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}html,body{margin:0;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}
  body{font-family:'Segoe UI',Arial,sans-serif;background:radial-gradient(120% 90% at 85% 100%,${first['--ring']}cc 0%,${first['--primary']}aa 35%,${first['--sidebar']} 75%)}
  .window{position:absolute;width:1180px;height:780px;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:var(--background);color:var(--foreground);box-shadow:0 30px 70px #0007;transform:scale(.43);transform-origin:top left}
  .window:nth-child(-n+3){top:150px}.window:nth-child(n+4){top:515px}.window:nth-child(1){left:20px}.window:nth-child(2){left:546px}.window:nth-child(3){left:1073px}.window:nth-child(4){left:283px}.window:nth-child(5){left:810px}
  header{height:40px;background:var(--card);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 18px;font-size:14px}
  .brand{font-weight:600;letter-spacing:.3px}.theme-name{margin-left:auto;color:var(--muted-foreground);font-size:13px}
  .workspace{display:flex;height:calc(100% - 40px)}
  aside{width:230px;flex-shrink:0;background:var(--sidebar);border-right:1px solid var(--sidebar-border);padding:0 10px;color:var(--sidebar-foreground)}
  h2{font-size:12px;letter-spacing:.6px;margin:18px 8px 12px;color:var(--muted-foreground)}
  .file{height:28px;display:flex;align-items:center;gap:10px;font-size:14px;border-radius:6px;white-space:pre}.file b{height:7px;width:7px;background:currentColor;opacity:.45;border-radius:2px}
  .selected{background:var(--sidebar-accent)}
  main{flex:1;min-width:0;background:var(--editor-surface);display:flex;flex-direction:column}
  nav{height:40px;display:flex;background:var(--card);border-bottom:1px solid var(--border);font-size:14px}
  nav span{padding:11px 18px;border-right:1px solid var(--border);color:var(--tab-inactive-foreground)}
  nav .active{border-top:2px solid var(--tab-active-indicator);padding-top:9px;background:var(--editor-surface);color:var(--tab-active-foreground)}
  .editor{padding:18px 0;flex:1}.line{display:flex;line-height:27px;white-space:pre;font-size:17px;font-family:Consolas,Menlo,monospace}
  .number{width:58px;text-align:right;padding-right:24px;color:var(--muted-foreground);opacity:.75;flex-shrink:0}code{font:inherit}
  .terminal{height:170px;border-top:1px solid var(--border)}pre{margin:18px 26px;font-family:Consolas,Menlo,monospace;font-size:16px;line-height:26px}.cursor{opacity:.7}
  </style></head><body>${manifest.contributes.themes.map(preview).join('')}</body></html>`
}

function mix(a, b, amount) {
  const [x, y] = [a, b].map((h) => h.slice(1, 7).match(/../g).map((c) => parseInt(c, 16)))
  return '#' + x.map((v, i) => Math.round(v * amount + y[i] * (1 - amount)).toString(16).padStart(2, '0')).join('')
}

const toWindows = (p) => execFileSync('wslpath', ['-w', p], { encoding: 'utf8' }).trim()
const fileUrl = (p) => 'file:///' + toWindows(p).replace(/\\/g, '/')
const imagesDir = join(pluginDir, 'images')
mkdirSync(imagesDir, { recursive: true })

function screenshot(name, html, width, height, extra = []) {
  const source = join(tmpdir(), `yotei-orca-${name}.html`)
  const out = join(imagesDir, `${name}.png`)
  writeFileSync(source, html)
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', ...extra, `--window-size=${width},${height}`, `--screenshot=${toWindows(out)}`, fileUrl(source)], { stdio: 'pipe' })
  console.log(`Rendered orca/images/${name}.png (${Math.round(statSync(out).size / 1024)} KB)`)
}

screenshot('cover', page(), WIDTH, HEIGHT)
const icon = join(root, 'visual-studio-code', 'icon.png')
screenshot('icon', `<!doctype html><html><body style="margin:0;width:256px;height:256px;display:grid;place-items:center;background:transparent"><img src="${fileUrl(icon)}" style="max-width:256px;max-height:256px"></body></html>`, 256, 256, ['--default-background-color=00000000'])
