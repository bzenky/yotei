// Helpers shared by the theme generators.

const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']

// black..white, then brightBlack..brightWhite: the 0-15 ANSI index order.
export function ansiOrder() {
  return [...ANSI, ...ANSI.map((c) => `bright${capitalize(c)}`)]
}

// #RRGGBB plus a two-digit hex alpha, e.g. alpha('#CC65FF', '40') -> '#CC65FF40'.
export function alpha(hex, aa) {
  return `${hex}${aa}`
}

export function capitalize(s) {
  return s[0].toUpperCase() + s.slice(1)
}

export function snake(s) {
  return s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
}
