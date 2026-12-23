// Chord-progression text → voicings. Pure: no audio, no DOM, no score mutation.
// Accepts chord names (C, F♯m7, B♭maj7/D, Dm(add9)) and roman numerals (I, ii7, ♭VII, viiø7).
import {keys, scales, type Score} from './score.ts'

export type ParsedChord = {
  root: number      // pitch class 0–11
  tones: number[]   // semitones from root, root position
  label: string     // display suffix after keys[root], e.g. 'm7' or 'maj7/E'
  bass?: number     // pitch class of a slash bass, only when it differs from root
  degree: number    // scale degree of the root (nearest lower degree when outside the scale)
  name: string      // keys[root] + label
  source: string    // the token as typed
}
export type ChordError = {error: string; source: string}
export type ProgressionError = {index: number; source: string; error: string}

const MAX_CHORDS = 64

type Quality = {label: string; tones: number[]; aliases: string[]}

// Aliases are written in normalised form (see normaliseSuffix): lower case, b/# accidentals,
// no spaces or parentheses, and M/Δ already rewritten to 'maj'.
const qualities: Quality[] = [
  {label: '', tones: [0, 4, 7], aliases: ['', 'maj']},
  {label: 'm', tones: [0, 3, 7], aliases: ['m', 'min', '-']},
  {label: 'dim', tones: [0, 3, 6], aliases: ['dim', '°', 'o']},
  {label: 'aug', tones: [0, 4, 8], aliases: ['aug', '+']},
  {label: 'sus2', tones: [0, 2, 7], aliases: ['sus2']},
  {label: 'sus4', tones: [0, 5, 7], aliases: ['sus4', 'sus']},
  {label: '5', tones: [0, 7], aliases: ['5']},
  {label: '6', tones: [0, 4, 7, 9], aliases: ['6']},
  {label: 'm6', tones: [0, 3, 7, 9], aliases: ['m6', 'min6', '-6']},
  {label: '6/9', tones: [0, 4, 7, 9, 14], aliases: ['6/9', '69']},
  {label: '7', tones: [0, 4, 7, 10], aliases: ['7', 'dom7']},
  {label: 'maj7', tones: [0, 4, 7, 11], aliases: ['maj7', 'ma7']},
  {label: 'm7', tones: [0, 3, 7, 10], aliases: ['m7', 'min7', '-7']},
  {label: 'm(maj7)', tones: [0, 3, 7, 11], aliases: ['mmaj7', 'minmaj7', '-maj7']},
  {label: 'm7♭5', tones: [0, 3, 6, 10], aliases: ['m7b5', 'min7b5', '-7b5', 'ø', 'ø7']},
  {label: 'dim7', tones: [0, 3, 6, 9], aliases: ['dim7', '°7', 'o7']},
  {label: 'aug7', tones: [0, 4, 8, 10], aliases: ['aug7', '+7', '7#5']},
  {label: '7sus4', tones: [0, 5, 7, 10], aliases: ['7sus4', '7sus']},
  {label: 'add9', tones: [0, 4, 7, 14], aliases: ['add9', 'add2']},
  {label: 'm(add9)', tones: [0, 3, 7, 14], aliases: ['madd9', 'madd2', 'minadd9']},
  {label: '9', tones: [0, 4, 7, 10, 14], aliases: ['9']},
  {label: 'maj9', tones: [0, 4, 7, 11, 14], aliases: ['maj9']},
  {label: 'm9', tones: [0, 3, 7, 10, 14], aliases: ['m9', 'min9', '-9']},
  {label: '11', tones: [0, 7, 10, 14, 17], aliases: ['11']},
  {label: 'm11', tones: [0, 3, 7, 10, 14, 17], aliases: ['m11', 'min11', '-11']},
  {label: '13', tones: [0, 4, 7, 10, 14, 21], aliases: ['13']},
  {label: 'maj13', tones: [0, 4, 7, 11, 14, 21], aliases: ['maj13']},
  {label: 'm13', tones: [0, 3, 7, 10, 14, 21], aliases: ['m13', 'min13', '-13']},
  {label: '7♭9', tones: [0, 4, 7, 10, 13], aliases: ['7b9']},
  {label: '7♯9', tones: [0, 4, 7, 10, 15], aliases: ['7#9']},
  // Open colours used by Discovery v2. Tensions above the octave (9 = 14, 11 = 17, ♯11 = 18)
  // keep them from crowding the root in close position.
  {label: 'maj7♯11', tones: [0, 4, 7, 11, 18], aliases: ['maj7#11']},
  {label: 'maj9♯11', tones: [0, 4, 7, 11, 14, 18], aliases: ['maj9#11']},
  {label: 'maj7sus2', tones: [0, 2, 7, 11], aliases: ['maj7sus2']},
  {label: 'add11', tones: [0, 4, 7, 17], aliases: ['add11', 'add4']},
  {label: 'm(add11)', tones: [0, 3, 7, 17], aliases: ['madd11', 'madd4', 'minadd11']},
  {label: 'm7(add11)', tones: [0, 3, 7, 10, 17], aliases: ['m7add11', 'min7add11']},
  {label: '9sus4', tones: [0, 5, 7, 10, 14], aliases: ['9sus4', '9sus']},
  {label: '13sus4', tones: [0, 5, 7, 10, 14, 21], aliases: ['13sus4', '13sus']},
  {label: 'm6/9', tones: [0, 3, 7, 9, 14], aliases: ['m6/9', 'm69', 'min6/9']},
]

