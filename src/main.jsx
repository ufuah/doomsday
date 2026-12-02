import { createRoot } from 'react-dom/client'
import App from './App'
import './theme.css'

// No StrictMode on purpose: the GSAP intro timeline must run exactly once in dev.
createRoot(document.getElementById('root')).render(<App />)
