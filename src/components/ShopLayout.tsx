import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { useStore } from '../lib/store';
import { pageCommitted, smoothLinkClicks } from '../lib/motion';
import { isConfigured } from '../lib/supabase';
import { whatsappLink } from '../lib/whatsapp';
import { TruckIcon } from './FreeDelivery';
import DevCredit from './DevCredit';
import Logo from './Logo';
import Socials from './Socials';
import { OfferBar, OfferDock, OfferPopup } from './Offers';
import WhatsAppIcon from './WhatsAppIcon';
import WillsBot from './WillsBot';

export default function ShopLayout() {
  const { count } = useCart();
  const { settings, products, promotions } = useStore();
  const hasWhatsApp = Boolean(settings.whatsapp_number);
  const inquiry = `Hello ${settings.store_name}, I have a question.`;
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const lastPath = useRef(pathname);

  // Opening a page starts at its top, so a product shows its photos first. Back and forward keep the browser's own
  // position, and filter or sort changes (same page, new query) never move the page.
  useLayoutEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (navigationType !== 'POP') window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    pageCommitted();
  }, [pathname, navigationType]);

  // In-shop links dissolve from page to page instead of cutting.
  useEffect(() => smoothLinkClicks((to) => navigate(to)), [navigate]);

  // One read per frame at most: the header state and the gold progress line follow the scroll without
  // re-rendering the page or restyling the whole document.
  useEffect(() => {
    let frame = 0;
    let max = 1;
    let wasScrolled: boolean | null = null;
    const measure = () => {
      max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    const paint = () => {
      frame = 0;
      const y = window.scrollY;
      const isScrolled = y > 24;
      if (isScrolled !== wasScrolled) setScrolled((wasScrolled = isScrolled));
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, y / max).toFixed(4)})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(document.body);
    measure();
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      {!isConfigured && (
        <div className="demo-banner">
          Demo mode: showing sample products. Add your Supabase keys to go live (see README).
        </div>
      )}
      <div ref={progressRef} className="scroll-progress" aria-hidden="true" />
      <div className="announcement">
        <TruckIcon />
        <span className="announcement-text">Island wide free delivery</span>
      </div>
      <OfferBar />
      <header className={`header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container">
          <Link to="/" className="logo" aria-label={settings.store_name}>
            <Logo />
          </Link>
          <nav className="nav">
            <NavLink to="/" end>
              Shop
            </NavLink>
            {hasWhatsApp && (
              <a href={whatsappLink(settings.whatsapp_number, inquiry)} target="_blank" rel="noreferrer">
                Contact
              </a>
            )}
            <NavLink to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
              Cart <span key={count} className="badge-count bump">{count}</span>
            </NavLink>
          </nav>
        </div>
      </header>

      <main key={pathname} className="page-fade">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container stack">
          <div className="footer-top">
            <div className="logo">
              <Logo />
            </div>
            <div className="footer-follow">
              <span className="small caps">Follow us</span>
              <Socials />
            </div>
          </div>
          <p>
            Orders are confirmed on WhatsApp. Pay by Cash on Delivery or bank transfer.
            {settings.delivery_note && <><br />{settings.delivery_note}</>}
          </p>
          {hasWhatsApp && (
            <p>
              Questions?{' '}
              <a href={whatsappLink(settings.whatsapp_number, inquiry)} target="_blank" rel="noreferrer">
                Chat with us on WhatsApp
              </a>
            </p>
          )}
          <p className="small muted">
            © {new Date().getFullYear()} {settings.store_name}
          </p>
          <DevCredit />
        </div>
      </footer>

      {hasWhatsApp && (
        <a
          className="wa-float"
          href={whatsappLink(settings.whatsapp_number, inquiry)}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat with us on WhatsApp"
        >
          <WhatsAppIcon size={28} />
        </a>
      )}
      <WillsBot />
      {promotions.length > 0 && (
        <>
          <OfferDock promotions={promotions} products={products} />
          <OfferPopup promotions={promotions} products={products} />
        </>
      )}
    </>
  );
}
