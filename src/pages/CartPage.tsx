import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { resolveCart, useCart, lineKey } from '../lib/cart';
import { isLight } from '../lib/colors';
import { formatPrice } from '../lib/format';
import { useStore } from '../lib/store';
import type { PaymentMethod } from '../lib/types';
import { TruckIcon } from '../components/FreeDelivery';
import { buildOrderMessage, PAYMENT_LABELS, whatsappLink, type CustomerDetails } from '../lib/whatsapp';
import Img from '../components/Img';

export default function CartPage() {
  const cart = useCart();
  const { products, settings, loading } = useStore();
  const [payment, setPayment] = useState<PaymentMethod>('cod');
  const [customer, setCustomer] = useState<CustomerDetails>({ name: '', phone: '', address: '', notes: '' });
  const [sent, setSent] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [cardNotice, setCardNotice] = useState(false);

  const items = resolveCart(cart.items, products);
  const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const problems = loading ? [] : items.filter((i) => !i.orderable);
  const missing = (['name', 'phone', 'address'] as const).filter((k) => !customer[k].trim());
  const hasNumber = Boolean(settings.whatsapp_number);

  function update<K extends keyof CustomerDetails>(key: K, value: string) {
    setCustomer((c) => ({ ...c, [key]: value }));
  }

  function placeOrder() {
    if (missing.length) {
      setShowErrors(true);
      return;
    }
    if (problems.length || !hasNumber) return;
    const message = buildOrderMessage(items, payment, customer, settings);
    window.open(whatsappLink(settings.whatsapp_number, message), '_blank', 'noopener');
    setSent(true);
  }

  if (cart.items.length === 0) {
    return (
      <div className="container page empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Browse the collection and add something you like.</p>
        <Link to="/" className="btn">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="caps" style={{ fontSize: '1.3rem', marginBottom: 24 }}>
        Your cart
      </h1>
      <div className="cart-layout">
        <div>
          {items.map((item) => {
            const cover = item.product?.images[0];
            return (
              <div className="cart-item" key={lineKey(item)}>
                <Link to={`/product/${item.productId}`} className="thumb">
                  {cover ? <Img src={cover} alt="" /> : <div className="img-placeholder">—</div>}
                </Link>
                <div className="stack" style={{ minWidth: 0 }}>
                  <div>
                    <strong>{item.product?.name ?? 'No longer available'}</strong>
                    <div className="small muted">
                      {item.color && (
                        <>
                          <span className="cart-color">
                            <span
                              className={`color-dot ${isLight(item.product?.colors.find((c) => c.name === item.color)?.hex ?? '') ? 'light' : ''}`}
                              style={{ background: item.product?.colors.find((c) => c.name === item.color)?.hex ?? 'transparent' }}
                            />
                            {item.color}
                          </span>{' '}
                          ·{' '}
                        </>
                      )}
                      Size {item.size} · {formatPrice(item.product?.price ?? 0, settings.currency)}
                    </div>
                    {!loading && !item.orderable && (
                      <div className="small error">
                        {!item.size.trim() || (item.product?.colors.length && !item.color)
                          ? 'Size or colour missing. Please remove this item and add it again from the product page.'
                          : item.available === 0
                          ? 'Out of stock. Please remove this item.'
                          : `Only ${item.available} available. Please lower the quantity.`}
                      </div>
                    )}
                  </div>
                  <div className="row">
                    <div className="qty">
                      <button
                        onClick={() => cart.setQuantity(lineKey(item), item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() => cart.setQuantity(lineKey(item), item.quantity + 1)}
                        disabled={item.quantity >= item.available}
                        aria-label="Increase"
                      >
                        +
                      </button>
                    </div>
                    <button className="link-btn small" onClick={() => cart.remove(lineKey(item))}>
                      Remove
                    </button>
                  </div>
                </div>
                <div className="line-total" style={{ fontWeight: 500 }}>
                  {formatPrice(item.lineTotal, settings.currency)}
                </div>
              </div>
            );
          })}
          <p style={{ marginTop: 16 }}>
            <Link to="/" className="small">
              ← Continue shopping
            </Link>
          </p>
        </div>

        <aside className="summary stack">
          <h2 className="caps" style={{ fontSize: '0.9rem' }}>
            Order summary
          </h2>
          <div>
            {items.map((i) => (
              <div className="summary-row small" key={lineKey(i)}>
                <span>
                  {i.product?.name} ({[i.color, i.size].filter(Boolean).join(', ')}) × {i.quantity}
                </span>
                <span>{formatPrice(i.lineTotal, settings.currency)}</span>
              </div>
            ))}
            <div className="summary-row small summary-delivery">
              <span>
                <TruckIcon /> Delivery (island wide)
              </span>
              <span>Free</span>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>{formatPrice(total, settings.currency)}</span>
            </div>
          </div>

          <div>
            <p className="small caps" style={{ fontWeight: 500, marginBottom: 8 }}>
              Payment method
            </p>
            <div className="pay-options">
              {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => (
                <label key={m} className={`pay-option ${payment === m ? 'active' : ''}`}>
                  <input type="radio" name="payment" checked={payment === m} onChange={() => setPayment(m)} />
                  <span>
                    <strong>{PAYMENT_LABELS[m]}</strong>
                    <span className="small muted" style={{ display: 'block' }}>
                      {m === 'cod' ? 'Pay in cash when your order arrives.' : 'Transfer to our bank account and send the receipt on WhatsApp.'}
                    </span>
                  </span>
                </label>
              ))}
              <label className="pay-option pay-option-off">
                <input type="radio" name="payment" checked={false} onChange={() => setCardNotice(true)} />
                <span>
                  <strong>
                    Card Payment <span className="soon-tag">Coming soon</span>
                  </strong>
                  <span className="small muted" style={{ display: 'block' }}>
                    Visa, Mastercard and other cards.
                  </span>
                </span>
              </label>
            </div>
            {payment === 'bank' && (
              <div style={{ marginTop: 12 }}>
                <p className="small" style={{ marginBottom: 6 }}>
                  Bank details
                </p>
                <div className="bank-box">
                  {settings.bank_details || 'Bank details will be shared on WhatsApp.'}
                </div>
              </div>
            )}
          </div>

          <div className="stack">
            <p className="small caps" style={{ fontWeight: 500, margin: 0 }}>
              Delivery details
            </p>
            <label className="field">
              <span>Full name *</span>
              <input className="input" value={customer.name} onChange={(e) => update('name', e.target.value)} autoComplete="name" />
            </label>
            <label className="field">
              <span>Phone *</span>
              <input className="input" type="tel" value={customer.phone} onChange={(e) => update('phone', e.target.value)} autoComplete="tel" />
            </label>
            <label className="field">
              <span>Delivery address *</span>
              <textarea className="input" value={customer.address} onChange={(e) => update('address', e.target.value)} autoComplete="street-address" />
            </label>
            <label className="field">
              <span>Notes (optional)</span>
              <input className="input" value={customer.notes} onChange={(e) => update('notes', e.target.value)} />
            </label>
            {showErrors && missing.length > 0 && (
              <p className="small error">Please fill in your name, phone and delivery address.</p>
            )}
          </div>

          {problems.length > 0 && (
            <p className="small error">Some items need fixing before you can order (size missing or not enough stock). Please update your cart.</p>
          )}
          {!hasNumber && <p className="small error">Online ordering is not set up yet. Please check back soon.</p>}

          <button className="btn btn-block" onClick={placeOrder} disabled={problems.length > 0 || !hasNumber || loading}>
            <WhatsAppIcon /> Place order on WhatsApp
          </button>
          <p className="small muted" style={{ margin: 0 }}>
            Your order is sent to us on WhatsApp, where we confirm availability and delivery. No online payment is needed.
          </p>

          {sent && (
            <div className="notice stack">
              <span>WhatsApp should have opened with your order. Once you have sent the message, you can clear your cart.</span>
              <button className="btn btn-outline btn-sm" onClick={() => cart.clear()}>
                Clear cart
              </button>
            </div>
          )}
        </aside>
      </div>
      {cardNotice && (
        <CardNotice
          onClose={() => setCardNotice(false)}
          onPick={(m) => {
            setPayment(m);
            setCardNotice(false);
          }}
        />
      )}
    </div>
  );
}

function CardNotice({ onClose, onPick }: { onClose: () => void; onPick: (m: PaymentMethod) => void }) {
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" data-exit onClick={onClose}>
      <div
        className="modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="card-notice-title"
        aria-describedby="card-notice-text"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="eyebrow">Card payment</p>
        <h2 id="card-notice-title">Not available yet</h2>
        <p id="card-notice-text" className="muted">
          Card payment is not available as of now. Please use Cash on Delivery or Bank Transfer to place your order.
        </p>
        <div className="modal-actions">
          <button ref={first} type="button" className="btn btn-gold" onClick={() => onPick('cod')}>
            Use {PAYMENT_LABELS.cod}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => onPick('bank')}>
            Use {PAYMENT_LABELS.bank}
          </button>
        </div>
      </div>
    </div>
  );
}
