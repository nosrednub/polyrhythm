import {ensembleDefaults,paths,type Ensemble} from '../engine/ensemble.ts'
import type {Geometry,Score} from '../engine/score.ts'
import {conversationDefaults} from '../engine/iris.ts'
import {harmonographDefaults} from '../engine/pendulum.ts'
import {pieceDefaults,pieceWork,workScore,pieceHarmony} from '../engine/piece.ts'

const views:Geometry[]=['Orbits','Pendulums','Strings','Ripples','Lissajous','Cascade','Spokes','Plate','Seeds','Epicycles','Orrery','Moiré','Billiards','Farey','Ringing']
const tau=Math.PI*2
function loop(f:(a:number)=>number[],segments=96){
  return Array.from({length:segments+1},(_,j)=>f(j*tau/segments).join(',')).join(' ')
}
export function Glyph({name}:{name:Geometry|Ensemble['path']|'Iris'|'Rosette'|'Wheel'}){
  const dot=(x:number,y:number)=><circle cx={x} cy={y} r="1.9" fill="currentColor" stroke="none"/>
  const drawing=()=>{
    switch(name){
      case 'Orbits':return <>{[5,10,15].map(r=><circle key={r} r={r}/>)}{dot(-10,0)}{dot(9,-12)}</>
      case 'Pendulums':return <>{[-.85,-.38,.1,.58].map(a=>{
        const x=29*Math.sin(a),y=29*Math.cos(a)-15
        return <g key={a}><path d={'M0 -15L'+x+' '+y}/>{dot(x,y)}</g>
      })}</>
      case 'Strings':return <>{[-12,-6,0,6,12].map(x=><g key={x}><path d={'M'+x+' -14v28'}/>{dot(x,10*Math.sin(x/6))}</g>)}</>
      case 'Ripples':return <>{[5,12,20].map(r=><ellipse key={r} rx={r} ry={r*.54}/>)}{dot(0,0)}</>
      case 'Lissajous':return <><polyline points={loop(a=>[17*Math.sin(3*a),13*Math.sin(2*a)])}/>{dot(0,0)}</>
      case 'Cascade':return <>{[-14,-7,0,7,14].map((x,j)=><g key={x}><path d={'M'+x+' '+(j*5-15)+'v6'}/>{dot(x,j*5-9)}</g>)}<path d="M-19 15H19"/></>
      case 'Spokes':return <>{[0,1,2,3,4,5].map(k=>{
        const a=k*Math.PI/3-Math.PI/2,r=[15,9,13,7,15,10][k]
        return <g key={k}><path d={'M'+(3*Math.cos(a)).toFixed(2)+' '+(3*Math.sin(a)).toFixed(2)+'L'+(17*Math.cos(a)).toFixed(2)+' '+(17*Math.sin(a)).toFixed(2)}/>{dot(r*Math.cos(a),r*Math.sin(a))}</g>
      })}</>
      // A square plate, its sand on a figure's lines (the diagonals and a ring), and a wheel at its edge.
      case 'Plate':return <><rect x="-13" y="-13" width="26" height="26"/><path d="M-10 -10L10 10M10 -10L-10 10" strokeWidth="1"/><circle r="6.5" strokeWidth="1"/><circle cx="18" cy="0" r="3.2" strokeWidth="1"/>{dot(14.8,0)}</>
      // A sunflower head: seeds on a golden-angle spiral, the newest one lit.
      case 'Seeds':return <>{Array.from({length:34},(_,n)=>{const r=2.7*Math.sqrt(n+.5),a=n*2.39996-Math.PI/2
        return <circle key={n} cx={(r*Math.cos(a)).toFixed(2)} cy={(r*Math.sin(a)).toFixed(2)} r="1.05" strokeWidth="0" fill="currentColor"/>})}{dot(2.7*Math.sqrt(33.5)*Math.cos(33*2.39996-Math.PI/2),2.7*Math.sqrt(33.5)*Math.sin(33*2.39996-Math.PI/2))}</>
      // Earth's orbit and the pentagram Venus traces on it (13:8 turns), Earth at the top.
      case 'Orrery':return <><circle r="15"/><path d="M0-15L8.8 12.1-14.3-4.6H14.3L-8.8 12.1Z"/>{dot(0,-15)}</>
      // Two ring gratings a little apart: their moiré.
      case 'Moiré':return <>{[3,7,11,15,-3,-7,-11,-15].map(r=><circle key={r} r={Math.abs(r)} cx={r>0?-1.6:1.6} strokeWidth=".8"/>)}{dot(0,-15)}</>
      // A table on its corner and a ball rolling at 2:3.
      case 'Billiards':return <><path d="M0-17L17 0 0 17-17 0Z"/><path d="M0-17L5.7 11.3-8.5 8.5-11.3-5.7 17 0" strokeWidth="1"/>{dot(5.7,11.3)}</>
      // The circles over 0, 1/2, 1/3, 2/3, 1/4 and 3/4, hung from a rim.
      case 'Ringing':return <>{[0,1,2].map(j=><path key={j} d={Array.from({length:37},(_,k)=>{const a=k*Math.PI/18,r=12+4*Math.sin(3*a+j*Math.PI*2/3);return (k?'L':'M')+(r*Math.sin(a)).toFixed(1)+' '+(-r*Math.cos(a)).toFixed(1)}).join('')} strokeWidth="1.1"/>)}{dot(0,-15.5)}</>
      case 'Farey':return <><circle r="16" strokeWidth=".8"/><circle cy="-5.4" r="10.6"/><circle cy="10" r="6"/>{[-1,1].map(d=><g key={d}><circle cx={d*10.8} cy="6.3" r="3.5" strokeWidth="1"/><circle cx={d*13.2} cy="-.5" r="2.6" strokeWidth="1"/></g>)}{dot(0,-16)}</>
      case 'Epicycles':{
        const arm=(a:number)=>[[8.7,1],[4.4,-4],[2.9,6]].reduce((p,[L,n])=>[p[0]+L*Math.sin(n*a),p[1]-L*Math.cos(n*a)],[0,0])
        const joints=[0,1,2,3].map(k=>[[8.7,1],[4.4,-4],[2.9,6]].slice(0,k).reduce((p,[L,n])=>[p[0]+L*Math.sin(n*.5),p[1]-L*Math.cos(n*.5)],[0,0]))
        return <><polyline points={loop(arm,160)} strokeWidth="1"/><polyline points={joints.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ')}/>{dot(joints[3][0],joints[3][1])}</>
      }
      case 'Circle':return <><circle r="15"/>{dot(0,-15)}{dot(15,0)}{dot(0,15)}{dot(-15,0)}</>
      case 'Polygon':return <><polygon points={loop(a=>[16*Math.cos(a),16*Math.sin(a)],8)}/>{dot(0,-16)}</>
      case 'Petals':return <polygon points={loop(a=>{const r=12+4*Math.cos(6*a);return [r*Math.cos(a),r*Math.sin(a)]})}/>
      case 'Star':return <polygon points={loop(a=>{const r=12+4*Math.cos(6*a);return [r*Math.cos(a),r*Math.sin(a)]},12)}/>
      case 'Square':return <><rect x="-14" y="-14" width="28" height="28" rx="4"/><rect x="-7" y="-7" width="14" height="14" rx="2.5"/>{dot(0,-14)}</>
      case 'Rectangle':return <><rect x="-18" y="-11" width="36" height="22" rx="4"/><rect x="-9" y="-5.5" width="18" height="11" rx="2.5"/>{dot(0,-11)}</>
      case 'Cross':return <><path d="M-7-16H7V-7H16V7H7V16H-7V7H-16V-7H-7Z"/>{dot(0,-16)}</>
      case 'Pendulum':return <><path d="M-19 3Q0 23 19 3M0 -15L12 9"/>{dot(12,9)}{dot(0,-15)}</>
      // Rings round a line, seeds on a golden spiral round them.
      case 'Iris':return <>{[4,7,10].map(r=><circle key={r} r={r}/>)}<path d="M0 -3V-12"/>{Array.from({length:13},(_,k)=>{
        const r=12.5+4.2*Math.sqrt(k/12),a=-Math.PI/2+k*2.39996
        return <circle key={k} cx={(r*Math.cos(a)).toFixed(2)} cy={(r*Math.sin(a)).toFixed(2)} r="1.1" fill="currentColor" stroke="none"/>
      })}</>
      // A harmonograph's line: a fifth's figure, turning and shrinking toward the centre.
      case 'Rosette':return <><polyline strokeWidth="1" points={Array.from({length:241},(_,j)=>{
        const t=j/240*6*Math.PI,e=Math.exp(-t*.09)
        return [(17*e*Math.sin(2*t+.6)).toFixed(2),(15*e*Math.sin(3.06*t+1.1)).toFixed(2)].join(',')
      }).join(' ')}/>{dot(17*Math.sin(.6),15*Math.sin(1.1))}</>
      // A score wheel: notes as arcs at their pitch, rings inside rings, and the hand.
      case 'Wheel':return <>{[[6,.2,1.3],[9,1.6,2.6],[12,3.4,4.2],[15,.7,1.9],[17,2.4,3.1]].map(([r,a,b])=><path key={r} strokeWidth="1.6" d={'M'+(r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2)+'A'+r+' '+r+' 0 0 1 '+(r*Math.cos(b)).toFixed(2)+' '+(r*Math.sin(b)).toFixed(2)}/>)}<path d="M0 0V-18" strokeWidth="1"/>{dot(0,-18)}</>
    }
  }
  return <svg viewBox="-25 -20 50 40" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">{drawing()}</svg>
}

// The shape a new layer starts as (Add shape in Layers): its content with that view or path.
// A shape layer holds voices or a pattern, never a Conversation.
export type NewShape=Geometry|Ensemble['path']
export function shapedAs(s:Score,shape:NewShape):Partial<Score>{
  if((views as string[]).includes(shape))return {view:shape as Geometry,ensemble:undefined,savedEnsemble:s.ensemble??s.savedEnsemble}
  const p=s.ensemble??s.savedEnsemble??ensembleDefaults
  return {ensemble:{...p,path:shape as Ensemble['path'],anchors:undefined,anchorGate:undefined},savedEnsemble:undefined}
}
export function AddShapes({add,disabled}:{add:(shape:NewShape)=>void;disabled:boolean}){
  return <>{([['Individual voices',views],['Repeating groups',paths]] as const).map(([family,names])=><div key={family}>
    <small>{family}</small>
    <div className="shapes addTiles">{names.map(v=><button key={v} disabled={disabled} aria-label={'Add '+v} onClick={()=>add(v)}><Glyph name={v}/>{v}</button>)}</div>
  </div>)}</>
}

// talk: whether this layer may be a Conversation (only the main layer; shape layers hold voices or patterns).
export function ShapePalette({score:s,change,inspect,talk=true}:{score:Score;change:(patch:Partial<Score>)=>void;inspect:()=>void;talk?:boolean}){
  const p=s.ensemble??s.savedEnsemble??ensembleDefaults
  // Leaving a Conversation or a Harmonograph keeps it, as savedEnsemble keeps a pattern.
  const talkAway=s.conversation?{conversation:undefined,savedConversation:s.conversation}:{}
  const penAway=s.harmonograph?{harmonograph:undefined,savedHarmonograph:s.harmonograph}:{}
  const pieceAway=s.piece?{piece:undefined,savedPiece:s.piece}:{}
  const away={...talkAway,...penAway,...pieceAway}
  function individual(view?:Geometry){
    change({view:view??s.view,savedEnsemble:s.ensemble??s.savedEnsemble,ensemble:undefined,...away})
    if(view)inspect()
  }
  function repeated(path?:Ensemble['path']){
    change({ensemble:path?{...p,path,anchors:undefined,anchorGate:undefined}:p,savedEnsemble:undefined,...away})
    if(path)inspect()
  }
  function conversation(tile=false){
    change({conversation:s.conversation??s.savedConversation??conversationDefaults,savedConversation:undefined,
      ensemble:undefined,savedEnsemble:s.ensemble??s.savedEnsemble,...penAway,...pieceAway})
    if(tile)inspect()
  }
  function harmonograph(tile=false){
    change({harmonograph:s.harmonograph??s.savedHarmonograph??harmonographDefaults,savedHarmonograph:undefined,
      ensemble:undefined,savedEnsemble:s.ensemble??s.savedEnsemble,...talkAway,...pieceAway})
    if(tile)inspect()
  }
  // Pieces: the first time, the default work brings its key, tempo and chords (Undo restores the scene's own).
  function pieces(tile=false){
    const kept=s.piece??s.savedPiece,w=pieceWork(pieceDefaults.work)!
    change({piece:kept??pieceDefaults,savedPiece:undefined,ensemble:undefined,savedEnsemble:s.ensemble??s.savedEnsemble,...talkAway,...penAway,
      ...kept?{}:{root:w.key,scale:w.scale,bpm:w.bpm,...pieceHarmony(workScore(w.id))}})
    if(tile)inspect()
  }
  const talking=!!s.conversation,pens=!!s.harmonograph,piecing=!!s.piece
  return <div className="shapePalette" role="group" aria-label="Arrangement">
    <button className="family" aria-pressed={!s.ensemble&&!talking&&!pens&&!piecing} onClick={()=>individual()}>Individual voices</button>
    <p>For voices that each turn at a speed of their own. Switching here sets your groups aside and keeps them.</p>
    <div className="shapes">
      {views.map(v=><button key={v} aria-label={'Choose '+v} aria-pressed={!s.ensemble&&!talking&&!pens&&!piecing&&v===(s.view??'Orbits')} onClick={()=>individual(v)}>
        <Glyph name={v}/>{v}</button>)}
    </div>
    <button className="family" aria-pressed={!!s.ensemble} onClick={()=>repeated()}>Repeating groups</button>
    <p>For one phrase in copies that drift apart and meet. Switching here sets your voices aside and keeps them.</p>
    <div className="shapes">
      {paths.map(path=><button key={path} aria-label={'Choose '+path} aria-pressed={s.ensemble?.path===path} onClick={()=>repeated(path)}>
        <Glyph name={path}/>{path}</button>)}
    </div>
    {talk&&<>
      <button className="family" aria-pressed={talking} onClick={()=>conversation()}>Conversation</button>
      <p>Rings that agree make a voice</p>
      <div className="shapes">
        <button aria-label="Choose Iris" aria-pressed={talking} onClick={()=>conversation(true)}><Glyph name="Iris"/>Iris</button>
      </div>
      <button className="family" aria-pressed={pens} onClick={()=>harmonograph()}>Harmonograph</button>
      <p>Pendulums draw, and strike where they cross</p>
      <div className="shapes">
        <button aria-label="Choose Rosette" aria-pressed={pens} onClick={()=>harmonograph(true)}><Glyph name="Rosette"/>Rosette</button>
      </div>
      <button className="family" aria-pressed={piecing} onClick={()=>pieces()}>Pieces</button>
      <p>Piano music: variations, as written, or live</p>
      <div className="shapes">
        <button aria-label="Choose Wheel" aria-pressed={piecing} onClick={()=>pieces(true)}><Glyph name="Wheel"/>Wheel</button>
      </div>
    </>}
  </div>
}
