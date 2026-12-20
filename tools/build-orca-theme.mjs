#!/usr/bin/env node
// Builds the Orca theme plugin in orca/ from the VS Code themes in visual-studio-code/themes.
// Run from anywhere: node tools/build-orca-theme.mjs
// Then render the images with: node tools/render-orca-cover.mjs
// And check it with: orca plugin validate orca

import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vscodeDir = join(root, 'visual-studio-code')
const outDir = join(root, 'orca')
const vscodePackage = readJson(join(vscodeDir, 'package.json'))

const PLUGIN = {
  manifestVersion: 2,
  id: 'yotei-theme',
  name: 'Yotei',
  // Bump for every release: Orca never reinstalls a released version with different files.
  // Add its notes to orca/CHANGELOG.md too, or the publish workflow fails.
  version: '1.4.0',
  execution: 'data',
  description: 'Dark theme inspired by a purple/red sky at dawn. Yotei, Yotei Midnight, Yotei Dawn, Yotei Ghost and Yotei Ghost Light, with matching syntax and terminal colors.',
  license: 'MIT',
  repository: 'https://github.com/bzenky/yotei',
  icon: 'images/icon.png',
  cover: { path: 'images/cover.png', alt: 'Yotei, Yotei Midnight, Yotei Dawn, Yotei Ghost and Yotei Ghost Light in an editor with a terminal' },
  engines: { orca: '>=1.4.246' }
}

// Orca token -> VS Code keys, first one the theme sets wins. Based on color-map.mjs in
// stablyai/orca-plugins, with fallbacks for keys Yotei leaves unset.
const APP_TOKENS = {
  '--background': ['editor.background'],
  '--editor-surface': ['editor.background'],
  '--foreground': ['editor.foreground'],
  '--popover': ['editorWidget.background', 'menu.background'],
  '--popover-foreground': ['editorWidget.foreground', 'menu.foreground', 'editor.foreground'],
  '--primary': ['button.background'],
  '--primary-foreground': ['button.foreground', '=#FFFFFF', 'editor.foreground'],
  '--muted': ['input.background'],
  '--muted-foreground': ['descriptionForeground', 'breadcrumb.foreground'],
  '--accent': ['list.hoverBackground'],
  '--accent-foreground': ['list.hoverForeground', 'editor.foreground'],
  '--ring': ['focusBorder'],
  '--sidebar': ['sideBar.background'],
  '--sidebar-foreground': ['sideBar.foreground', 'editor.foreground'],
  '--worktree-sidebar-active': ['list.inactiveSelectionBackground', 'list.hoverBackground'],
  '--tab-active-foreground': ['tab.activeForeground'],
  '--tab-active-indicator': ['tab.activeBorderTop', 'tab.activeBorder'],
  '--tab-inactive-foreground': ['tab.inactiveForeground'],
  '--editor-selection': ['editor.selectionBackground'],
  '--git-decoration-ignored': ['gitDecoration.ignoredResourceForeground']
}

// Text token -> [surface it sits on, minimum contrast]. Orca drops pairs below these, so a
// text token takes the first of its candidates that passes.
const CONTRAST_RULES = {
  '--foreground': ['--background', 4.5],
  '--popover-foreground': ['--popover', 4.5],
  '--primary-foreground': ['--primary', 4.5],
  '--muted-foreground': ['--background', 4.5],
  '--accent-foreground': ['--accent', 4.5],
  '--sidebar-foreground': ['--sidebar', 4.5],
  '--tab-active-foreground': ['--background', 4.5],
  '--tab-inactive-foreground': ['--background', 4.5],
  '--git-decoration-ignored': ['--sidebar', 3]
}
// Surface -> text drawn on it, for surfaces checked against a text token.
const SURFACE_RULES = { '--editor-selection': ['--foreground', 4.5] }

const TERMINAL_SLOTS = {
  background: ['terminal.background', 'editor.background'],
  foreground: ['terminal.foreground', 'editor.foreground'],
  cursor: ['terminalCursor.foreground', 'editorCursor.foreground'],
  cursorAccent: ['terminalCursor.background'],
  selectionBackground: ['terminal.selectionBackground', 'editor.selectionBackground'],
  selectionForeground: ['terminal.selectionForeground'],
  ...Object.fromEntries(
    ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'].flatMap((c) => [
      [c.toLowerCase(), [`terminal.ansi${c}`]],
      [`bright${c}`, [`terminal.ansiBright${c}`]]
    ])
  )
}

const MAX_THEME_BYTES = 16 * 1024
const MIN_CODE_CONTRAST = 3
const LANGUAGE_SUFFIXES = /\.(css|scss|sass|less|stylus|postcss|json|markdown|html|js|jsx|ts|tsx)$/

const problems = []
const themes = vscodePackage.contributes.themes.map((entry) => {
  const theme = readJson(join(vscodeDir, entry.path))
  const id = slug(entry.label)
  const base = theme.type === 'light' ? 'light' : 'dark'
  const tokens = pickAppTokens(entry.label, theme.colors)
  const appTheme = { schemaVersion: 1, base, tokens, tokenColors: codeColors(entry.label, theme, tokens) }
  const terminal = { schemaVersion: 1, mode: base, terminal: pick(theme.colors, TERMINAL_SLOTS) }
  return { id, title: entry.label, appTheme, terminal }
})

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'))
  process.exit(1)
}