let qualityTable: Map<string, Quality> | undefined
function lookupQuality(normalised: string) {
  if (!qualityTable) {
    qualityTable = new Map()
    for (const q of qualities) for (const a of [...q.aliases, normaliseSuffix(q.label)]) qualityTable.set(a, q)
  }
  return qualityTable.get(normalised)
}

// The label of the first quality whose pitch classes are exactly these semitones over the root
// (MIDI chord recording, midi.ts), or undefined.
export function chordQuality(classes: number[]) {
  const want = [...new Set(classes.map(n => ((n % 12) + 12) % 12))].sort((a, b) => a - b).join()
  return qualities.find(q => [...new Set(q.tones.map(t => t % 12))].sort((a, b) => a - b).join() === want)?.label
}

// The chord these MIDI notes spell exactly, the bass tried as its root first; undefined when no quality fits.
// sevenths: a sixth chord reads as the seventh chord it inverts (Dm7/F rather than F6).
export function chordOfNotes(notes: number[], sevenths = false) {
  const bass = Math.min(...notes) % 12, over = (c: number) => (c - bass + 12) % 12
  const classes = [...new Set(notes.map(n => n % 12))].sort((a, b) => over(a) - over(b))
  const fits = classes.flatMap(root => {
    const label = chordQuality(classes.map(c => c - root))
    return label === undefined ? [] : [{root, label, bass}]
  })
  return sevenths ? fits.find(f => f.label !== '6' && f.label !== 'm6') ?? fits[0] : fits[0]
}
// The name of a held chord for the stage, such as Dm7/F; '' for fewer than three different notes or no exact name.
export function heldName(notes: number[]) {
  const c = new Set(notes.map(n => n % 12)).size > 2 ? chordOfNotes(notes, true) : undefined
  return c ? keys[c.root] + c.label + (c.root === c.bass ? '' : '/' + keys[c.bass]) : ''
}

// 'M7', 'Maj7', 'Δ7' and 'Δ' all become 'maj7'; 'm7' stays minor. Case is folded only after
// the capital M has been read, so the M/m distinction survives.
function normaliseSuffix(suffix: string) {
  return suffix
    .replace(/[\s()]/g, '')
    .replace(/♭/g, 'b').replace(/♯/g, '#')
    .replace(/Δ(?=\d)/g, 'maj').replace(/Δ/g, 'maj7')
    .replace(/M(?!a)/g, 'maj')
    .toLowerCase()
}

const mod12 = (n: number) => ((n % 12) + 12) % 12
const accidental = (a: string) => (a === '#' || a === '♯' ? 1 : a === 'b' || a === '♭' ? -1 : 0)
const letters: Record<string, number> = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11}
const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

