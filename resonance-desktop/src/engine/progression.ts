import {chordAt,voicingName,type Score,type Voicing} from './score.ts'
import {parseProgression,voiceLead} from './chords.ts'

// The current progression as editable text: custom voicings keep their names,
// scale chords use the names shown in the chord menus.
export function progressionText(s:Score){
  return (s.progression??[]).map((degree,i)=>{
    const v=s.voicings?.[i]
    return v?voicingName(v).replace(' *',''):chordAt({...s,voicings:undefined,progression:[degree]},0).name
  }).join(' – ')
}

// Turn written chords into the score's existing shape: one scale degree per
// step plus a custom voicing for every step, so playback, seek and saving
// follow the same paths as hand-edited chords.
export function applyProgression(s:Score,text:string,smooth:boolean):Partial<Score>|undefined{
  const {chords,errors}=parseProgression(text,s.root,s.scale)
  if(errors.length||!chords.length)return undefined
  const tones=smooth?voiceLead(chords):chords.map(c=>c.tones)
  const voicings:Record<number,Voicing>={}
  chords.forEach((c,i)=>{
    voicings[i]={root:c.root,tones:tones[i],label:c.label,...(c.bass===undefined?{}:{bass:c.bass})}
  })
  return {progression:chords.map(c=>c.degree),voicings,savedProgression:undefined}
}
