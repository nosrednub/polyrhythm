import test from 'node:test'
import assert from 'node:assert/strict'
import {parseChord, parseProgression, invert, voiceLead, progressionExamples} from '../src/engine/chords.ts'
import {keys} from '../src/engine/score.ts'

const C = 0, D = 2
const chord = (token, key = C, scale = 'Major') => {
  const c = parseChord(token, key, scale)
  assert.ok(!('error' in c), `${token} should parse: ${c.error}`)
  return c
}
const names = (text, key = C, scale = 'Major') => {
  const p = parseProgression(text, key, scale)
  assert.deepEqual(p.errors, [])
  return p.chords.map(c => c.name)
}
const abs = c => c.tones.map(t => c.root + t)

test('triads, sixths, sus and power chords', () => {
  const cases = {
    C: [[0, 4, 7], ''], Cm: [[0, 3, 7], 'm'], Cmin: [[0, 3, 7], 'm'], 'C-': [[0, 3, 7], 'm'],
    Cdim: [[0, 3, 6], 'dim'], 'C°': [[0, 3, 6], 'dim'], Co: [[0, 3, 6], 'dim'],
    Caug: [[0, 4, 8], 'aug'], 'C+': [[0, 4, 8], 'aug'],
    Csus2: [[0, 2, 7], 'sus2'], Csus4: [[0, 5, 7], 'sus4'], Csus: [[0, 5, 7], 'sus4'],
    C5: [[0, 7], '5'], C6: [[0, 4, 7, 9], '6'], Cm6: [[0, 3, 7, 9], 'm6'],
    'C6/9': [[0, 4, 7, 9, 14], '6/9'], C69: [[0, 4, 7, 9, 14], '6/9'],
  }
  for (const [token, [tones, label]] of Object.entries(cases)) {
    const c = chord(token)
    assert.deepEqual([c.root, c.tones, c.label, c.name, c.source], [0, tones, label, 'C' + label, token], token)
    assert.equal(c.bass, undefined, token)
  }
})

test('sevenths and their aliases', () => {
  const cases = {
    C7: [[0, 4, 7, 10], '7'],
    Cmaj7: [[0, 4, 7, 11], 'maj7'], CM7: [[0, 4, 7, 11], 'maj7'], 'CΔ': [[0, 4, 7, 11], 'maj7'],
    'CΔ7': [[0, 4, 7, 11], 'maj7'], Cma7: [[0, 4, 7, 11], 'maj7'], CMaj7: [[0, 4, 7, 11], 'maj7'],
    Cm7: [[0, 3, 7, 10], 'm7'], Cmin7: [[0, 3, 7, 10], 'm7'], 'C-7': [[0, 3, 7, 10], 'm7'],
    CmMaj7: [[0, 3, 7, 11], 'm(maj7)'], 'Cm(maj7)': [[0, 3, 7, 11], 'm(maj7)'],
    Cm7b5: [[0, 3, 6, 10], 'm7♭5'], 'Cm7♭5': [[0, 3, 6, 10], 'm7♭5'], 'Cø': [[0, 3, 6, 10], 'm7♭5'], 'Cø7': [[0, 3, 6, 10], 'm7♭5'],
    Cdim7: [[0, 3, 6, 9], 'dim7'], 'C°7': [[0, 3, 6, 9], 'dim7'], Co7: [[0, 3, 6, 9], 'dim7'],
    C7sus4: [[0, 5, 7, 10], '7sus4'],
  }
  for (const [token, [tones, label]] of Object.entries(cases)) {
    const c = chord(token)
    assert.deepEqual([c.tones, c.label], [tones, label], token)
  }
  // M7 and m7 must not be confused
  assert.notDeepEqual(chord('CM7').tones, chord('Cm7').tones)
})

test('added tones and extensions', () => {
  const cases = {
    Cadd9: [[0, 4, 7, 14], 'add9'], Cadd2: [[0, 4, 7, 14], 'add9'],
    Cmadd9: [[0, 3, 7, 14], 'm(add9)'], 'Cm(add9)': [[0, 3, 7, 14], 'm(add9)'],
    C9: [[0, 4, 7, 10, 14], '9'], Cmaj9: [[0, 4, 7, 11, 14], 'maj9'], Cm9: [[0, 3, 7, 10, 14], 'm9'],
    C11: [[0, 7, 10, 14, 17], '11'], Cm11: [[0, 3, 7, 10, 14, 17], 'm11'],
    C13: [[0, 4, 7, 10, 14, 21], '13'], Cmaj13: [[0, 4, 7, 11, 14, 21], 'maj13'], Cm13: [[0, 3, 7, 10, 14, 21], 'm13'],
    C7b9: [[0, 4, 7, 10, 13], '7♭9'], 'C7♭9': [[0, 4, 7, 10, 13], '7♭9'],
    'C7#9': [[0, 4, 7, 10, 15], '7♯9'], 'C7♯9': [[0, 4, 7, 10, 15], '7♯9'],
    'C m ( add9 )': [[0, 3, 7, 14], 'm(add9)'],
  }
  for (const [token, [tones, label]] of Object.entries(cases)) {
    const c = chord(token)
    assert.deepEqual([c.tones, c.label], [tones, label], token)
  }
})

