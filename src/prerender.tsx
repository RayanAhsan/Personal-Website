import { renderToString } from 'react-dom/server'
import App from './App'

/** The whole page as HTML, for the first paint, for search engines and for visitors without scripts. */
export const render = () => renderToString(<App />)
