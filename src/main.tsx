import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import { layPaper } from './lib/grain'
import { calm } from './lib/motion'
import './styles/base.css'

if (calm) document.documentElement.classList.add('is-calm')
layPaper()

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
// The production build ships with the page already written into the HTML.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
