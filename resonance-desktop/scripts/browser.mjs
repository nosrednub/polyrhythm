// The browser every suite and script runs in, always muted. BROWSER_PATH names a Chromium build and
// BROWSER_CHANNEL an installed Chrome. Otherwise a Mac uses Playwright's newest headless shell, never
// Chrome.app (which takes keyboard focus even when headless), and CI its installed Chrome.
import {existsSync,readdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'

function headlessShell(){
  const cache=join(homedir(),'Library/Caches/ms-playwright')
  const builds=existsSync(cache)?readdirSync(cache).filter(d=>d.startsWith('chromium_headless_shell-')):[]
  const newest=builds.sort((a,b)=>+a.split('-')[1]-+b.split('-')[1]).at(-1)
  const path=newest&&['arm64','x64'].map(a=>join(cache,newest,'chrome-headless-shell-mac-'+a,'chrome-headless-shell')).find(existsSync)
  if(!path)throw new Error('No Playwright headless shell in '+cache+': set BROWSER_PATH to one')
  return path
}
export function launchBrowser(args=[]){
  const {BROWSER_PATH:path,BROWSER_CHANNEL:channel}=process.env
  const executablePath=path||(!channel&&process.platform==='darwin'?headlessShell():undefined)
  return chromium.launch({...executablePath?{executablePath}:{channel:channel||'chrome'},args:['--mute-audio',...args]})
}
