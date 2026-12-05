import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import ErrorBoundary from '@/components/ErrorBoundary'
import { bootOverPrerendered } from '@/lib/bootOverPrerendered'

// NOTE: Security headers are now defined statically in index.html
// Dynamic security initialization removed for iOS Safari compatibility
// iOS Safari throws "Operation is insecure" when JavaScript manipulates httpEquiv meta tags

bootOverPrerendered(document.getElementById("root")!, (el) =>
  createRoot(el).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  )
);