test('every label fits the 16-character voicing limit and tones stay in range', () => {
  for (const token of ['Cm(maj7)/F♯', 'B♭maj13/A♭', 'F♯m(add9)/C♯', 'E♭7sus4/D♭']) {
    const c = chord(token)
    assert.ok(c.label.length <= 16, c.label)
    assert.ok(c.tones.every(t => Number.isInteger(t) && t >= -24 && t <= 48))
  }
})

test('enharmonic roots share a pitch class and are spelt with score keys', () => {
  for (const t of ['C#', 'C♯', 'Db', 'D♭']) assert.equal(chord(t).root, 1, t)
  assert.equal(chord('Db').name, keys[1])
  assert.equal(chord('Cb').root, 11)
  assert.equal(chord('B#').root, 0)
  assert.equal(chord('Bbm7').name, 'B♭m7')
  assert.equal(chord('A♭maj7').name, 'A♭maj7')
})

test('slash chords keep the chord and set a separate bass', () => {
  const ce = chord('C/E')
  assert.deepEqual([ce.root, ce.tones, ce.bass, ce.label, ce.name], [0, [0, 4, 7], 4, '/E', 'C/E'])
  const am = chord('Am7/G')
  assert.deepEqual([am.root, am.bass, am.label, am.name], [9, 7, 'm7/G', 'Am7/G'])
  assert.equal(chord('D/F#').label, '/F♯')
  assert.equal(chord('C6/9/E').label, '6/9/E')
  const same = chord('C/C')
  assert.equal(same.bass, undefined)
  assert.equal(same.label, '')
})

