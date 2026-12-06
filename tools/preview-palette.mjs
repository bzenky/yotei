#!/usr/bin/env node
// Prints palette.json as truecolor swatches, one block per variant, on that variant's own
// background. Pass extra colors to compare them against the palette:
//   node tools/preview-palette.mjs                    every variant
//   node tools/preview-palette.mjs '#18baa3' '#A1EFE4'  plus sample text in those colors

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { variants } = JSON.parse(readFileSync(join(root, 'palette.json'), 'utf8'))
const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']
const extras = process.argv.slice(2)

const rgb = (hex) => hex.slice(1, 7).match(/../g).map((h) => parseInt(h, 16)).join(';')
const fg = (hex) => `\x1b[38;2;${rgb(hex)}m`
const bg = (hex) => `\x1b[48;2;${rgb(hex)}m`
const reset = '\x1b[0m'
const WIDTH = 72

for (const { name, terminal: t, accent } of variants) {
  const line = (text = '') => console.log(`${bg(t.background)}${fg(t.foreground)}  ${text}${bg(t.background)}${' '.repeat(Math.max(0, WIDTH - visible(text)))}${reset}`)
  const swatch = (hex) => `${bg(hex)}      ${bg(t.background)} `
  const label = (hex, text) => `${fg(hex)}${text.padEnd(16)}${fg(t.foreground)}`

  console.log()
  line()
  line(`${fg(accent.primary)}\x1b[1m${name}\x1b[22m${fg(t.foreground)}  bg ${t.background}  fg ${t.foreground}`)
  line()
  line(ANSI.map((c) => swatch(t.ansi[c])).join(''))
  line(ANSI.map((c) => swatch(t.ansi[`bright${c[0].toUpperCase()}${c.slice(1)}`])).join(''))
  line()
  for (const c of ANSI) {
    const bright = `bright${c[0].toUpperCase()}${c.slice(1)}`
    line(`${label(t.ansi[c], c)}${t.ansi[c].padEnd(10)}${label(t.ansi[bright], bright)}${t.ansi[bright]}`)
  }
  line()
  line(`${bg(t.selectionBackground)}${fg(t.foreground)} selected text ${bg(t.background)}  ${bg(t.cursor)}${fg(t.cursorText)}c${bg(t.background)}${fg(t.foreground)}ursor  ${fg(accent.primary)}accent  ${fg(accent.highlight)}highlight`)
  if (extras.length) {
    line()
    for (const hex of extras) line(`${swatch(hex)}${fg(hex)}${hex.padEnd(10)}$ ls ~/projects/yotei --color${fg(t.foreground)}`)
  }
  line()
}
console.log()

// Printable width of a string that contains escape codes.
function visible(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, '').length
}
