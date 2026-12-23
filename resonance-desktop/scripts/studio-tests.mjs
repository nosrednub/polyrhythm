// The browser suites, sharded across processes: four parts of the desktop suite and two of the phone
// suite, each with its own server and browser. `npm run test:studio` on a machine with cores to spare;
// CI runs the same parts as separate jobs. Prints each part's failures and a total; logs in the temp folder.
import {spawn} from 'node:child_process'
import {mkdtempSync,createWriteStream,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const logs=mkdtempSync(join(tmpdir(),'resonance-studio-'))
const parts=[...[1,2,3,4].map(n=>['studio',n+'/4']),...[1,2].map(n=>['mobile',n+'/2'])]
console.log('logs in '+logs)
const codes=await Promise.all(parts.map(([suite,shard])=>new Promise(done=>{
  const file=join(logs,suite+'-'+shard.replace('/','of')+'.log'),out=createWriteStream(file)
  const run=spawn(process.execPath,['--test','tests/'+suite+'.browser.mjs'],{env:{...process.env,SHARD:shard}})
  run.stdout.pipe(out,{end:false});run.stderr.pipe(out,{end:false})
  run.on('close',code=>out.end(()=>{
    const text=readFileSync(file,'utf8'),count=k=>text.match(new RegExp('^ℹ '+k+' (\\d+)','m'))?.[1]??'?'
    console.log(`${suite} ${shard}: ${count('pass')} passed, ${count('fail')} failed, ${Math.round(count('duration_ms')/1000)} s`)
    if(code)console.log(text.slice(Math.max(0,text.indexOf('✖ failing tests'))))
    done(code)
  }))
})))
process.exitCode=codes.some(Boolean)?1:0
