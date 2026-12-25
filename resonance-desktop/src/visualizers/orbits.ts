import {artClock,artLayers,artTransform,type ArtLayer} from '../engine/art.ts'
import type {PaintShape} from './pick.ts'
import {drawEnsemble} from './ensemble.ts'
import {stageView,type LensView} from './registry.ts'
import {talkNow} from '../engine/voice.ts'
import {penNow} from '../engine/harmonograph.ts'
import {pieceNow} from '../engine/pieces.ts'
import {population} from '../engine/ensemble.ts'
import {playbackBpm,chordAt,chordLength,palettes,randomAt,timeLabel,note,playsStep} from '../engine/score.ts'
import {crossings,orbitShape,sharesTurn,targetTurns,sweepRate,type Crossing,pathCircle,heardMeeting,phase,turnPlaces,alignClock,pieceReturn} from '../engine/rhythm.ts'
import {seen,between} from '../engine/unfold.ts'
import {swellGlow} from '../engine/swell.ts'
import type {Player} from '../engine/audio.ts'
import {voiceLanes,spokeLanes,plateLanes,seedLanes,voiceSlots,voiceGroup,laneLocal,lanePoint,applyFrame,pale,crowd,trailSteps,trackPoint,trackSize,traceTrack,type Lane,type Track} from './lanes.ts'
import {drawBody} from './body.ts'
import {DetailGovernor,detailCaps,alignGlow,holdStill} from './detail.ts'

