import {defineConfig,type Plugin} from 'vite'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join,relative,resolve} from 'node:path'

// Emit dist/sw.js with every built file precached and a version that changes with their contents.
// Only production builds get it; main.tsx registers it only there.
function serviceWorker():Plugin{
  let out=''
  return {name:'resonance-service-worker',apply:'build',
    configResolved(config){out=resolve(config.root,config.build.outDir)},
    closeBundle(){
      const files=readdirSync(out,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
        .map(f=>relative(out,join(f.parentPath,f.name)).split('\\').join('/'))
        .filter(f=>f!=='sw.js'&&f!=='player.html'&&!f.endsWith('.map')&&!f.startsWith('.')).sort()
      const hash=createHash('sha256')
      for(const f of files)hash.update(f).update(readFileSync(join(out,f)))
      const template=readFileSync(resolve(import.meta.dirname,'scripts/sw.js'),'utf8')
      writeFileSync(join(out,'sw.js'),template.replace('__VERSION__',JSON.stringify(hash.digest('hex').slice(0,12)))
        .replace('__FILES__',JSON.stringify(files)))
    }}
}
// The first download is held under its budget by tests/bundle.test.mjs (src/parts.tsx loads the rest on first use).
export default defineConfig({base:'./',build:{target:'es2022',chunkSizeWarningLimit:660},plugins:[serviceWorker()]})
