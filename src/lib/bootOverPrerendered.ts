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
 *
 * Until the swap the visitor is using the prerendered page, which has no event handlers:
 * - a link click is left alone, so the browser loads that (prerendered) page;
 * - any other click is held back, the app is swapped in, and the click is replayed on the
 *   same element of the live app (a menu button, "Add to cart");
 * - focusing a form field swaps at once and moves focus to the live field, so nothing typed
 *   into the prerendered one is lost.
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

  let swapped = false;
  const swap = () => {
    if (swapped) return;
    swapped = true;
    container.replaceWith(next); // React's event listeners live on `next`, so they move with it
    host.remove();
    next.id = "root";
    // Moving a video out of the shadow root pauses it; resume the ones meant to autoplay.
    for (const video of next.querySelectorAll("video")) if (video.autoplay && video.paused) video.play().catch(() => {});
  };

  // Finds the element of the live app at the same place as `el` in the prerendered page, once
  // the two match there (same tag and text), and hands it to `act`. The app may not have
  // rendered that part yet (a product list still loading), so it keeps looking for a moment.
  const whenLive = (el: Element, act: (live: HTMLElement) => void) => {
    const path: number[] = [];
    for (let node: Element = el; node !== container; node = node.parentElement!) {
      path.unshift(Array.prototype.indexOf.call(node.parentElement!.children, node));
    }
    const { tagName, textContent } = el;
    const until = performance.now() + 5000;
    const look = () => {
      let match: Element | undefined = next;
      for (const i of path) match = match?.children[i];
      if (match instanceof HTMLElement && match.tagName === tagName && match.textContent === textContent) act(match);
      else if (performance.now() < until) setTimeout(look, 50);
    };
    look();
  };

  container.addEventListener(
    "click",
    (event) => {
      const target = event.target as Element;
      if (target.closest("a[href]")) return;
      event.preventDefault();
      event.stopPropagation();
      // A click on an icon inside a button belongs to the button.
      const control = target.closest("button, [role='button'], summary, label, input, select, textarea") ?? target;
      swap();
      if (container.contains(control) && control !== container) whenLive(control, (live) => live.click());
    },
    { capture: true },
  );
  container.addEventListener("focusin", (event) => {
    const target = event.target as Element;
    if (!target.matches("input, textarea, select, [contenteditable]")) return;
    swap();
    whenLive(target, (live) => live.focus());
  });

  const started = performance.now();
  const swapWhenLoaded = () => {
    if (swapped) return;
    const loading = !next.hasChildNodes() || next.querySelector(".animate-pulse, .animate-spin");
    if (loading && performance.now() - started < 4000) {
      setTimeout(swapWhenLoaded, 50);
      return;
    }
    if (next.hasChildNodes()) swap();
    else setTimeout(swapWhenLoaded, 50);
  };
  swapWhenLoaded();
}