// every and meet (the studio's readouts): how often the full alignment comes round, and who meets next.
export function mountOrbits(canvas:HTMLCanvasElement,player:Player,timer:HTMLElement,progress:HTMLElement,fixed=false,partial?:HTMLElement,chordLabel?:HTMLElement,
  // missed: a click no voice took, and how to draw one shape alone on another canvas (pick.ts).
  lines?:{every?:HTMLElement;meet?:HTMLElement},missed?:(e:MouseEvent,x:number,y:number,paint:PaintShape)=>void){
  const view=canvas.ownerDocument?.defaultView
  const frame=view?view.requestAnimationFrame.bind(view):requestAnimationFrame
  const screen=canvas.getContext('2d')!,tau=2*Math.PI
  // Where the drawing goes: the stage, through the lens while the figure moves, or the sheet Echo copies.
  let c=screen,sheet:HTMLCanvasElement|undefined
  let w=0,h=0,id=0,last='',points:number[][]=[]
  // Detail (detail.ts): Auto steps down while frames run long. Captures always draw in full.
  const governor=new DetailGovernor(),touch=view?.matchMedia?.('(pointer:coarse)')
  let detail=0,stamped=-1
  // Size the backing store to the CSS box at the device pixel ratio (capped at 2 for fill
  // cost) and set the matching transform. Run on every frame as well as on resize: iOS
  // Safari can discard and restore a canvas (memory pressure, background tabs), which
  // resets its transform, and a missed resize (rotation, toolbar collapse, a reflowed
  // transport row) would otherwise draw at the wrong scale until the next one.
  // A fixed canvas (video capture) keeps the size its owner gave it, at scale 1.
  function fit(){
    if(fixed){w=canvas.width;h=canvas.height;c.setTransform(1,0,0,1,0,0);return}
    const d=Math.min(view?.devicePixelRatio??devicePixelRatio,touch?.matches?detailCaps.touchDpr[detail]:2)
    const cw=canvas.clientWidth,ch=canvas.clientHeight,bw=Math.round(cw*d),bh=Math.round(ch*d)
    if(canvas.width!==bw)canvas.width=bw
    if(canvas.height!==bh)canvas.height=bh
    w=cw;h=ch
    c.setTransform(cw?bw/cw:d,0,0,ch?bh/ch:d,0,0)
  }
  const resize=new ResizeObserver(fit)
  if(fixed)fit()
  else resize.observe(canvas)
  const stars=Array.from({length:300},(_,i)=>[randomAt(2,i),randomAt(5,i),randomAt(9,i)])
  function disk(x:number,y:number,r:number,fill:string|CanvasGradient){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  }
  function bloom(x:number,y:number,r:number,col:string,alpha:number){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,col+'00')
    c.globalAlpha=alpha;disk(x,y,r,g);c.globalAlpha=1
  }
  // Filaments move in playback seconds, even through a very slow cycle.
  // Changes in the root bend the folds and launch a widening wave.
  function currents(seconds:number,period:number,depth:number,root:number,since:number,R:number){
    if(!depth)return
    c.save()
    c.globalCompositeOperation='screen'
    const travel=seconds/(period*2)
    const pitch=tau*root/12
    const tint='#'+['649394','9d829b','81b8bc','939ac1','90aca0','b09776','7998ba','778db7','9e8098','8bb5ba','cb995f','a295bb'][Math.round(root+120)%12]
    for(let j=0;j<2;j++){
      const age=(travel+.23+j*.5)%1
      const strength=depth*Math.sin(Math.PI*age)**1.5
      const x=w*(1.64*age-.32)
      const y=h*(.5+.21*Math.sin(tau*age+j*Math.PI+pitch*.3))
      const spin=age*tau+j*2.1
      c.save()
      c.translate(x,y)
      c.rotate(.43*Math.sin(spin)+j*.7)
      bloom(0,0,R*1.55,tint,strength*.29)
      c.strokeStyle=tint
      const filaments=detailCaps.filaments[detail]
      for(let k=0;k<filaments;k++){
        const f=k/(filaments-1)
        c.globalAlpha=strength*(.075+.18*Math.sin(f*Math.PI)**3)
        c.lineWidth=.75
        c.beginPath()
        for(let m=0;m<=116;m++){
          const a=tau*m/116
          const r=R*(.69+.46*f+.13*Math.sin(3*a+spin+pitch)+.09*Math.sin(5*a-spin+2*f))
          c.lineTo(1.1*r*Math.cos(a+f*.6),r*(.48*Math.sin(a)+.34*Math.sin(2*a+f*2+spin)))
        }
        c.stroke()
      }
      c.restore()
    }
    if(since<14){
      const u=since/14
      c.strokeStyle=tint
      for(let i=0;i<9;i++){
        c.globalAlpha=.31*depth*(1-u)**2*Math.min(1,since)*flash
        c.lineWidth=1
        c.beginPath()
        c.ellipse(w/2,h/2,R*(.15+u*2+i*.036),R*(.12+u*1.6+i*.029),pitch,0,tau)
        c.stroke()
      }
    }
    c.restore()
  }
  // Cache a short window of the same events the audio scheduler will consume.
  const forecasts=new Map<number,{list:Crossing[];until:number;previous:number;source:Player['score']}>()
  let auditionPoints:number[][]=[],paint:PaintShape=()=>{}
  // Motion (lens.ts): turns this canvas's figure, once a scene here has moved.
  let turning:ReturnType<LensView['follow']>|undefined
  // Plate, Seeds, Epicycles and Billiards: what each layer's view keeps between frames on this canvas (its
  // window of strikes, plate.ts plateRecent, and Epicycles' paths).
  const plateCaches=new Map<number,unknown>(),seedCaches=new Map<number,unknown>(),armCaches=new Map<number,unknown>(),tableCaches=new Map<number,unknown>()
  // Night (not captures): a lower frame rate, softer strike flashes, an optional black
  // background, and no drawing at all once its timer has faded the picture to black.
  let flash=1,drawn=-Infinity
  // What plays (Night's version of the scene while Night is on); stand-in players may only have a score.
  const shown=()=>player.played??player.score
  function draw(stamp?:number){
    id=frame(draw)
    const night=fixed?undefined:player.night
    if(night){
      if(night.ended)return
      if(stamp!==undefined){
        if(stamp-drawn<1000/night.picture.fps-4)return
        drawn=stamp
      }
    }
    flash=night?.picture.flash??1
    // Frame times feed Auto, except under Night's own lower frame rate.
    if(!fixed&&stamp!==undefined){
      detail=governor.feed(night&&night.picture.fps<60||stamped<0?0:stamp-stamped)
      stamped=stamp
    }
    fit()
    if(!w||!h)return
    c.globalAlpha=1;c.globalCompositeOperation='source-over'
    const s=shown(),bpm=playbackBpm(s),b=fixed||!player.heardBeat?player.beat():player.heardBeat(),R=Math.min(w,h)*.436
    // A Conversation counts down to its release, and counts the notes said.
    const talk=s.conversation?talkNow(s,b):undefined
    // A Harmonograph counts down to its next swing, and counts the drawings.
    const pen=s.harmonograph?penNow(s,b):undefined
    // A piece counts down to its next ground (or its start again), and counts the passes.
    const ground=s.piece?pieceNow(s,b):undefined
    // The alignment clock (rhythm.ts alignClock): under View rhythm the count runs to the first
    // strike after the return; with several shapes, to when every shape is back at its start.
    const clock=alignClock(s,b),{period,lap}=clock
    const label=clock.exact?timeLabel((period-lap)*60/bpm):'Free'
    if(label!==last){timer.textContent=last=label}
    if(lines?.every){
      const piece=clock.exact&&!talk&&!pen&&!ground&&!s.ensemble?pieceReturn(s,period):period
      const every=clock.exact?'every '+timeLabel(period*60/bpm)+(clock.all?'':' · main shape'):'no exact return'
      const chords=piece&&piece!==period?timeLabel(piece*60/bpm):''
      const key=every+chords
      if(lines.every.dataset.key!==key){
        lines.every.dataset.key=key
        lines.every.replaceChildren(every,...chords?[Object.assign(lines.every.ownerDocument.createElement('span'),{textContent:' · with chords '+chords})]:[])
      }
    }
    if(partial&&talk){
      const value=talk.said+' / '+talk.clock.S*talk.clock.N
      if(partial.textContent!==value)partial.textContent=value
      partial.title='Conversation '+(talk.n+1)+' · seed '+talk.talk.seed
    }else if(partial&&ground){
      const p=s.piece!,arc=p.rounds&&!p.path?ground.n%5+1+' of 5':'',value=arc||p.path==='Play'?arc||String(ground.n+1):ground.n?String(ground.n):'Ground'
      if(partial.textContent!==value)partial.textContent=value
      partial.title=arc?'Round '+arc:p.path==='Play'?'Time through '+(ground.n+1):ground.n?'Variation '+ground.n+' · '+ground.scene.active+' voices':'The ground alone'
    }else if(partial&&pen){
      const value=String(pen.n+1)
      if(partial.textContent!==value)partial.textContent=value
      partial.title='Drawing '+(pen.n+1)+' · seed '+pen.scene.drawing.seed
    }else if(partial&&s.ensemble){
      const value=String(population(s.ensemble))
      if(partial.textContent!==value)partial.textContent=value
      partial.title='Groups × copies × notes'
    }else if(partial){
      const next=heardMeeting(s,b)
      const value=next?timeLabel((next.beat-b)*60/bpm):next===null?'None':'—'
      const hint=next?'Voices '+next.voices.join(', ')+('gate' in next?': they line up at the gate and the count runs to the first of their strikes':''):next===null?'No partial meeting before full alignment':'Available with regular, aligned timing'
      if(partial.textContent!==value)partial.textContent=value
      if(partial.title!==hint)partial.title=hint
      // Who meets: two or three voices by number, more as a count (the tip lists them all).
      const v=next?.voices??[],who=!next?'':v.length>3?v.length+' voices meet':v.length>1?'voices '+v.slice(0,-1).join(', ')+' & '+v.at(-1):'voice '+v.join('')
      if(lines?.meet&&lines.meet.textContent!==who){lines.meet.textContent=who;lines.meet.title=next?hint:''}
    }else if(lines?.meet&&lines.meet.textContent)lines.meet.textContent=''
    progress.style.transform='scaleX('+lap/period+')'
    c.fillStyle=night?.picture.black?'#000':'#090e15'
    c.fillRect(0,0,w,h)
    // The Lake paints its own sky and moves its own eye (lake.ts).
    const lake=s.piece?.view==='Lake'
    const back=s.backdrop&&!lake?stageView('backdrop'):undefined,still=holdStill.on
    if(s.progression?.length){
      const current=chordAt(s,b),hold=!Number.isFinite(current.end)
      const next=hold?current:chordAt(s,current.end)
      const label=current.name+(hold?' · held':'   →   '+next.name+'   ·   '+timeLabel((current.end-b)*60/bpm))
      if(chordLabel&&chordLabel.textContent!==label)chordLabel.textContent=label
      // Overlapping pools of light follow the same chord boundaries as the bass.
      const t=current.position*tau/s.progression.length
      const prev=chordAt(s,Math.max(0,current.start-1e-6))
      const since=Math.max(0,b-current.start)*60/bpm
      const mix=Math.min(1,since/2.8)
      const root=current.index===0?current.bass:prev.bass+(current.bass-prev.bass)*mix
      if(!back)currents(player.elapsed(),s.currentPeriod??48,(s.currentDepth??50)/100,root,since,R)
      for(const [root,alpha] of [[prev.bass,1-mix],[current.bass,mix]]){
        const angle=tau*(root%12)/12
        const col=['#456888','#616193','#387b86','#587977','#686998','#976c58','#84765e','#557987','#666291','#557f8a','#936e50','#805e69'][root%12]
        bloom(w*(.5+.34*Math.sin(angle+t)),h*(.5+.32*Math.cos(angle-t)),R*2.6,col,(back?.3:.44)*alpha)
      }
      c.save()
      c.lineWidth=.65
      const waves=back?0:detailCaps.waves[detail]
      for(let j=0;j<waves;j++){
        const z=j/waves
        c.strokeStyle='#b0cddf'
        c.globalAlpha=.025+.045*Math.sin(Math.PI*z)
        c.beginPath()
        for(let x=0;x<=100;x++){
          const f=x/100
          const y=.54+.18*Math.sin(f*5+t+z)+.11*Math.sin(f*8-t*.75-z*2)+.27*(z-.5)
          c.lineTo(f*w,h*y)
        }
        c.stroke()
      }
      c.restore()
    }else{
      if(chordLabel)chordLabel.textContent=''
      if(!back)currents(player.elapsed(),s.currentPeriod??48,(s.currentDepth??50)/100,s.root,Infinity,R)
    }
    for(let j=0;j<Math.round((s.stars??100)*3*detailCaps.stars[detail]);j++){
      const [x,y,a]=stars[j]
      disk(x*w,y*h,a*.85+.18,'#c7dcff55')
    }
    bloom(w/2,h/2,R*1.25,'#244c77',.23)
    // A chord swell opens as light from the middle of the stage, and fades with its sound.
    const swell=swellGlow(s,b)
    if(swell.level)bloom(w/2,h/2,R*(.7+1.2*swell.open),'#c39a5c',.34*swell.level*flash)
    // Echo copies the figure, so the figure is drawn on a sheet of its own first.
    if(back&&s.backdrop==='Echo')sheet??=canvas.ownerDocument?.createElement('canvas')
    const echo=back&&s.backdrop==='Echo'&&sheet
    if(back&&s.backdrop!=='Echo')back(c,s,b,R,w,h,clock,still?0:player.elapsed(),detail)
    if(echo&&sheet){
      if(sheet.width!==canvas.width||sheet.height!==canvas.height){sheet.width=canvas.width;sheet.height=canvas.height}
      c=sheet.getContext('2d')!
      c.setTransform(screen.getTransform());c.clearRect(0,0,w,h)
    }
    const plain=c
    c.save();c.translate(w/2,h/2)
    const moves=!lake&&(s.motion||turning)?stageView('lens'):undefined
    const aim=()=>{const l=moves&&(turning??=moves.follow())(c,s,w,h,clock,b,detail<2,fixed?0:stamp??0);if(l)c=l as unknown as CanvasRenderingContext2D;return l}
    const lens=aim()
    auditionPoints=[]
    const stack=artLayers(s)
    // Forecasts of shape layers no longer in the scene go, with the scene they hold.
    if(forecasts.size>stack.length)for(const key of forecasts.keys())if(!stack.some(a=>a.id===key))forecasts.delete(key)
    if(plateCaches.size>stack.length)for(const key of plateCaches.keys())if(!stack.some(a=>a.id===key))plateCaches.delete(key)
    if(seedCaches.size>stack.length)for(const key of seedCaches.keys())if(!stack.some(a=>a.id===key))seedCaches.delete(key)
    if(armCaches.size>stack.length)for(const key of armCaches.keys())if(!stack.some(a=>a.id===key))armCaches.delete(key)
    const shape=(art:ArtLayer)=>{
      const layer=artClock(s,art)
      for(let j=art.repeats-1;j>=0;j--){
        const tr=artTransform(art,j)
        c.save()
        c.translate(tr.x*R,tr.y*R)
        c.rotate(tr.angle)
        c.scale(tr.sx,tr.sy)
        foreground(layer.score,b*layer.ratio,R,art.id,layer.ratio)
        c.restore()
        if(!layer.score.ensemble){
          const co=Math.cos(tr.angle),si=Math.sin(tr.angle)
          points.forEach(([x,y],i)=>{
            const X=tr.x*R+x*tr.sx*co-y*tr.sy*si,Y=tr.y*R+x*tr.sx*si+y*tr.sy*co,p=lens?.point(X,Y)
            auditionPoints.push([p?p[0]:X,p?p[1]:Y,i,art.id])
          })
        }
      }
    }
    for(const art of stack)if(!art.hidden)shape(art)
    paint=(to,id)=>{const on=c;c=to;aim();stack.filter(a=>a.id===id).forEach(shape);c=on}
    c=plain
    c.restore()
    if(echo&&sheet){
      c=screen
      back(c,s,b,R,w,h,clock,0,detail,sheet)
      c.drawImage(sheet,0,0,w,h)
    }
    // Alignment glow (detail.ts alignGlow, off unless chosen): as every voice meets, a soft gold
    // ring widens from the centre of the stage and fades over three seconds. It reads the
    // alignment clock alone, so a seek or a capture draws the same frame.
    if(alignGlow.on&&clock.exact){
      const age=lap*60/bpm
      if(age<3.2){
        const u=age/3.2
        bloom(w/2,h/2,R*(.5-.2*u),'#f2cf8a',.1*(1-u)**2*flash)
        c.strokeStyle='#f2cf8a';c.lineWidth=1.4;c.globalAlpha=.42*(1-u)**2*flash
        c.beginPath();c.arc(w/2,h/2,R*(.08+1.05*Math.sqrt(u)),0,tau);c.stroke();c.globalAlpha=1
      }
    }
  }
  function foreground(s:Player['score'],b:number,R:number,art:number,ratio:number){
    const bpm=playbackBpm(s),pal=palettes[s.palette]
    // A Conversation's, a Harmonograph's and a piece's views load on first use (registry.ts);
    // until then the background alone.
    if(s.conversation){
      stageView('conversation')?.draw(c,s,b,R,w,h,detail)
      points=[]
      return
    }
    if(s.harmonograph){
      stageView('harmonograph')?.(c,s,b,R,w,h,detail)
      points=[]
      return
    }
    if(s.piece){
      stageView('pieces')?.(c,s,b,R,w,h,detail)
      points=[]
      return
    }
    if(s.ensemble){
      drawEnsemble(c,s,b,R,art===0)
      return
    }
    // Plate, Seeds, Epicycles, Orrery, Moiré, Billiards, Farey and Ringing load the first time a scene or shape shows them (registry.ts).
    // Until then Plate's wheels and Seeds' runs turn without their sand and seeds, Orrery's planets
    // ride plain orbits, and Epicycles, Moiré, Billiards, Farey and Ringing scenes draw as Orbits. The portable player bundles them all.
    const plate=s.view==='Plate'?stageView('plate'):undefined,seeds=s.view==='Seeds'?stageView('seeds'):undefined
    const arms=s.view==='Epicycles'?stageView('epicycles'):s.view==='Farey'?stageView('farey'):s.view==='Ringing'?stageView('ringing'):undefined,orrery=s.view==='Orrery'?stageView('orrery'):undefined
    const moire=s.view==='Moiré'?stageView('moire'):undefined,tables=s.view==='Billiards'?stageView('billiards'):undefined
    // Moiré rides Orbits' rings and markers over its gratings.
    const viewMode=(s.view==='Epicycles'||s.view==='Farey'||s.view==='Ringing')&&!arms||s.view==='Billiards'&&!tables||s.view==='Moiré'?'Orbits':s.view??'Orbits'
    const lead=s.cueSeconds??2
    const horizon=b+lead*bpm/60
    let cache=forecasts.get(art)
    if(!cache||cache.source!==shown()||b<cache.previous||horizon>=cache.until){
      const until=horizon+.5*bpm/60
      cache={source:shown(),previous:b,until,list:lead?crossings(s,b,until):[]}
      forecasts.set(art,cache)
    }
    cache.previous=b
    const upcoming=new Map<number,Crossing>()
    for(const event of cache.list){
      if(event.beat>b&&event.beat<=horizon&&!upcoming.has(event.i))upcoming.set(event.i,event)
    }
    const recent:Crossing[][]=Array.from({length:s.count},()=>[])
    for(const hit of player.recent)if((hit.art??0)===art&&hit.beat*ratio<=b&&hit.i<s.count)
      recent[hit.i].push(art?{...hit,beat:hit.beat*ratio}:hit)
    const meetings:{beat:number;x:number;y:number;alpha:number}[]=[]
    if(viewMode==='Orbits'&&s.trigger!=='Intersection'||viewMode==='Spokes'){
      const breath=.5+.5*Math.cos(tau*b/chordLength(s))
      bloom(0,0,R*.32,pal[0],.1+breath*.15)
      disk(0,0,2.3,'#f4e4ca')
    }
    if(viewMode==='Pendulums'&&s.trigger!=='Angle'&&s.trigger!=='Intersection'){
      // Join shared targets along their true radius, including moving gates.
      const axes=new Set<number>()
      // View rhythm keeps the bass on the centre: draw the melody's bell.
      const axis=s.trigger==='View'?Math.max(0,s.layers.findIndex((l,j)=>j<s.count&&l.role!=='Bass'&&l.role!=='Drum')):0
      for(const mark of targetTurns(s,axis)){
        const theta=.85*Math.sin(tau*(mark-sweepRate(s)*b))
        const key=Math.round(theta*10000)
        if(axes.has(key)||s.layers.slice(0,s.count).some(l=>s.trigger==='Custom'&&l.markers))continue
        axes.add(key)
        c.strokeStyle='#f6deb7';c.lineWidth=1.2;c.globalAlpha=.35
        c.beginPath();c.moveTo(0,-R*.97)
        c.lineTo(R*1.98*Math.sin(theta),R*(1.98*Math.cos(theta)-.97));c.stroke()
      }
    }
    points=[]
    // How brightly each voice is drawn: 0 muted or away (Unfold), 1 playing.
    const lit=Array.from({length:s.count},(_,i)=>seen(s,i,b))
    // Past 30 voices: thinner, smaller, shorter trails (crowd in lanes.ts); 1 up to 30.
    const k=crowd(s.count),steps=(n:number)=>trailSteps(n,s.count)
    // Bass voices take their own lanes, drawn first so the melody stays in front.
    // Spokes always draws on its own lanes: each voice's spoke and band; Plate on its wheels;
    // Seeds on its runs of the sunflower's spiral; Epicycles on its chain of arms and Farey and Ringing on their hands at this beat; Orrery on its Kepler orbits.
    const lanes=viewMode==='Spokes'?spokeLanes(s,w,h,R):viewMode==='Plate'?plateLanes(s,w,h,R):viewMode==='Seeds'?seedLanes(s,w,h,R)
      :arms?arms.lanes(s,w,h,R,b):tables?tables.lanes(s,w,h,R):viewMode==='Orrery'?orrery?.lanes(s,w,h,R)??voiceLanes(s,'Orbits',w,h,R):voiceLanes(s,viewMode,w,h,R)
    // Epicycles: the pen's figure and the arms, Farey: its lace of circles, and Ringing: its braid, under the bodies, flashing with the strikes the audio plays.
    if(arms&&lanes)armCaches.set(art,arms.draw(c,s,b,R,lanes,pal,flash,detail,armCaches.get(art),shown()))
    // Seeds: the sunflower head, under the voices, from each voice's phase.
    // The glow follows the strikes the audio plays (the same window of strikes Plate keeps).
    if(seeds&&lanes)seedCaches.set(art,seeds.draw(c,s,b,R,lanes,pal,flash,detail,seedCaches.get(art),shown()))
    // Billiards: the tables, the balls' paths and the light along struck cushions, under the balls.
    if(tables&&lanes)tableCaches.set(art,tables.draw(c,s,b,R,lanes,pal,flash,detail,tableCaches.get(art),shown()))
    // Orrery: the star, the woven lines and the conjunctions, under the orbits and planets.
    if(orrery&&lanes)orrery.draw(c,s,b,R,lanes,pal,flash,detail,art,shown())
    // Moiré: its gratings and their interference, under the rings and markers.
    moire?.draw(c,s,b,R,pal,flash,detail,art,shown())
    // Plate: the plate and its sand, under the wheels, from the strikes the audio plays.
    if(plate&&lanes)plateCaches.set(art,plate.draw(c,s,b,R,lanes,pal,flash,detail,plateCaches.get(art),shown()))
    // Without bass lanes each voice takes the original lane of its slot.
    const slots=lanes?[]:voiceSlots(s)
    // Orbit path: the outline the orbits follow in place of circles.
    const path=viewMode==='Orbits'?orbitShape(s):undefined,size=trackSize(path,w,R)
    // Lanes drawn: one per voice, fewer when copies share rings.
    const rings=s.shareRings&&slots.length?Math.max(0,...slots)+1:s.count
    // With shared rings a lane's path is stroked once, by its first voice.
    const stroked=new Set<number>(),fresh=(g:Lane|undefined,slot:number)=>{
      if(!s.shareRings||g?.bass)return true
      const key=g?g.slot:slot
      if(stroked.has(key))return false
      stroked.add(key);return true
    }
    const order=Array.from({length:s.count},(_,i)=>i)
    const basses=lanes?order.filter(i=>lanes[i].bass).sort((x,y)=>lanes[y].bass-lanes[x].bass||x-y):[]
    for(const i of lanes?[...basses,...order.filter(i=>!lanes[i].bass)]:order){
      const g=lanes?.[i]
      if(g?.bass){
        c.save()
        if(g.frame){c.translate(g.frame.x,g.frame.y);c.rotate(g.frame.angle)}
        voice(i,g)
        c.restore()
        if(i===basses.at(-1))basses.forEach(planet)
      }else voice(i,g)
    }
    function voice(i:number,g?:Lane){
      const heavy=g?.bass??0
      const circle=s.trigger==='Intersection'?pathCircle(s,i):null
      const cx=g?g.cx:(circle?.x??0)*R,cy=g?g.cy:(circle?.y??0)*R
      // The original lanes, filled in pitch-layout order. Path intersections
      // keep their circles: their positions set the timing.
      const slot=slots[i]??i
      const r=g?g.r:R*size*(circle?.radius??(.12+.88*(slot+1)/rings)),ry=g?g.ry:circle?r:r*(1-s.ellipse/100)
      const track:Track|undefined=path&&{path,cx,cy,r,ry}
      const p=phase(s,i,b),a=tau*(p%1)-Math.PI/2,col=heavy?pale(pal[i%pal.length]):pal[i%pal.length],on=lit[i]
      // A voice on a lane is drawn at lanePoint(), the one function its target
      // diamonds, cues, impacts and the layout tests (visual-layout.test.mjs) read.
      const drawn=g?lanePoint(viewMode,g,p,w,h,R):undefined
      const lastHit=recent[i].at(-1)
      const age=lastHit?(b-lastHit.beat)*60/bpm:Infinity
      const span=s.trail*.026
      c.strokeStyle=col;c.lineWidth=heavy?1.5:k;c.globalAlpha=between(on,.05,heavy?.2:.27*k)
      let poolX=0,poolY=0
      const lane=rings>1?slot/(rings-1):.5
      const stringX=g?g.x:(lane-.5)*w*.82
      function curve(t:number){
        if(g)return laneLocal('Lissajous',g,t/tau,w,h,R)
        const scale=.36+.64*lane
        // Half a turn of shift across the lanes: strike points run outward (lanes.ts).
        return [R*scale*Math.sin(3*t+lane*Math.PI/2)*Math.min(1.45,w/h),R*scale*Math.sin(2*t)]
      }
      const floor=g?g.floor:R*(.52+.18*Math.sin(tau*lane*1.5)+.1*Math.cos(tau*lane*3))
      function landing(turn:number){
        const u=turn-Math.floor(turn)
        const distance=Math.abs(2*u-1)
        return [stringX,-R*.86+(floor+R*.86)*(1-distance)**2]
      }
      if(viewMode==='Cascade'){
        const [x,y]=landing(p)
        points[i]=drawn??[x,y]
        c.globalAlpha=between(on,.03,.14)
        if(fresh(g,slot)){c.beginPath();c.ellipse(x,floor,heavy?40:Math.min(w*.35/s.count,27),heavy?6:4,0,0,tau);c.stroke()}
        const n=steps(36)
        if(on&&span)for(let j=1;j<=n;j++){
          const [,v]=landing(p-span*j*36/n/520)
          c.globalAlpha=on*.5*(1-j/n)**2*(heavy?.6:1)
          disk(x,v,heavy?2.8:1.8*k,col)
        }
      }else if(viewMode==='Strings'){
        const y=R*.83*Math.sin(tau*p)
        points[i]=drawn??[stringX,y]
        const amplitude=player.playing&&lastHit?Math.exp(-age*(heavy?1.4:2.4))*Math.sin(age*(heavy?16:28))*(heavy?22:Math.min(15,w/s.count*.34)):0
        c.globalAlpha=between(on,.05,(heavy?.13:.17)+Math.abs(amplitude)*.018)
        if(heavy)c.lineWidth=2.6
        // A shared string at rest is drawn once; each voice still shakes it.
        if(amplitude||fresh(g,slot)){
          c.beginPath()
          for(let j=0;j<=60;j++){
            const f=j/60
            c.lineTo(stringX+amplitude*Math.sin(tau*f)*Math.sin(Math.PI*f),R*1.9*(f-.5))
          }
          c.stroke()
        }
        const n=steps(32)
        if(on&&span)for(let j=1;j<=n;j++){
          c.globalAlpha=on*.45*(1-j/n)**2*(heavy?.6:1)
          disk(stringX,R*.83*Math.sin(tau*p-j*32/n*span/65),heavy?2.6:1.65*k,col)
        }
      }else if(viewMode==='Lissajous'){
        const t=tau*p
        const at=curve(t)
        points[i]=drawn??at
        c.globalAlpha=between(on,.02,heavy?.1:Math.min(.26,2.8/s.count))
        if(fresh(g,slot)){
          c.beginPath()
          for(let j=0;j<=144;j++){
            const [x,y]=curve(tau*j/144)
            c.lineTo(x,y)
          }
          c.stroke()
        }
        if(on&&span){
          c.lineWidth=heavy?2.8:1.5*k
          const n=steps(24),d=24/n
          for(let j=0;j<n;j++){
            c.globalAlpha=on*.8*(1-j/n)**2*(heavy?.55:1)
            const [x,y]=curve(t-j*d*span/72),[u,v]=curve(t-(j+1)*d*span/72)
            c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
          }
        }
      }else if(viewMode==='Pendulums'){
        // A full swing per turn, with a downbeat at the rightward crossing.
        const length=g?g.length:R*(.36+1.54*(slot+1)/rings)
        const origin=-R*.97
        const reach=g?g.swing:.85
        const swing=(t:number)=>Math.sin(t)*reach
        const angle=swing(tau*p)
        const x=length*Math.sin(angle),y=origin+length*Math.cos(angle)
        points[i]=drawn??[x,y]
        if(heavy)c.lineWidth=1.8
        c.beginPath();c.moveTo(0,origin);c.lineTo(x,y);c.stroke()
        c.globalAlpha*=.4
        if(fresh(g,slot)){c.beginPath();c.arc(0,origin,length,Math.PI/2-reach,Math.PI/2+reach);c.stroke()}
        const n=steps(24)
        if(on&&span)for(let j=1;j<=n;j++){
          const theta=swing(tau*p-span*j*24/n/72)
          c.globalAlpha=on*.48*(1-j/n)**2*(heavy?.6:1)
          disk(length*Math.sin(theta),origin+length*Math.cos(theta),heavy?4:2.6*k,col)
        }
      }else if(viewMode==='Spokes'&&g){
        const angle=g.spoke??0,rim=g.rim??0,depth=g.depth??0,co=Math.cos(angle),si=Math.sin(angle)
        points[i]=drawn!
        // The spoke, faint from the centre and a little brighter along the band.
        const shade=c.globalAlpha
        c.globalAlpha=shade*.3
        c.beginPath();c.moveTo(co*R*.03,si*R*.03);c.lineTo(co*rim,si*rim);c.stroke()
        c.globalAlpha=shade*.75
        c.beginPath();c.moveTo(co*(rim-depth),si*(rim-depth));c.lineTo(co*rim,si*rim);c.stroke()
        // A faint ring where the band plays (its rim under Play point), once per shared band.
        if(fresh(g,slot)){
          c.globalAlpha=between(on,.02,heavy?.1:.07*Math.max(.6,k))
          for(const mark of targetTurns(s,i)){
            c.beginPath();c.arc(0,0,Math.hypot(...laneLocal(viewMode,g,mark-sweepRate(s)*b,w,h,R)),0,tau);c.stroke()
          }
        }
        // A bass voice breathes: a ring through its body.
        if(heavy){c.globalAlpha=between(on,.03,.13);c.beginPath();c.arc(0,0,Math.hypot(drawn![0],drawn![1]),0,tau);c.stroke()}
        const n=steps(24)
        if(on&&span)for(let j=1;j<=n;j++){
          const [x,y]=laneLocal(viewMode,g,p-span*j*24/n/72,w,h,R)
          c.globalAlpha=on*.48*(1-j/n)**2*(heavy?.6:1)
          disk(x,y,heavy?4:2.4*k,col)
        }
      }else if(viewMode==='Plate'&&g){
        // The wheel, faint, its bead turning toward the plate; it plays as it touches.
        points[i]=drawn!
        const angle=(g.spoke??0)+tau*p
        c.globalAlpha=between(on,.04,heavy?.2:.3*Math.max(.6,k))
        c.beginPath();c.arc(g.cx,g.cy,g.r,0,tau);c.stroke()
        const n=steps(16)
        if(on&&span)for(let j=0;j<n;j++){
          c.lineWidth=(1.6-j*16/n*.06)*(heavy?1.5:k);c.globalAlpha=on*.8*(1-j/n)**2*(heavy?.55:1)
          c.beginPath();c.arc(g.cx,g.cy,g.r,angle-(j+1)*span*1.6/n,angle-j*span*1.6/n+.003);c.stroke()
        }
      }else if((viewMode==='Seeds'||viewMode==='Farey'||viewMode==='Ringing')&&g){
        // A voice travels its run of the spiral, a golden angle a turn, and drops a seed as it plays;
        // on Farey it swings in from the rim and touches it at each fraction it could play, and on Ringing it follows its strand.
        points[i]=drawn!
        const n=steps(24)
        if(on&&span)for(let j=1;j<=n;j++){
          const [x,y]=laneLocal(viewMode,g,p-span*j*24/n/72,w,h,R)
          c.globalAlpha=on*.5*(1-j/n)**2*(heavy?.6:1)
          disk(x,y,heavy?3:2*k,col)
        }
      }else if((viewMode==='Epicycles'||viewMode==='Billiards')&&g){
        // Billiards draws its tables and paths itself (drawBilliards). An arm of the chain (drawEpicycles drew it, its circle and the figure): the body rides its tip.
        points[i]=drawn!
      }else if(viewMode==='Ripples'){
        if(g)[poolX,poolY]=g.pool
        else{
          const angle=slot*2.399963+s.seed%37
          const radius=R*.83*Math.sqrt((slot+.5)/s.count)
          poolX=Math.cos(angle)*radius*Math.min(1.75,w/h)
          poolY=Math.sin(angle)*radius
        }
        points[i]=drawn??[poolX,poolY]
        c.beginPath();c.arc(poolX,poolY,g?g.poolRadius:R*.064*k,0,tau);c.stroke()
        if(heavy){c.globalAlpha*=.4;c.beginPath();c.arc(poolX,poolY,g!.poolRadius*1.5,0,tau);c.stroke()}
      }else{
        points[i]=drawn??(track?trackPoint(track,p):[cx+r*Math.cos(a),cy+ry*Math.sin(a)])
        if(fresh(g,slot)){if(track)traceTrack(c,track,0,1);else{c.beginPath();c.ellipse(cx,cy,r,ry,0,0,tau);c.stroke()}}
        const n=steps(24)
        if(on&&span)for(let j=0;j<n;j++){
          c.lineWidth=(1.85-j*24/n*.065)*(heavy?1.6:k);c.globalAlpha=on*.83*(1-j/n)**2*(heavy?.55:1)
          if(track)traceTrack(c,track,p-(j+1)*span/n/tau,p-(j*span/n-.003)/tau)
          else{c.beginPath();c.ellipse(cx,cy,r,ry,0,a-(j+1)*span/n,a-j*span/n+.003);c.stroke()}
        }
      }
      if(!on||!s.layers[i].volume)return
      // Map any phase, including a predicted impact, to this view's path.
      function position(turn:number){
        if(g)return laneLocal(viewMode,g,turn,w,h,R)
        const t=tau*turn
        switch(viewMode){
          case 'Strings':return [stringX,R*.83*Math.sin(t)]
          case 'Cascade':return landing(turn)
          case 'Lissajous':return curve(t)
          case 'Ripples':return [poolX,poolY]
          case 'Pendulums':{
            const length=R*(.36+1.54*(slot+1)/rings),theta=Math.sin(t)*.85
            return [length*Math.sin(theta),-R*.97+length*Math.cos(theta)]
          }
          default:return track?trackPoint(track,turn):[cx+r*Math.sin(t),cy-ry*Math.cos(t)]
        }
      }
      function diamond(x:number,y:number,radius:number){
        c.beginPath()
        c.moveTo(x,y-radius);c.lineTo(x+radius,y);c.lineTo(x,y+radius);c.lineTo(x-radius,y)
        c.closePath();c.stroke()
      }
      // Seeds' path never repeats within a cycle: a target is the next turn's place there. A ball's
      // takes several turns: this turn's places.
      const turn=Math.floor(p+1e-9)
      // So do Farey's and Ringing's: the next place is further round.
      const onward=viewMode==='Seeds'||viewMode==='Farey'||viewMode==='Ringing'
      const markers=turnPlaces(s,i,turn).map(v=>v-sweepRate(s)*b).map(v=>viewMode==='Billiards'?turn+v:onward?turn+v-Math.floor(v)+(turn+v-Math.floor(v)<p-1e-9?1:0):v)
        .map(m=>viewMode==='Ringing'&&m>=turn+1?turn+1+turnPlaces(s,i,turn+1)[0]:m)
      c.lineWidth=1.1;c.strokeStyle=col;c.globalAlpha=on*(heavy?.36:.42)
      const seen=new Set<number>()
      const activeStep=playsStep(s,i,Math.floor(p+1e-9))&&sharesTurn(s,i,turn+1)
      for(const mark of activeStep?markers:[]){
        const [x,y]=position(mark)
        if(viewMode==='Pendulums'||viewMode==='Strings'||viewMode==='Cascade'||viewMode==='Spokes'){
          const key=Math.round((viewMode==='Pendulums'?x:viewMode==='Spokes'?Math.hypot(x,y):y)*100)
          if(seen.has(key))continue
          seen.add(key)
        }
        diamond(x,y,heavy?6:4)
      }
      // A bass strike briefly flashes the point it struck.
      if(heavy&&player.playing&&lastHit&&age<.7){
        const u=age/.7,[x,y]=position(phase(s,i,lastHit.at??lastHit.beat))
        c.strokeStyle='#fff0cd';c.globalAlpha=(1-u)**2*flash;c.lineWidth=1.6
        diamond(x,y,7+10*u)
      }
      const next=upcoming.get(i)
      if(next){
        // A meeting snapped in time is still drawn where the voices meet.
        const target=phase(s,i,next.at??next.beat)
        const [x,y]=position(target)
        const u=Math.max(0,1-(next.beat-b)*60/(bpm*lead))
        const size=(6+(1-u)*Math.min(30,R*.105))*(heavy?1.2:k)
        if(s.trigger==='Angle'){
          const [mx,my]=g?applyFrame(g.frame,[x,y]):[x,y]
          meetings.push({beat:next.beat,x:mx,y:my,alpha:u})
        }
        // A dotted path shows the approach direction on retraced paths.
        if(viewMode!=='Ripples')for(let j=1;j<13;j++){
          const [dx,dy]=position(p+(target-p)*j/13)
          c.globalAlpha=(.13+.45*u)*j/13*(heavy?.7:1)
          disk(dx,dy,heavy?1.8:1.15,col)
        }
        bloom(x,y,size*1.6,col,(.05+.2*u)*(heavy?.6:1))
        c.strokeStyle='#fff0cd';c.globalAlpha=(.2+.6*u)*(heavy?.75:1);c.lineWidth=1+.6*u
        diamond(x,y,heavy?7:5)
        c.beginPath()
        if(viewMode==='Cascade')c.ellipse(x,y,size*1.35,size*.44,0,0,tau)
        else c.arc(x,y,size,0,tau)
        c.stroke()
      }
      if(player.playing)for(const event of recent[i]){
        const elapsed=(b-event.beat)*60/bpm
        const life=(viewMode==='Ripples'?.5+s.trail*.055:viewMode==='Cascade'?1.65:.8)*(heavy?1.6:1)
        if(elapsed>=life)continue
        const [x,y]=position(phase(s,i,event.at??event.beat))
        const hit=note(s,i,event.k,event.beat),u=elapsed/life
        const force=Math.min(1,hit.velocity*s.layers[i].volume/65)
        bloom(x,y,R*.16*(heavy?1+.7*heavy:k),col,(1-u)**3*force*flash)
        c.globalAlpha=(1-u)**2*force*flash
        c.strokeStyle=hit.rogue?'#ff596f':col;c.lineWidth=heavy?2.4:1.6
        const size=3*(heavy?1:k)+R*u*(viewMode==='Ripples'?1.8:viewMode==='Plate'?.1:viewMode==='Seeds'?.08:viewMode==='Epicycles'||viewMode==='Billiards'||viewMode==='Farey'||viewMode==='Ringing'?.1:.21)*(heavy?1.5:k)
        c.beginPath()
        if(viewMode==='Cascade')c.ellipse(x,y,size,size*.28,0,0,tau)
        else c.arc(x,y,size,0,tau)
        c.stroke()
        if(viewMode==='Ripples'){
          c.globalAlpha*=.45;c.beginPath();c.arc(x,y,size+R*.035,0,tau);c.stroke()
        }
      }
    }
    for(let j=0;j<meetings.length;j++){
      const a=meetings[j]
      const other=meetings.slice(0,j).find(v=>Math.abs(v.beat-a.beat)<1e-8)
      if(!other)continue
      c.strokeStyle='#ffe5b3';c.globalAlpha=.25+a.alpha*.65;c.lineWidth=1
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(other.x,other.y);c.stroke()
    }
    if(viewMode==='Strings'){
      // The weave joins the melody strings; bass strings ring on their own.
      // Left to right, whatever the pitch layout.
      const woven=(lanes?order.filter(i=>!lanes[i].bass):[...order]).sort((a,b)=>points[a][0]-points[b][0]||a-b)
      // Copies sharing strings weave apart: the k-th voice on each string joins the k-th on the next.
      const strands:number[][]=[]
      let x0=NaN,row=0
      for(const i of woven){
        row=points[i][0]===x0?row+1:0;x0=points[i][0]
        ;(strands[row]??=[]).push(i)
      }
      c.lineWidth=1
      for(let j=0;j<6;j++){
        c.globalAlpha=.3-j*.046
        c.strokeStyle=pal[j%pal.length]
        for(const strand of strands){
          thread(strand,i=>[points[i][0],R*.83*Math.sin(tau*phase(s,i,Math.max(0,b-j*s.trail*bpm/16000)))])
        }
      }
    }
    // Plate: the sand joins the voices, so Links draws nothing there (a note under the dial).
    if(viewMode==='Plate'){/* no links */}
    else if(s.links&&k<1)crowdedLinks(s.count,s.links,k,R,pal,s.unfold&&lit)
    else if(s.links)for(let i=0;i<s.count;i++)for(let j=0;j<i;j++){
      const [x,y]=points[i],[u,v]=points[j]
      c.globalAlpha=.004*s.links*Math.max(0,1-Math.hypot(x-u,y-v)/(1.3*R))*(s.unfold?Math.min(lit[i],lit[j]):1)
      c.lineWidth=.8;c.strokeStyle=pal[i%pal.length];c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
    if(s.chains)chainLines()
    points.forEach((_,i)=>{if(!lanes?.[i].bass)planet(i)})
    // One line through some voices. Under Unfold each stretch is as bright as the fainter voice it joins.
    function thread(list:number[],at:(i:number)=>number[]){
      const full=c.globalAlpha,line=(part:number[])=>{c.beginPath();for(const i of part){const [x,y]=at(i);c.lineTo(x,y)}c.stroke()}
      if(!s.unfold){line(list);return}
      for(let j=1;j<list.length;j++){c.globalAlpha=full*Math.min(lit[list[j-1]],lit[list[j]]);if(c.globalAlpha)line(list.slice(j-1,j+1))}
      c.globalAlpha=full
    }
    // Chains (Visuals): one thin line through each voice group in lane order,
    // low to high with Low inside, under the bodies. Bass voices keep their
    // own lanes at the flanks and stay out.
    function chainLines(){
      const groups=new Map<number,number[]>()
      for(let i=0;i<s.count;i++){
        if(lanes?.[i].bass)continue
        const g=voiceGroup(s,i),list=groups.get(g)
        if(list)list.push(i);else groups.set(g,[i])
      }
      const place=(i:number)=>lanes?lanes[i].slot:slots[i]
      c.lineWidth=k;c.lineJoin='round'
      for(const [g,list] of groups){
        if(list.length<2)continue
        list.sort((a,b)=>place(a)-place(b)||a-b)
        c.strokeStyle=pal[g%pal.length];c.globalAlpha=.3
        thread(list,i=>points[i])
      }
      c.lineJoin='miter'
    }
    function planet(i:number){
      const [x,y]=points[i]
      const col=pal[i%pal.length],l=s.layers[i],r=Math.max(4,Math.min(9,R*.03))*(1+l.degree*.022)*(lanes?.[i].bass?1:k)*(viewMode==='Orrery'?1.35:1),on=lit[i]
      const heavy=lanes?.[i].bass
      if(heavy){
        // Bass bodies are two and a half to three times wider, pale and
        // outlined at rest. A strike fills them with light.
        const size=r*(2.4+.6*heavy),tint=pale(col)
        const last=recent[i].at(-1),age=last&&player.playing?(b-last.beat)*60/bpm:Infinity
        const struck=on&&age<1.6?(1-age/1.6)**2*flash:0
        if(on)bloom(x,y,size*(2.2+2.4*struck),tint,on*s.glow*(.0018+.009*struck))
        c.globalAlpha=between(on,.05,.16+.69*struck);disk(x,y,size*.64,tint)
        c.strokeStyle=tint;c.lineWidth=1.4
        c.globalAlpha=between(on,.15,.62+.33*struck);c.beginPath();c.arc(x,y,size*.64,0,tau);c.stroke()
        c.lineWidth=1
        c.globalAlpha=between(on,.05,.16+.3*struck);c.beginPath();c.arc(x,y,size*.95,0,tau);c.stroke()
        c.globalAlpha=between(on,.15,.7+.3*struck);disk(x,y,size*.16,'#fff4de')
        c.globalAlpha=1
        return
      }
      const last=recent[i].at(-1),age=last&&on&&player.playing?(b-last.beat)*60/bpm:Infinity
      drawBody(c,x,y,r*.76,col,s.glow/100,Math.exp(-age*2.4)*flash,on,'#fff4de')
    }
  }
  // Links on a crowded stage: the same fade with distance, at crowd(n) of the
  // opacity, drawn as one path per colour and opacity step (four steps) rather
  // than a stroke per pair; pairs too faint to see are skipped.
  function crowdedLinks(n:number,links:number,k:number,R:number,pal:string[],lit?:number[]){
    const full=.004*links*k,paths=new Map<number,number[]>()
    for(let i=0;i<n;i++)for(let j=0;j<i;j++){
      const [x,y]=points[i],[u,v]=points[j]
      const alpha=full*Math.max(0,1-Math.hypot(x-u,y-v)/(1.3*R))*(lit?Math.min(lit[i],lit[j]):1)
      if(alpha<.004)continue
      const key=i%pal.length*4+Math.min(3,Math.floor(alpha/full*4))
      let path=paths.get(key)
      if(!path)paths.set(key,path=[])
      path.push(x,y,u,v)
    }
    c.lineWidth=.8*k
    for(const [key,path] of paths){
      c.globalAlpha=full*(key%4+.5)/4;c.strokeStyle=pal[Math.floor(key/4)]
      c.beginPath()
      for(let q=0;q<path.length;q+=4){c.moveTo(path[q],path[q+1]);c.lineTo(path[q+2],path[q+3])}
      c.stroke()
    }
  }
  canvas.onclick=e=>{
    let i=-1,best=18,layer=0
    auditionPoints.forEach(([x,y,j,art])=>{
      const d=Math.hypot(e.offsetX-w/2-x,e.offsetY-h/2-y)
      if(d<=best){best=d;i=j;layer=art}
    })
    if(i>=0)void player.audition(i,layer).catch(()=>{timer.textContent='Audio blocked'})
    else missed?.(e,e.offsetX-w/2,e.offsetY-h/2,paint)
  }
  draw()
  return ()=>{if(view)view.cancelAnimationFrame(id);else cancelAnimationFrame(id);resize.disconnect();canvas.onclick=null}
}
