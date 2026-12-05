/**
 * Starts the app on top of a page that scripts/prerender.mjs prerendered at build time.
 *
 * The prerendered page is already on screen. Rendering the app straight into it would replace
 * that content with a spinner while the route's code loads, then with skeletons while its data
 * loads: the page would lose its heading and text for a moment, for visitors and for crawlers
 * that run JavaScript. So the app renders out of sight first and is swapped in once loaded.
 *
 * "Out of sight" is a shadow root inside a fixed, clipped, hidden box. A plain hidden <div>
 * is still part of the document, so a crawler reading the DOM meanwhile saw every heading and
 * landmark twice, and a wide element in it made the page scroll sideways on a phone. Content
 * in a shadow root is not in the document's HTML or its querySelector results, and a fixed
 * box never widens the page.
 */
export function bootOverPrerendered(container: HTMLElement, render: (el: HTMLElement) => void) {
  // "*" marks the prerendered 404 page, which is served at any unknown URL.
  const marker = container.dataset.prerendered;
  if (!((marker === window.location.pathname || marker === "*") && container.hasChildNodes())) {
    render(container);
    return;
  }

  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;top:0;left:0;width:100%;height:100%;overflow:hidden;visibility:hidden;pointer-events:none;z-index:-1";
  host.setAttribute("aria-hidden", "true");
  const shadow = host.attachShadow({ mode: "open" });
  // The app's stylesheets, so it lays out (and measures) as it will once it is on screen.
  for (const sheet of document.querySelectorAll('link[rel="stylesheet"], style')) shadow.append(sheet.cloneNode(true));
  const next = document.createElement("div");
  shadow.append(next);
  container.after(host);
  render(next);

  // The prerendered page has no event handlers, so the first time the visitor interacts with
  // it, show the live app at once rather than letting a click on a button go nowhere.
  let interacted = false;
  const interact = () => { interacted = true; };
  for (const type of ["pointerdown", "keydown", "touchstart"]) container.addEventListener(type, interact, { once: true, capture: true });

  const started = performance.now();
  const swap = () => {
    const loading = next.querySelector(".animate-pulse, .animate-spin");
    if (!next.hasChildNodes() || (loading && !interacted && performance.now() - started < 4000)) {
      setTimeout(swap, interacted ? 16 : 50);
      return;
    }
    container.replaceWith(next); // React's event listeners live on `next`, so they move with it
    host.remove();
    next.id = "root";
    // Moving a video out of the shadow root pauses it; resume the ones meant to autoplay.
    for (const video of next.querySelectorAll("video")) if (video.autoplay && video.paused) video.play().catch(() => {});
  };
  swap();
}