test('roman numerals follow the scale: D minor uses its own degrees', () => {
  assert.deepEqual(names('i VI III VII', D, 'Minor'), ['Dm', 'B♭', 'F', 'C'])
  assert.deepEqual(names('I IV V I', D, 'Minor'), ['D', 'G', 'A', 'D'])
  assert.deepEqual(names('I ii iii IV V vi vii°', C, 'Major'), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'])
  assert.deepEqual(names('i VI III VII', D, 'Major'), ['Dm', 'B', 'F♯', 'C♯'])
  // non-heptatonic scales fall back to Major degrees
  assert.deepEqual(names('I IV V vi', C, 'Pentatonic'), ['C', 'F', 'G', 'Am'])
})

test('roman accidentals, qualities and suffixes', () => {
  const bVII = chord('bVII')
  assert.deepEqual([bVII.root, bVII.tones, bVII.name], [10, [0, 4, 7], 'B♭'])
  assert.equal(chord('♭III').name, 'E♭')
  assert.equal(chord('#iv°').name, 'F♯dim')
  assert.equal(chord('♯iv°').root, 6)
  const cases = {
    V7: ['G7', [0, 4, 7, 10]], ii7: ['Dm7', [0, 3, 7, 10]], Imaj7: ['Cmaj7', [0, 4, 7, 11]],
    vi9: ['Am9', [0, 3, 7, 10, 14]], 'vii°7': ['Bdim7', [0, 3, 6, 9]], 'viiø7': ['Bm7♭5', [0, 3, 6, 10]],
    'viiø': ['Bm7♭5', [0, 3, 6, 10]], vii7b5: ['Bm7♭5', [0, 3, 6, 10]],
    IVadd9: ['Fadd9', [0, 4, 7, 14]], Vsus4: ['Gsus4', [0, 5, 7]], 'III+': ['Eaug', [0, 4, 8]],
    imaj7: ['Cm(maj7)', [0, 3, 7, 11]], im7: ['Cm7', [0, 3, 7, 10]], isus4: ['Csus4', [0, 5, 7]],
    iiadd9: ['Dm(add9)', [0, 3, 7, 14]], viidim: ['Bdim', [0, 3, 6]], IM7: ['Cmaj7', [0, 4, 7, 11]],
    'V/B': ['G/B', [0, 4, 7]],
  }
  for (const [token, [name, tones]] of Object.entries(cases)) {
    const c = chord(token)
    assert.deepEqual([c.name, c.tones], [name, tones], token)
  }
  assert.ok('error' in parseChord('Iv', C, 'Major'), 'mixed case numerals are rejected')
})

test('degree is the scale position of the root, or the nearest one below', () => {
  assert.deepEqual(parseProgression('i VI III VII', D, 'Minor').chords.map(c => c.degree), [0, 5, 2, 6])
  assert.deepEqual(parseProgression('C F G Am', C, 'Major').chords.map(c => c.degree), [0, 3, 4, 5])
  assert.equal(chord('Db').degree, 0)
  assert.equal(chord('bVII').degree, 5)
  // degree uses the current scale even when romans fall back to Major
  assert.equal(chord('V', C, 'Pentatonic').degree, 3)
})

test('hyphens separate numerals and names but C-7 stays minor seventh', () => {
  assert.deepEqual(names('I-IV-V-I'), ['C', 'F', 'G', 'C'])
  assert.deepEqual(names('C-7 F7'), ['Cm7', 'F7'])
  assert.deepEqual(names('Am-G-C-F'), ['Am', 'G', 'C', 'F'])
  assert.deepEqual(names('ii7-V7-Imaj7'), ['Dm7', 'G7', 'Cmaj7'])
  assert.deepEqual(names('I-bVII-IV'), ['C', 'B♭', 'F'])
  assert.deepEqual(names('C - F'), ['C', 'F'])
  assert.deepEqual(names('C–F—G | Am, Dm'), ['C', 'F', 'G', 'Am', 'Dm'])
  assert.deepEqual(names('C-maj7'), ['Cm(maj7)'])
})

test('errors carry the token index and the bad source', () => {
  const p = parseProgression('C Xyz G Cfoo', C, 'Major')
  assert.deepEqual(p.chords.map(c => c.name), ['C', 'G'])
  assert.deepEqual(p.errors.map(e => [e.index, e.source]), [[1, 'Xyz'], [3, 'Cfoo']])
  assert.equal(p.errors[0].error, 'Unknown chord “Xyz”')
  const one = parseChord('Hm', C, 'Major')
  assert.deepEqual(one, {error: 'Unknown chord “Hm”', source: 'Hm'})
  assert.ok('error' in parseChord('', C, 'Major'))
  assert.ok(parseChord('am', C, 'Major').error.length < 60)
  assert.deepEqual(parseProgression('   ', C, 'Major'), {chords: [], errors: []})
})

test('progressions are capped at 64 chords', () => {
  const p = parseProgression(Array(70).fill('C').join(' '), C, 'Major')
  assert.equal(p.chords.length, 64)
  assert.equal(p.errors.length, 1)
  assert.equal(p.errors[0].index, 64)
})

test('invert rotates close voicings and round-trips', () => {
  assert.deepEqual(invert([0, 4, 7], 1), [4, 7, 12])
  assert.deepEqual(invert([0, 4, 7], 2), [7, 12, 16])
  assert.deepEqual(invert([0, 4, 7], -1), [-5, 0, 4])
  assert.deepEqual(invert([7, 0, 4], 0), [0, 4, 7])
  for (const tones of [[0, 4, 7], [0, 3, 7, 10], [0, 4, 7, 11], [0, 3, 6, 9]])
    for (const n of [-3, -1, 1, 2, 4]) assert.deepEqual(invert(invert(tones, n), -n), tones, `${tones} ${n}`)
  const input = [0, 4, 7]
  invert(input, 2)
  assert.deepEqual(input, [0, 4, 7], 'input is not mutated')
})

test('voice leading keeps common tones and moves less than root position', () => {
  const [c, f, g] = ['C', 'F', 'G'].map(t => chord(t))
  const [c0, f1] = voiceLead([c, f]).map((tones, i) => abs({root: [c, f][i].root, tones}))
  assert.deepEqual(c0, [0, 4, 7], 'first chord unchanged')
  assert.ok(f1.includes(0), `C stays from C to F: ${f1}`)
  const g1 = voiceLead([c, g])[1].map(t => g.root + t)
  assert.ok(g1.includes(7), `G stays from C to G: ${g1}`)

  const seq = [c, f, g, c]
  const led = voiceLead(seq).map((tones, i) => ({root: seq[i].root, tones}))
  const movement = list => list.slice(1).reduce((sum, ch, i) => {
    const a = abs(list[i]).sort((x, y) => x - y), b = abs(ch).sort((x, y) => x - y)
    return sum + a.reduce((s, x, j) => s + Math.abs(x - b[j]), 0)
  }, 0)
  assert.ok(movement(led) < movement(seq), `${movement(led)} < ${movement(seq)}`)
  assert.ok(abs(led[1]).includes(0), 'C is held into the F chord')
})

test('voice leading respects tone bounds, handles size changes and is deterministic', () => {
  const p = parseProgression('Dm(add9) B♭maj7 Fadd9 Csus4 G13 C5 Am7/G E7♯9 F#m7b5 Bdim7', C, 'Major')
  assert.deepEqual(p.errors, [])
  const a = voiceLead(p.chords), b = voiceLead(p.chords)
  assert.deepEqual(a, b)
  assert.equal(a.length, p.chords.length)
  assert.deepEqual(a[0], p.chords[0].tones)
  a.slice(1).forEach((tones, i) => {
    const ch = p.chords[i + 1]
    assert.equal(tones.length, ch.tones.length)
    assert.ok(tones.every(t => t >= -12 && t <= 24), `${ch.name}: ${tones}`)
    assert.ok(Math.max(...tones) - Math.min(...tones) <= 24, `${ch.name} span`)
    const pcs = new Set(tones.map(t => ((t % 12) + 12) % 12)), want = new Set(ch.tones.map(t => t % 12))
    assert.deepEqual(pcs, want, `${ch.name} keeps its pitch classes`)
  })
  assert.deepEqual(voiceLead([]), [])
  const input = p.chords.map(c => [...c.tones])
  voiceLead(p.chords)
  assert.deepEqual(p.chords.map(c => c.tones), input, 'inputs are not mutated')
})

test('examples all parse in several keys and scales', () => {
  assert.ok(progressionExamples.length >= 7)
  const texts = progressionExamples.map(e => e.text)
  for (const t of ['I–IV–V–I', 'I–V–vi–IV', 'ii7–V7–Imaj7', 'i–VI–III–VII', 'Am–G–C–F', 'Dm(add9)–B♭maj7–Fadd9–Csus4', 'I–vi–IV–V7'])
    assert.ok(texts.includes(t), t)
  for (const e of progressionExamples) {
    assert.ok(e.name.length > 0)
    for (const [key, scale] of [[0, 'Major'], [2, 'Minor'], [7, 'Dorian'], [9, 'Pentatonic']]) {
      const p = parseProgression(e.text, key, scale)
      assert.deepEqual(p.errors, [], `${e.text} in ${keys[key]} ${scale}`)
      assert.ok(p.chords.length >= 3)
    }
  }
  assert.deepEqual(names('Am–G–C–F', 5, 'Minor'), ['Am', 'G', 'C', 'F'])
})

test('open colours: ♯11, sus2 sevenths, add11, 9sus4, 13sus4 and minor 6/9', () => {
  const cases = {
    'Cmaj7♯11': [[0, 4, 7, 11, 18], 'maj7♯11'], 'Cmaj7#11': [[0, 4, 7, 11, 18], 'maj7♯11'], 'CM7#11': [[0, 4, 7, 11, 18], 'maj7♯11'],
    'Cmaj9♯11': [[0, 4, 7, 11, 14, 18], 'maj9♯11'], 'CΔ9#11': [[0, 4, 7, 11, 14, 18], 'maj9♯11'],
    Cmaj7sus2: [[0, 2, 7, 11], 'maj7sus2'],
    Cadd11: [[0, 4, 7, 17], 'add11'], Cadd4: [[0, 4, 7, 17], 'add11'],
    'Cm(add11)': [[0, 3, 7, 17], 'm(add11)'], Cmadd11: [[0, 3, 7, 17], 'm(add11)'],
    'Cm7(add11)': [[0, 3, 7, 10, 17], 'm7(add11)'],
    C9sus4: [[0, 5, 7, 10, 14], '9sus4'], C9sus: [[0, 5, 7, 10, 14], '9sus4'],
    C13sus4: [[0, 5, 7, 10, 14, 21], '13sus4'],
    'Cm6/9': [[0, 3, 7, 9, 14], 'm6/9'], Cm69: [[0, 3, 7, 9, 14], 'm6/9'],
  }
  for (const [token, [tones, label]] of Object.entries(cases)) {
    const c = chord(token)
    assert.deepEqual([c.root, c.tones, c.label, c.name], [0, tones, label, 'C' + label], token)
    assert.ok(c.label.length <= 16, token)
  }
  assert.equal(chord('Fmaj9♯11/C').label, 'maj9♯11/C')
  assert.equal(chord('Cm6/9/E♭').bass, 3)
  // Lower-case numerals read the new minor qualities; upper case stays major.
  assert.deepEqual(names('vi6/9 IVmaj7♯11 iiadd11 V9sus4'), ['Am6/9', 'Fmaj7♯11', 'Dm(add11)', 'G9sus4'])
  // The written name of every new quality parses back to itself in every key.
  for (let key = 0; key < 12; key++)
    for (const label of ['maj7♯11', 'maj9♯11', 'maj7sus2', 'add11', 'm(add11)', 'm7(add11)', '9sus4', '13sus4', 'm6/9'])
      assert.equal(chord(keys[key] + label).name, keys[key] + label)
})
