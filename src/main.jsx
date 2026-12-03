import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { registerSW } from 'virtual:pwa-register';
// The demo never loads the production clients, even when no environment is configured.
const isDemo = window.location.pathname.replace(/\/$/, '') === '/demo';
const App = lazy(() => isDemo ? import('./pages/Demo.tsx') : import('./App.tsx'));
createRoot(document.getElementById('root')).render(
    <StrictMode>
        <Suspense fallback={<p role="status">Cargando Visual Net…</p>}><App /></Suspense>
    </StrictMode>,
)
registerSW({
    onNeedRefresh() {},
    onOfflineReady() {},
});
