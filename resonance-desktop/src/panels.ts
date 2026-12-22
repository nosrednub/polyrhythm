// Desktop side panels: the scene rail (left) and the editor (right) can each be hidden for a
// wider stage. Kept per browser, never in the scene. Phones and narrow tablets ignore it.
export type Panel='scene'|'editor'
export type Hidden=Record<Panel,boolean>
const panelKey='resonance.panels.v1'
export function readPanels():Hidden{
  try{
    const v=JSON.parse(localStorage.getItem(panelKey)??'{}')
    return {scene:v?.scene===true,editor:v?.editor===true}
  }catch{return {scene:false,editor:false}}
}
export function writePanels(hidden:Hidden){
  try{localStorage.setItem(panelKey,JSON.stringify(hidden))}catch{/* storage is optional */}
}
// The three-column studio; below this width the panels are sheets above the dock.
export const sidePanels=()=>matchMedia('(min-width:981px)').matches
