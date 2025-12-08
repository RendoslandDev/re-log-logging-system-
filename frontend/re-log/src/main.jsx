import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './rendosland.css'
import App from './App.jsx'
// import Signup from './pages/Authentication/Signup.jsx'
import Dashboard from './pages/Dashboard.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    {/* <Dashboard /> */}

  </StrictMode>,
)
