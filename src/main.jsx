import React from 'react'
import ToastHost from './components/ToastHost'
import ReactDOM from 'react-dom/client'
import { lazy, Suspense } from 'react'
import PublicScanPage from './features/qr/PublicScanPage'

const App = lazy(() => import('./App'))
const isPublicScan = /^\/scan(?:\/|$)/.test(window.location.pathname)
import './styles/index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><ToastHost />{isPublicScan ? <PublicScanPage /> : <Suspense fallback={<main className="grid min-h-screen place-items-center" role="status">Loading…</main>}><App /></Suspense>}</React.StrictMode>,
)
