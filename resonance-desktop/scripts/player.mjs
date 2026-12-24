// Package the same browser modules as a portable instrument without a bundler.
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const sources=['engine/ensemble','engine/iris','engine/pendulum','engine/carols','engine/piece','engine/score','engine/strikes','engine/voice','engine/harmonograph','engine/pieces','engine/shape','engine/chords','engine/progression','engine/kits','engine/walk','engine/discovery','engine/art','engine/rhythm','engine/unfold','engine/swell','engine/beds','engine/instruments','engine/sounds','engine/night','engine/audio','visualizers/body','visualizers/ensemble','visualizers/detail','visualizers/registry','visualizers/lens','visualizers/backdrop','visualizers/conversation','visualizers/harmonograph','engine/perform','visualizers/lake','visualizers/snowfall','visualizers/pieces','visualizers/lanes','visualizers/plate','visualizers/seeds','visualizers/orrery','visualizers/moire','visualizers/billiards','visualizers/epicycles','visualizers/farey','visualizers/ringing','visualizers/orbits']
const code=sources.map(f=>stripTypeScriptTypes(read('src/'+f+'.ts'))
  .replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const html=read('scripts/player.html').replace('/*STYLE*/',()=>read('src/style.css')).replace('/*ENGINE*/',()=>code)
writeFileSync('Resonance-Player.html',html)
