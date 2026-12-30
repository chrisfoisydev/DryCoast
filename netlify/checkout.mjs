// Stripe Checkout, no dependencies. Standard Request in, Response out, so it can move to another host.
import { settings, sellable, drop as theDrop, dropState } from '../src/data.mjs';

const API = 'https://api.stripe.com/v1/checkout/sessions';
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const cents = n => Math.round(n * 100);
const priced = n => typeof n === 'number' && Number.isFinite(n) && n >= .01;

/** Cart from the browser -> checked lines priced by us. Returns null if anything is off. */
export function readCart(items, shop = sellable) {
  if (!Array.isArray(items) || !items.length || items.length > 100) return null;
  const lines = [];
  for (const l of items) {
    const it = l && typeof l.id === 'string' && Object.hasOwn(shop, l.id) && shop[l.id];
    if (!it || !priced(it.price) || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 99) return null;
    if (it.sizes ? !it.sizes.includes(l.size) : l.size) return null;
    lines.push({ id: l.id, size: l.size || '', qty: l.qty, name: it.name + (l.size ? `, ${l.size}` : ''), note: it.note, drop: !!it.drop, amount: cents(it.price) });
  }
  return lines;
}

/** { 'dry-heat XS': '2' }: shows on the payment in Stripe, and becomes one column per item when you export payments */
export const counts = lines => { const n = {}; for (const l of lines) { const k = l.id + (l.size && ` ${l.size}`); n[k] = String(+(n[k] || 0) + l.qty); } return n; };

/** @returns {import('stripe').Stripe.Checkout.SessionCreateParams} */
export function sessionParams(lines, origin, s = settings, dropped = false, ships = theDrop.printToOrder && theDrop.ships) {
  return {
    mode: 'payment',
    success_url: `${origin}/order-confirmed.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/order-canceled.html`,
    line_items: lines.map(l => ({
      quantity: l.qty,
      price_data: { currency: 'usd', unit_amount: l.amount, product_data: { name: l.name, ...(l.note && { description: l.note }), metadata: { id: l.id, size: l.size } } },
    })),
    shipping_address_collection: { allowed_countries: s.shipCountries },
    shipping_options: s.shippingRates.map(r => ({ shipping_rate_data: { type: 'fixed_amount', display_name: r.name, fixed_amount: { amount: cents(r.price), currency: 'usd' } } })),
    ...(dropped && ships && { custom_text: { submit: { message: `Shirts are printed after the drop closes. They ship ${ships}.${lines.some(l => !l.drop) ? ' Everything else ships right away, in its own box.' : ''}` } } }),
    payment_intent_data: { metadata: counts(lines) },
    ...(dropped && { expires_at: Math.floor(Date.now() / 1000) + 31 * 60 }), // Stripe's minimum is 30 minutes
    ...(s.salesTax && { automatic_tax: { enabled: true } }),
  };
}

/** { a: [{ b: 1 }] } -> a[0][b]=1, the way Stripe reads it */
export function encode(value, key = '', out = new URLSearchParams()) {
  if (value !== null && typeof value === 'object') for (const [k, v] of Object.entries(value)) encode(v, key ? `${key}[${k}]` : k, out);
  else if (value !== undefined) out.append(key, String(value));
  return out;
}

export const soldOutIn = (items, shop = sellable) => Array.isArray(items) && items.some(l => {
  const it = l && typeof l.id === 'string' && Object.hasOwn(shop, l.id) && shop[l.id];
  return it && (it.out || it.outSizes?.includes(l.size));
});

export async function checkout(request, { key, s = settings, shop = sellable, drop = dropState, fetch = globalThis.fetch } = {}) {
  const { origin, searchParams } = new URL(request.url);
  if (!key) return json({ error: 'not_configured' }, 503);
  const stripe = async (url, init) => {
    const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${key}` } });
    const body = await r.json();
    if (!r.ok) { console.error('Stripe', r.status, body.error?.type, body.error?.message); throw new Error('stripe'); }
    return body;
  };
  try {
    if (request.method === 'GET') {
      const id = searchParams.get('session_id') || '';
      if (!/^cs_(test|live)_[A-Za-z0-9]{1,200}$/.test(id)) return json({ error: 'bad_session' }, 400);
      const o = await stripe(`${API}/${id}`);
      return json({ status: o.status !== 'complete' ? o.status : ['paid', 'no_payment_required'].includes(o.payment_status) ? 'paid' : 'processing' });
    }
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    if (!s.shippingRates?.length || !s.shipCountries?.length) return json({ error: 'closed' }, 503);
    const body = await request.json().catch(() => null);
    if (soldOutIn(body?.items, shop)) return json({ error: 'sold_out' }, 409);
    const dropped = Array.isArray(body?.items) && body.items.some(l => Object.hasOwn(shop, l?.id) && shop[l.id].drop);
    if (dropped && drop() !== 'live') return json({ error: 'drop_closed' }, 409);
    const lines = readCart(body?.items, shop);
    if (!lines) return json({ error: 'bad_cart' }, 400);
    const o = await stripe(API, { method: 'POST', body: encode(sessionParams(lines, origin, s, dropped)) });
    return json({ url: o.url });
  } catch (e) {
    if (e.message !== 'stripe') console.error('checkout', e.message);
    return json({ error: 'unavailable' }, 502);
  }
}
