// What the studio needs of the Guide before the Guide itself loads (components/Guide.tsx, through
// parts.tsx): the step this browser is on, each step's tab, and which steps point at the scene rail.
// Design opens Edit shapes. tests/features.test.mjs holds these to the steps in Guide.tsx.
export const guideTabs='Feel Feel Feel Parts Visuals Rhythm Rhythm Rhythm Music Parts Music Mix Mix Rhythm Design Feel Feel'.split(' ')
export const guideRail=[0,6,7,9,13,14,15]
const key='resonance.guide.v1'
export function readGuide(){
  try{
    const step=Number(localStorage.getItem(key))
    return Number.isInteger(step)&&step>=-1&&step<guideTabs.length?step:0
  }catch{return 0}
}
export function remember(step:number){
  try{localStorage.setItem(key,String(step))}catch{/* storage is optional */}
}
export function guideTab(step:number){return guideTabs[step]??'Rhythm'}
// Steps that point at the scene rail (shapes, Layers, Composition, Favorite) show it if it was hidden.
export const guideNamesScene=(step:number)=>guideRail.includes(step)