const NOTE = /^([A-G])([#♯b♭]?)$/
const CHORD_NAME = /^([A-G])([#♯b♭]?)(.*)$/
// Longest numerals first; upper and lower case are separate so 'Iv' is rejected.
const ROMAN = /^([#♯b♭]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/

export function degreeOf(root: number, key: number, scale: string) {
  const steps = scales[scale] ?? scales.Major, rel = mod12(root - key)
  let degree = 0
  steps.forEach((step, i) => { if (step <= rel) degree = i })
  return degree
}

export function parseChord(token: string, key: number, scale: string): ParsedChord | ChordError {
  const source = token.trim()
  const unknown = (): ChordError => ({
    error: /^[a-g]/.test(source) && !ROMAN.test(source)
      ? `Unknown chord “${source}” (capitalise the root)`
      : `Unknown chord “${source}”`,
    source,
  })
  let body = source.replace(/[\s()]/g, '')
  if (!body) return {error: 'Empty chord', source}

  let bass: number | undefined, bassName = ''
  const slash = body.match(/^(.+)\/([A-G][#♯b♭]?)$/)
  if (slash) {
    const [, letter, acc] = slash[2].match(NOTE)!
    bass = mod12(letters[letter] + accidental(acc))
    bassName = keys[bass]
    body = slash[1]
  }

  let root: number, quality: Quality | undefined
  const named = body.match(CHORD_NAME), roman = body.match(ROMAN)
  if (named) {
    root = mod12(letters[named[1]] + accidental(named[2]))
    quality = lookupQuality(normaliseSuffix(named[3]))
  } else if (roman) {
    const [, acc, numeral, rest] = roman
    const n = numerals.indexOf(numeral.toUpperCase())
    const own = scales[scale], steps = own?.length === 7 ? own : scales.Major
    root = mod12(key + steps[n] + accidental(acc))
    const suffix = normaliseSuffix(rest)
    // Lower case means minor: 'ii7' is m7, 'imaj7' is m(maj7); 'isus4' or 'vii°' fall back.
    quality = numeral === numeral.toLowerCase()
      ? lookupQuality('m' + suffix) ?? lookupQuality(suffix)
      : lookupQuality(suffix)
  } else return unknown()
  if (!quality) return unknown()

  if (bass === root) bass = undefined
  const label = quality.label + (bass === undefined ? '' : '/' + bassName)
  const chord: ParsedChord = {
    root, tones: [...quality.tones], label, degree: degreeOf(root, key, scale), name: keys[root] + label, source,
  }
  if (bass !== undefined) chord.bass = bass
  return chord
}

// Split on whitespace, commas, bars and en/em dashes. A hyphen separates only when the next
// character starts a chord (A–G) or a numeral (optionally with an accidental), so 'C-7' and
// 'C-maj7' stay minor while 'I-IV-V-I' and 'Am-G-C-F' split.
function tokenise(text: string) {
  return text
    .replace(/[–—|,]/g, ' ')
    .split(/\s+/)
    .flatMap(piece => piece.split(/-(?=[A-G]|[#♯b♭]?[IViv])/))
    .filter(piece => piece && !/^-+$/.test(piece))
}

export function parseProgression(text: string, key: number, scale: string) {
  const chords: ParsedChord[] = [], errors: ProgressionError[] = []
  const tokens = tokenise(text)
  for (let index = 0; index < tokens.length; index++) {
    const parsed = parseChord(tokens[index], key, scale)
    if ('error' in parsed) { errors.push({index, source: parsed.source, error: parsed.error}); continue }
    if (chords.length === MAX_CHORDS) {
      errors.push({index, source: parsed.source, error: `Only the first ${MAX_CHORDS} chords are kept`})
      break
    }
    chords.push(parsed)
  }
  return {chords, errors}
}

// steps > 0 lifts the lowest tone an octave per step; steps < 0 drops the highest.
export function invert(tones: number[], steps: number): number[] {
  const out = [...tones].sort((a, b) => a - b)
  if (!out.length) return out
  for (let i = 0; i < Math.abs(steps); i++) {
    if (steps > 0) out.push(out.shift()! + 12)
    else out.unshift(out.pop()! - 12)
    out.sort((a, b) => a - b)
  }
  return out
}

const TONE_MIN = -12, TONE_MAX = 24, MAX_SPAN = 24

function movement(prev: number[], next: number[]) {
  if (prev.length === next.length) return prev.reduce((sum, p, i) => sum + Math.abs(p - next[i]), 0)
  const nearest = (x: number, list: number[]) => Math.min(...list.map(y => Math.abs(x - y)))
  return next.reduce((s, x) => s + nearest(x, prev), 0) + prev.reduce((s, x) => s + nearest(x, next), 0)
}

function candidates(tones: number[]) {
  const base = [...tones].sort((a, b) => a - b)
  const limit = Math.max(MAX_SPAN, base[base.length - 1] - base[0])
  const out: number[][] = []
  for (let k = 0; k < base.length; k++) {
    const inv = invert(base, k)
    for (let octave = -3; octave <= 3; octave++) {
      const c = inv.map(t => t + 12 * octave)
      if (c[0] >= TONE_MIN && c[c.length - 1] <= TONE_MAX && c[c.length - 1] - c[0] <= limit) out.push(c)
    }
  }
  return out
}

const lexical = (a: number[], b: number[]) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}

// For each chord after the first, pick the inversion and octave nearest the previous chord's
// absolute pitches (root + tone). Returned tones stay relative to each chord's own root.
export function voiceLead(chords: {root: number; tones: number[]}[]): number[][] {
  const out: number[][] = []
  let prev: number[] = []
  chords.forEach((chord, i) => {
    let tones = [...chord.tones]
    if (i > 0 && prev.length && tones.length) {
      const prevLow = prev[0]
      const scored = candidates(tones).map(c => {
        const abs = c.map(t => chord.root + t)
        return {c, cost: movement(prev, abs), low: Math.abs(abs[0] - prevLow)}
      })
      scored.sort((a, b) => a.cost - b.cost || a.low - b.low || lexical(a.c, b.c))
      if (scored.length) tones = scored[0].c
    }
    out.push(tones)
    prev = tones.map(t => chord.root + t).sort((a, b) => a - b)
  })
  return out
}

export const progressionExamples: {name: string; text: string}[] = [
  {name: 'Home and away', text: 'I–IV–V–I'},
  {name: 'Pop axis', text: 'I–V–vi–IV'},
  {name: 'Jazz turnaround', text: 'ii7–V7–Imaj7'},
  {name: 'Epic minor', text: 'i–VI–III–VII'},
  {name: 'Folk circle', text: 'Am–G–C–F'},
  {name: 'Open air', text: 'Dm(add9)–B♭maj7–Fadd9–Csus4'},
  {name: 'Fifties', text: 'I–vi–IV–V7'},
]
// A scene's custom chords without the one at position i.
export function withoutChord(s:Score,i:number){
  if(!s.voicings)return undefined
  const result={...s.voicings}
  delete result[i]
  return Object.keys(result).length?result:undefined
}
