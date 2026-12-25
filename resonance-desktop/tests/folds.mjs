// The editor's folds (src/components/Fold.tsx) for the browser suites: most tests drive the controls
// inside, so their pages start with every fold open, as someone who opened them would find them.
// A test about the folds themselves, Jump to or Find a tool passes `folded` to start as someone new.
const names=['More rhythm','More levels','Echo & space','All sounds','More pitch','Bass & pad','More voice','More view','More light','Pitch & cues',
  'Strike points','Cycle & tempo','Over time','Chords','Melody','MIDI','Movement','Color & light','Your recording','Variations','Piece sound']
export const openFolds=page=>page.addInitScript(names=>{
  try{if(!localStorage.getItem('resonance.folds.v1'))localStorage.setItem('resonance.folds.v1',JSON.stringify(names))}catch{/* no storage here */}
},names)
export const folded=()=>{if(!sessionStorage.folded){sessionStorage.folded=1;localStorage.setItem('resonance.folds.v1','[]')}}
