import { createRoot } from 'react-dom/client'
import App from './App'
import { layPaper } from './lib/grain'
import { calm } from './lib/motion'
import './styles/base.css'

if (calm) document.documentElement.classList.add('is-calm')
layPaper()
createRoot(document.getElementById('root')!).render(<App />)
