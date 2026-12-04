/** True when the shopper has asked their device for less motion. */
export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> };
};

let committed: (() => void) | null = null;

/** Called by the shop layout once the new page is on screen, so the transition can play into it. */
export function pageCommitted() {
  committed?.();
  committed = null;
}

/**
 * Runs a page change inside a browser view transition, so the old page dissolves into the new one
 * instead of swapping in a single frame. The router renders pages in a React transition, so the snapshot
 * of the new page waits for pageCommitted() (or a short timeout). Browsers without view transitions just change page.
 */
export function withViewTransition(update: () => void) {
  const doc = document as ViewTransitionDoc;
  if (!doc.startViewTransition || reducedMotion() || document.visibilityState !== 'visible') return update();
  const root = document.documentElement;
  root.classList.add('vt');
  const t = doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        committed?.();
        const timer = window.setTimeout(() => {
          if (committed === done) committed = null;
          resolve();
        }, 400);
        const done = () => {
          window.clearTimeout(timer);
          resolve();
        };
        committed = done;
        update();
      }),
  );
  const clear = () => root.classList.remove('vt');
  t.finished.then(clear, clear);
}

/**
 * Sends every plain click on an in-shop link through a view transition. Works for React Router links and
 * ordinary anchors alike, and leaves new-tab clicks, downloads, outside links and same-page anchors alone.
 */
export function smoothLinkClicks(go: (to: string) => void): () => void {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.noTransition != null) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    if (base && !url.pathname.startsWith(base)) return;
    if (url.pathname === location.pathname) return; // filters, hashes and the current page need no page change
    e.preventDefault();
    const to = url.pathname.slice(base.length) + url.search + url.hash;
    withViewTransition(() => go(to || '/'));
  };
  // Capture runs before React's own click handlers, and a prevented click makes <Link> stand down.
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}

const EXIT_MS = 320;

/**
 * Pop-ups, sheets and the bot panel close by unmounting, which would make them vanish in one frame.
 * Elements marked with data-exit are put back for a moment after React removes them, play a closing
 * animation, then go for good. React never sees the copy, so no component needs closing state.
 */
export function installExitAnimations(): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};
  const mo = new MutationObserver((records) => {
    if (reducedMotion()) return;
    for (const r of records) {
      r.removedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement) || !node.hasAttribute('data-exit') || node.isConnected) return;
        if (!r.target.isConnected || node.classList.contains('exiting')) return;
        const parent = r.target as Element;
        const next = r.nextSibling && r.nextSibling.parentNode === parent ? r.nextSibling : null;
        node.classList.add('exiting');
        node.setAttribute('aria-hidden', 'true');
        node.inert = true;
        parent.insertBefore(node, next);
        let done = false;
        const remove = () => {
          if (done) return;
          done = true;
          node.remove();
        };
        node.addEventListener('animationend', (e) => e.target === node && remove());
        window.setTimeout(remove, EXIT_MS + 80);
      });
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return () => mo.disconnect();
}