mkdirSync(join(outDir, 'themes'), { recursive: true })
mkdirSync(join(outDir, 'terminal'), { recursive: true })
for (const t of themes) {
  const app = formatTheme(t.appTheme)
  if (Buffer.byteLength(app) > MAX_THEME_BYTES) throw new Error(`${t.title}: theme file over 16 KiB`)
  writeFileSync(join(outDir, 'themes', `${t.id}.json`), app)
  writeFileSync(join(outDir, 'terminal', `${t.id}.json`), JSON.stringify(t.terminal, null, 2) + '\n')
  console.log(`✓ ${t.title} (${t.appTheme.base}): ${Object.keys(t.appTheme.tokens).length} tokens, ${t.appTheme.tokenColors.length} code rules, ${Buffer.byteLength(app)} bytes`)
}
const contribution = (dir) => themes.map((t) => ({ id: t.id, title: t.title, path: `${dir}/${t.id}.json` }))
const manifest = { ...PLUGIN, contributes: { themes: contribution('themes'), terminalThemes: contribution('terminal') }, capabilities: [] }
writeFileSync(join(outDir, 'orca-plugin.json'), JSON.stringify(manifest, null, 2) + '\n')
copyFileSync(join(vscodeDir, 'LICENSE'), join(outDir, 'LICENSE'))

function pick(colors, table) {
  const out = {}
  for (const [token, keys] of Object.entries(table)) {
    for (const key of keys) {
      const value = key.startsWith('=') ? key.slice(1) : colors[key]
      if (value) {
        out[token] = value.toUpperCase()
        break
      }
    }
  }
  return out
}

function pickAppTokens(label, colors) {
  const surfaces = Object.fromEntries(Object.entries(APP_TOKENS).filter(([t]) => !CONTRAST_RULES[t]))
  const tokens = pick(colors, surfaces)
  for (const [text, [surface, min]] of Object.entries(CONTRAST_RULES)) {
    const candidates = APP_TOKENS[text].map((k) => (k.startsWith('=') ? k.slice(1) : colors[k])).filter(Boolean)
    if (!candidates.length) continue
    const readable = candidates.find((c) => contrast(c, tokens[surface]) >= min)
    if (readable) tokens[text] = readable.toUpperCase()
    else problems.push(`${label}: no ${text} candidate reaches ${min}:1 on ${surface} ${tokens[surface]}`)
  }
  for (const [surface, [text, min]] of Object.entries(SURFACE_RULES)) {
    if (tokens[surface] && contrast(tokens[text], tokens[surface]) < min) {
      problems.push(`${label}: ${text} on ${surface} ${tokens[surface]} is under ${min}:1`)
    }
  }
  if (tokens['--editor-selection']) tokens['--editor-selection'] = translucentOver(tokens['--editor-selection'], tokens['--editor-surface'])
  return Object.fromEntries(Object.keys(APP_TOKENS).filter((t) => tokens[t]).map((t) => [t, tokens[t]]))
}

// VS Code tokenColors -> Orca. Orca reads no descendant selectors (`a b`): one rooted in a
// language (`source.css support.type.property-name`) becomes its language-suffixed leaf
// (`support.type.property-name.css`), the first rule to claim a leaf keeps it, and the rest are
// dropped. Colors Orca would drop (translucent, or under 3:1 on the editor) are skipped.
function codeColors(label, theme, tokens) {
  const rules = []
  const flattened = new Set()
  for (const rule of theme.tokenColors) {
    const scopes = [rule.scope].flat().flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean).flatMap((s) => {
      if (!s.includes(' ')) return [s]
      const leaf = flattenSelector(s)
      if (!leaf || flattened.has(leaf)) return []
      flattened.add(leaf)
      return [leaf]
    })
    const { foreground, fontStyle } = rule.settings
    if (!scopes.length || (!foreground && fontStyle === undefined)) continue
    const settings = {}
    if (foreground) {
      if (!/^#[0-9a-f]{6}$/i.test(foreground) || contrast(foreground, tokens['--editor-surface']) < MIN_CODE_CONTRAST) {
        console.warn(`! ${label}: skipped code color ${foreground} (${rule.name}), Orca drops colors that are translucent or under 3:1`)
        continue
      }
      settings.foreground = foreground.toUpperCase()
    }
    if (fontStyle !== undefined) settings.fontStyle = fontStyle
    rules.push({ scope: scopes.length === 1 ? scopes[0] : scopes, settings })
  }
  return rules
}

function flattenSelector(selector) {
  const parts = selector.split(/\s+/)
  const language = parts[0].match(/^(?:source|text\.html)\.([\w-]+)$/)?.[1]
  if (!language) return null
  const leaf = parts.at(-1)
  if (LANGUAGE_SUFFIXES.test(leaf)) return leaf
  return `${leaf}.${parts[0].startsWith('text.html') ? 'html' : language}`
}

// The translucent color that, painted over `under`, shows exactly `color`: the lowest alpha
// from 50% up whose unblended channels stay in range.
function translucentOver(color, under) {
  const [c, u] = [rgb(color), rgb(under)]
  for (let alpha = 0.5; alpha < 1; alpha += 0.05) {
    const raw = c.map((v, i) => (v - (1 - alpha) * u[i]) / alpha)
    if (raw.every((v) => v >= 0 && v <= 255)) {
      return '#' + [...raw, alpha * 255].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()
    }
  }
  return color
}

function rgb(hex) {
  return hex.slice(1, 7).match(/../g).map((h) => parseInt(h, 16))
}

// Pretty-printed tokens, one code rule per line, so diffs stay readable under the size limit.
function formatTheme({ tokenColors, ...rest }) {
  const head = JSON.stringify(rest, null, 2).replace(/\n}$/, '')
  return `${head},\n  "tokenColors": [\n${tokenColors.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]\n}\n`
}

function contrast(a, b) {
  const [la, lb] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (la + 0.05) / (lb + 0.05)
}

function luminance(hex) {
  const [r, g, b] = hex.slice(1, 7).match(/../g).map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function slug(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}
