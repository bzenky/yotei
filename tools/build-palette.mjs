#!/usr/bin/env node
// Generates every terminal palette from palette.json, the single source for Yotei's terminal
// and accent colors. Writes Kitty and Windows Terminal, and updates the terminal keys inside the
// VS Code and Zed themes (their other keys stay hand-written).
//   node tools/build-palette.mjs           write the files
//   node tools/build-palette.mjs --check   exit 1 if any file is out of date
// Orca reads the VS Code themes, so run node tools/build-orca-theme.mjs afterwards.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']
const { variants } = readJson('palette.json')

// Path (relative to the repo root) -> function returning the file's full text.
const OUTPUTS = {
  ...Object.fromEntries(variants.map((v) => [`kitty/${v.id}.conf`, () => kitty(v)])),
  'windows-terminal/theme.json': () => json(variants.map(windowsTerminal)),
  ...Object.fromEntries(variants.map((v) => [`visual-studio-code/themes/${v.id}-color-theme.json`, (path) => vscode(path, v)])),
  'zed/themes/yotei.json': zed
}

const check = process.argv.includes('--check')
const stale = []
for (const [path, render] of Object.entries(OUTPUTS)) {
  const file = join(root, path)
  const next = render(path)
  if (readFileSync(file, 'utf8') === next) continue
  stale.push(path)
  if (!check) writeFileSync(file, next)
}
if (check && stale.length) {
  console.error(`Out of date, run node tools/build-palette.mjs:\n${stale.map((p) => `  ${p}`).join('\n')}`)
  process.exit(1)
}
console.log(stale.length ? `Updated ${stale.join(', ')}` : 'All palette outputs up to date')

function kitty({ name, terminal: t, accent, chrome }) {
  const lines = [
    `## name: ${name}`,
    '## author: Zenky',
    '## license: MIT',
    `## blurb: ${name}, inspired by a purple-red sky at dawn.`,
    '',
    `background ${t.background}`,
    `foreground ${t.foreground}`,
    `cursor ${t.cursor}`,
    `cursor_text_color ${t.cursorText}`,
    `selection_background ${t.selectionBackground}`,
    `selection_foreground ${t.selectionForeground}`,
    `url_color ${accent.primary}`,
    `active_border_color ${accent.highlight}`,
    `inactive_border_color ${chrome.border}`,
    `bell_border_color ${t.ansi.red}`,
    `active_tab_background ${chrome.tabActive}`,
    `active_tab_foreground ${accent.primary}`,
    `inactive_tab_background ${chrome.tabInactive}`,
    `inactive_tab_foreground ${chrome.tabInactiveText}`,
    `tab_bar_background ${chrome.tabBar}`,
    '',
    '# ANSI colors: normal (0-7), bright (8-15).',
    ...ansiOrder().map((key, i) => `color${i} ${t.ansi[key]}`)
  ]
  return lines.join('\n') + '\n'
}

function windowsTerminal({ name, terminal: t }) {
  const scheme = {
    name,
    background: t.background,
    foreground: t.foreground,
    cursorColor: t.cursor,
    selectionBackground: t.selectionBackground
  }
  // Windows Terminal calls magenta "purple".
  const rename = { magenta: 'purple', brightMagenta: 'brightPurple' }
  for (const key of ansiOrder()) scheme[rename[key] ?? key] = t.ansi[key]
  return scheme
}

function vscode(path, { terminal: t }) {
  const theme = readJson(path)
  Object.assign(theme.colors, {
    'terminal.background': t.background,
    'terminal.foreground': t.foreground,
    'terminalCursor.foreground': t.cursor,
    'terminal.selectionBackground': t.selectionBackground,
    ...Object.fromEntries(ansiOrder().map((key) => [`terminal.ansi${capitalize(key)}`, t.ansi[key]]))
  })
  return json(theme)
}

function zed(path) {
  const family = readJson(path)
  for (const { name, terminal: t } of variants) {
    const theme = family.themes.find((z) => z.name === name)
    if (!theme) throw new Error(`${path} has no theme named ${name}`)
    Object.assign(theme.style, {
      'terminal.background': t.background,
      'terminal.foreground': t.foreground,
      'terminal.bright_foreground': t.ansi.brightWhite,
      'terminal.dim_foreground': t.ansi.brightBlack,
      'terminal.ansi.background': t.background,
      ...Object.fromEntries(ansiOrder().map((key) => [`terminal.ansi.${snake(key)}`, t.ansi[key]]))
    })
  }
  return json(family)
}

// black..white, then brightBlack..brightWhite: the 0-15 ANSI index order.
function ansiOrder() {
  return [...ANSI, ...ANSI.map((c) => `bright${capitalize(c)}`)]
}

function capitalize(s) {
  return s[0].toUpperCase() + s.slice(1)
}

function snake(s) {
  return s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
}

function json(value) {
  return JSON.stringify(value, null, 2) + '\n'
}

function readJson(path) {
  return JSON.parse(readFileSync(join(root, path), 'utf8'))
}
