import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import ErrorBoundary from '@/components/ErrorBoundary'

// NOTE: Security headers are now defined statically in index.html
// Dynamic security initialization removed for iOS Safari compatibility
// iOS Safari throws "Operation is insecure" when JavaScript manipulates httpEquiv meta tags

const app = (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
const container = document.getElementById("root")!;

// Public pages are prerendered at build time (scripts/prerender.mjs), so on a first visit the
// page is already on screen. Rendering the app straight into it would swap that content for
// loading skeletons while data is fetched. Instead, render off-screen and swap once loaded.
// "*" marks the prerendered 404 page, which is served at any unknown URL.
const marker = container.dataset.prerendered;
if ((marker === window.location.pathname || marker === "*") && container.hasChildNodes()) {
  const next = document.createElement("div");
  next.style.cssText = "position:absolute;top:0;left:0;width:100%;visibility:hidden;pointer-events:none";
  next.setAttribute("aria-hidden", "true");
  container.after(next);
  createRoot(next).render(app);

  // The prerendered page has no event handlers, so the first time the visitor interacts with
  // it, show the live app at once rather than letting a click on a button go nowhere.
  let interacted = false;
  const interact = () => { interacted = true; };
  for (const type of ["pointerdown", "keydown", "touchstart"]) container.addEventListener(type, interact, { once: true, capture: true });

  const started = performance.now();
  const swap = () => {
    const loading = !next.hasChildNodes() || next.querySelector(".animate-pulse, .animate-spin");
    if (!next.hasChildNodes() || (loading && !interacted && performance.now() - started < 4000)) {
      setTimeout(swap, interacted ? 16 : 50);
      return;
    }
    next.removeAttribute("style");
    next.removeAttribute("aria-hidden");
    container.remove();
    next.id = "root";
  };
  swap();
} else {
  createRoot(container).render(app);
}
