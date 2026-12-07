#!/usr/bin/env node
// Generates every palette-driven theme from palette.json, the single source for Yotei's terminal,
// accent and window colors. Writes Kitty, Windows Terminal, and the Chrome and Firefox themes (one
// folder per variant, since each store listing holds one theme), fills the generated block in the
// Slack README, and updates the terminal keys inside the VS Code and Zed themes (their other keys
// stay hand-written).
//   node tools/build-palette.mjs           write the files
//   node tools/build-palette.mjs --check   exit 1 if any file is out of date
// Orca reads the VS Code themes, so run node tools/build-orca-theme.mjs afterwards.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']
const { variants } = readJson('palette.json')

// Bump when the browser themes change: the stores reject an upload that reuses a version.
const CHROME_VERSION = '2.1'
const FIREFOX_VERSION = '3.1'
// Firefox add-on IDs. Yotei's is the one already published on addons.mozilla.org.
const FIREFOX_IDS = {
  yotei: '{37831bad-2f2c-49f2-869c-2ff7a3b8f45c}',
  'yotei-midnight': 'yotei-midnight@zenky',
  'yotei-dawn': 'yotei-dawn@zenky'
}
const FIREFOX_LOGO = 'firefox/yotei/icon.png'
const SLACK_README = 'slack/README.md'

// Path (relative to the repo root) -> function returning the file's full contents.
const OUTPUTS = {
  ...perVariant((v) => `kitty/${v.id}.conf`, kitty),
  'windows-terminal/theme.json': () => json(variants.map(windowsTerminal)),
  ...perVariant((v) => `google-chrome/${v.id}/manifest.json`, (v) => json(chrome(v))),
  ...perVariant((v) => `firefox/${v.id}/manifest.json`, (v) => json(firefox(v))),
  ...perVariant((v) => `firefox/${v.id}/icon.png`, () => readFileSync(join(root, FIREFOX_LOGO))),
  [SLACK_README]: slack,
  ...perVariant((v) => `visual-studio-code/themes/${v.id}-color-theme.json`, vscode),
  'zed/themes/yotei.json': zed
}

const check = process.argv.includes('--check')
const stale = []
for (const [path, render] of Object.entries(OUTPUTS)) {
  const file = join(root, path)
  const next = Buffer.from(render())
  if (existsSync(file) && readFileSync(file).equals(next)) continue
  stale.push(path)
  if (!check) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, next)
  }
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

// Chrome themes take colors as [r, g, b] arrays. Frame is the tab strip, toolbar is the toolbar
// and the active tab, background_tab is the inactive tabs.
function chrome({ name, terminal: t, accent, chrome: c }) {
  const colors = {
    frame: c.tabBar,
    frame_inactive: c.tabBar,
    toolbar: c.tabActive,
    background_tab: c.field,
    background_tab_inactive: c.field,
    tab_text: accent.primary,
    tab_background_text: c.tabInactiveText,
    bookmark_text: accent.primary,
    omnibox_background: c.field,
    omnibox_text: t.foreground,
    ntp_background: c.tabActive,
    ntp_text: t.foreground,
    ntp_link: accent.primary
  }
  return {
    name,
    version: CHROME_VERSION,
    description: `${name}, a theme inspired by a purple/red sky at dawn.`,
    manifest_version: 3,
    theme: { colors: Object.fromEntries(Object.entries(colors).map(([key, hex]) => [key, rgbArray(hex)])) }
  }
}

function firefox({ id, name, terminal: t, accent, chrome: c }) {
  return {
    name,
    manifest_version: 2,
    version: FIREFOX_VERSION,
    description: `${name}, a theme inspired by a purple/red sky at dawn.`,
    theme: {
      images: { theme_frame: 'icon.png' },
      colors: {
        frame: c.tabBar,
        toolbar: c.tabActive,
        tab_selected: c.tabActive,
        tab_text: accent.primary,
        tab_background_text: c.tabInactiveText,
        tab_line: accent.highlight,
        bookmark_text: accent.primary,
        toolbar_field: c.field,
        toolbar_field_text: t.foreground,
        popup: c.tabActive,
        popup_text: t.foreground
      }
    },
    browser_specific_settings: { gecko: { id: FIREFOX_IDS[id] } }
  }
}

// Slack's custom theme: navigation, selected item, presence and notification colors.
function slack() {
  const start = '<!-- generated by tools/build-palette.mjs -->'
  const end = '<!-- end generated -->'
  const blocks = variants.map(({ name, accent, chrome: c, terminal: t }) => {
    const colors = [c.tabActive, c.border, accent.primary, t.ansi.brightMagenta].join(',')
    return `**${name}**\n\n\`\`\`\n${colors}\n\`\`\``
  })
  const readme = readFileSync(join(root, SLACK_README), 'utf8')
  const [before, rest] = readme.split(start)
  if (rest === undefined || !rest.includes(end)) throw new Error(`${SLACK_README} needs the ${start} and ${end} markers`)
  return `${before}${start}\n${blocks.join('\n\n')}\n${end}${rest.slice(rest.indexOf(end) + end.length)}`
}

function vscode({ id, terminal: t }) {
  const path = `visual-studio-code/themes/${id}-color-theme.json`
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

function zed() {
  const path = 'zed/themes/yotei.json'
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

function perVariant(pathOf, render) {
  return Object.fromEntries(variants.map((v) => [pathOf(v), () => render(v)]))
}

function rgbArray(hex) {
  return hex.slice(1, 7).match(/../g).map((h) => parseInt(h, 16))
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
