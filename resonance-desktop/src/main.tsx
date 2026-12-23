import {createRoot} from 'react-dom/client'
import App from './App.tsx'
import './style.css'
import './workspace.css'
import './mobile.css'
import './feel.css'
import './shuffle.css'
import './layers.css'
import './maker.css'
import './sounds.css'
import './midi.css'
import './story.css'
import {preload} from './lazy.ts'
createRoot(document.getElementById('root')!).render(<App/>)
// Offline support for the installed web app. The dev server and tests never register it.
const worker=import.meta.env.PROD&&'serviceWorker' in navigator
if(worker)addEventListener('load',()=>void navigator.serviceWorker.register('./sw.js').catch(()=>{}))
// Then, at idle, the parts that load on first use (parts.tsx): from the worker's cache once it has
// them, so a first visit does not fetch them twice. Without a worker, a moment after the page loads.
const idle=()=>'requestIdleCallback' in window?requestIdleCallback(()=>void preload(),{timeout:4000}):setTimeout(()=>void preload(),1000)
if(worker)void navigator.serviceWorker.ready.then(idle)
addEventListener('load',()=>setTimeout(idle,worker?15000:0))
