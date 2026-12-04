import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '../index.css'
import SocialPublisherConsole from '../pages/SocialPublisherConsole'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SocialPublisherConsole />
    </BrowserRouter>
  </StrictMode>,
)
