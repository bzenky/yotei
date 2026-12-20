#!/usr/bin/env node
// Renders the site's social sharing card from palette.json, one editor card per variant: the vector
// version in site/assets/yotei-social.svg and the 1200x630 site/public/og-image.png.
// Needs the site's packages (npm ci in site/) and the DejaVu fonts. Run it after changing the palette:
//   node tools/render-social-image.mjs

import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sharp = createRequire(join(root, 'site/package.json'))('sharp')
const { variants } = JSON.parse(readFileSync(join(root, 'palette.json'), 'utf8'))

const COUNT_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six']
const MOODS = {
  yotei: 'warm',
  'yotei-midnight': 'midnight',
  'yotei-dawn': 'dawn',
  'yotei-ghost': 'golden',
  'yotei-ghost-light': 'paper'
}
const SANS = 'font-family="DejaVu Sans, sans-serif"'
const MONO = 'font-family="DejaVu Sans Mono, monospace"'
const MARGIN = 60
const GAP = 14
const cardWidth = (1200 - 2 * MARGIN - GAP * (variants.length - 1)) / variants.length

function card({ id, name, accent, chrome, ui, syntax, terminal }, index) {
  if (!MOODS[id]) throw new Error(`Add a mood for ${id} to MOODS`)
  const w = cardWidth
  const { ansi } = terminal
  const dots = [accent.highlight, accent.primary, syntax.green]
  const swatches = [accent.highlight, ansi.magenta, ansi.green, ansi.blue, ansi.yellow]
  return `  <g transform="translate(${MARGIN + index * (w + GAP)},278)">
    <rect width="${w}" height="270" rx="14" fill="${chrome.tabActive}"/>
    <path d="M14 0H${w - 14}Q${w} 0 ${w} 14V42H0V14Q0 0 14 0" fill="${chrome.tabBar}"/>
    <rect width="${w}" height="270" rx="14" fill="none" stroke="${accent.highlight}" stroke-opacity=".45"/>
    ${dots.map((fill, i) => `<circle cx="${15 + i * 11}" cy="21" r="3.5" fill="${fill}"/>`).join('')}
    <text x="49" y="26" fill="${ui.foreground}" ${SANS} font-weight="bold" font-size="13">${name}</text>
    <text xml:space="preserve" ${MONO} font-size="14" fill="${syntax.text}">
      <tspan x="17" y="83" fill="${syntax.comment}">// first light</tspan>
      <tspan x="17" y="121" fill="${syntax.purple}">const</tspan><tspan> theme = {</tspan>
      <tspan x="34" y="151">name: </tspan><tspan fill="${syntax.yellow}">"Yotei"</tspan><tspan>,</tspan>
      <tspan x="34" y="181">mood: </tspan><tspan fill="${syntax.yellow}">"${MOODS[id]}"</tspan>
      <tspan x="17" y="211">};</tspan>
    </text>
    ${swatches.map((fill, i) => `<rect x="${17 + i * 28}" y="235" width="20" height="8" rx="4" fill="${fill}"/>`).join('')}
  </g>`
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow"><stop stop-color="#CC65FF" stop-opacity=".22"/><stop offset="1" stop-color="#CC65FF" stop-opacity="0"/></radialGradient>
    <linearGradient id="sunrise" x2="1" y2="1"><stop stop-color="#CC65FF"/><stop offset="1" stop-color="#FD4200"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#130F16"/>
  <ellipse cx="1020" cy="80" rx="630" ry="450" fill="url(#glow)"/>
  <path d="M785 252L1015 44L1200 219V630H785Z" fill="#CC65FF" opacity=".045"/>
  <g transform="translate(60,52)">
    <rect width="66" height="66" rx="17" fill="#211925"/>
    <path d="M8 50C18 29 25 18 33 18S48 29 58 50Z" fill="#CC65FF"/>
    <path d="M14 50C22 36 28 29 33 29S44 36 52 50Z" fill="#FD4200"/>
  </g>
  <text x="148" y="104" ${SANS} font-size="54" font-weight="bold" fill="#FEF7FF" letter-spacing="-2">Yotei</text>
  <text x="60" y="185" ${SANS} font-size="38" font-weight="bold" fill="#FEF7FF" letter-spacing="-1">The colors of dawn. Your workspace.</text>
  <text x="62" y="225" ${SANS} font-size="22" fill="#D5C9DB">${COUNT_WORDS[variants.length]} palettes for your editor, terminal, and beyond.</text>
${variants.map(card).join('\n')}
  <rect x="60" y="583" width="34" height="3" rx="1.5" fill="url(#sunrise)"/>
  <text x="107" y="591" ${SANS} font-size="17" fill="#B2A7B8">yotei.bzenky.dev</text>
</svg>
`

writeFileSync(join(root, 'site/assets/yotei-social.svg'), svg)
await sharp(Buffer.from(svg)).png().toFile(join(root, 'site/public/og-image.png'))
console.log(`Rendered site/public/og-image.png with ${variants.length} variants`)
