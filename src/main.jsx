import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { applyTheme } from './lib/theme.js'
applyTheme()
import { watchLayout } from './lib/layout.js'
watchLayout()

createRoot(document.getElementById('root')).render(<App />)
