import { useEffect, useRef, useState, type ReactNode } from 'react';

// One observer for every Reveal on the page, rather than one each, so long product grids stay light to scroll.
const callbacks = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;

function watch(el: Element, onShow: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    onShow();
    return () => {};
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        callbacks.get(entry.target)?.();
        callbacks.delete(entry.target);
        observer!.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  );
  callbacks.set(el, onShow);
  observer.observe(el);
  return () => {
    callbacks.delete(el);
    observer?.unobserve(el);
  };
}

/** Fades and lifts its children into view the first time they scroll on screen. */
export default function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return watch(el, () => setShown(true));
  }, []);

  return (
    <div ref={ref} className={`reveal ${shown ? 'in' : ''} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}
