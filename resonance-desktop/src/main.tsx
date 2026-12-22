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
createRoot(document.getElementById('root')!).render(<App/>)
// Offline support for the installed web app. The dev server and tests never register it.
if(import.meta.env.PROD&&'serviceWorker' in navigator)
  addEventListener('load',()=>void navigator.serviceWorker.register('./sw.js').catch(()=>{}))
