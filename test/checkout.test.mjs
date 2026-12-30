// node --test test/*.test.mjs   Stripe is faked here; nothing leaves your machine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkout, counts, sessionParams } from '../netlify/checkout.mjs';
import { badDrop, badSoldOut, dropState, listProducts } from '../src/data.mjs';

const shop = { flour: { name: 'Flour', price: 12.1 }, tee: { name: 'Tee', price: 30, sizes: ['XS', 'S'] }, blank: { name: 'No price', price: null } };
const s = { shippingRates: [{ name: 'Standard', price: 5 }], shipCountries: ['US'], salesTax: false };
const run = async (items, { opt = {}, reply = { url: 'https://checkout.stripe.com/x' }, ok = true } = {}) => {
  let sent; const fetch = async (url, init) => { sent = { url, init }; return Response.json(reply, { status: ok ? 200 : 400 }); };
  const r = await checkout(new Request('https://shop.test/api/checkout', { method: 'POST', body: JSON.stringify({ items }) }), { key: 'sk_test_x', s, shop, fetch, ...opt });
  return { status: r.status, body: await r.json(), sent };
};

test('prices come from the server, not the cart', async () => {
  const { body, sent } = await run([{ id: 'flour', size: '', qty: 2, price: 0.01 }, { id: 'tee', size: 'XS', qty: 1 }]);
  assert.equal(body.url, 'https://checkout.stripe.com/x');
  const p = sent.init.body;
  assert.equal(p.get('line_items[0][price_data][unit_amount]'), '1210');
  assert.equal(p.get('line_items[0][quantity]'), '2');
  assert.equal(p.get('line_items[1][price_data][product_data][name]'), 'Tee, XS');
  assert.equal(p.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '500');
  assert.equal(p.get('shipping_address_collection[allowed_countries][0]'), 'US');
  assert.equal(p.get('success_url'), 'https://shop.test/order-confirmed.html?session_id={CHECKOUT_SESSION_ID}');
});
test('bad carts never reach Stripe', async () => {
  for (const items of [undefined, [], [null], [{ id: 'nope', qty: 1 }], [{ id: '__proto__', qty: 1 }], [{ id: 'blank', qty: 1 }], [{ id: 'flour', qty: -1 }], [{ id: 'flour', qty: 1.5 }], [{ id: 'flour', qty: 100 }], [{ id: 'tee', qty: 1 }], [{ id: 'tee', size: 'XXXL', qty: 1 }], [{ id: 'flour', size: 'S', qty: 1 }]]) {
    const r = await run(items); assert.equal(r.status, 400); assert.equal(r.sent, undefined);
  }
});
test('closed without a key, shipping rates or countries', async () => {
  const cart = [{ id: 'flour', qty: 1 }];
  for (const opt of [{ key: '' }, { s: { ...s, shippingRates: null } }, { s: { ...s, shipCountries: null } }]) assert.equal((await run(cart, { opt })).status, 503);
});
test('Stripe errors stay private', async () => {
  const log = console.error; console.error = () => {};
  const r = await run([{ id: 'flour', qty: 1 }], { ok: false, reply: { error: { message: 'secret detail' } } });
  console.error = log;
  assert.equal(r.status, 502); assert.deepEqual(r.body, { error: 'unavailable' });
});
test('order status', async () => {
  const get = async (id, reply) => { const r = await checkout(new Request(`https://shop.test/api/checkout?session_id=${id}`), { key: 'k', fetch: async () => Response.json(reply) }); return [r.status, (await r.json()).status]; };
  assert.deepEqual(await get('cs_test_a1', { status: 'complete', payment_status: 'paid', customer_details: { email: 'x' } }), [200, 'paid']);
  assert.deepEqual(await get('cs_test_a1', { status: 'complete', payment_status: 'unpaid' }), [200, 'processing']);
  assert.deepEqual(await get('cs_test_a1', { status: 'open', payment_status: 'unpaid' }), [200, 'open']);
  assert.deepEqual(await get('cs_test_a1', { status: 'complete', payment_status: 'something_new' }), [200, 'processing']);
  assert.equal((await get('../customers', {}))[0], 400);
});
test('sold out items never reach Stripe', async () => {
  const shop = listProducts(['salt', 'dry-heat:XS', 'preheat']); for (const p of Object.values(shop)) p.price = 10;
  for (const l of [{ id: 'salt' }, { id: 'dry-heat', size: 'XS' }, { id: 'preheat', size: 'M' }, { id: 'pizza-night' }]) {
    const r = await run([{ id: 'pizza-flour', size: '', qty: 1 }, { size: '', ...l, qty: 1 }], { opt: { shop } });
    assert.equal(r.status, 409); assert.equal(r.body.error, 'sold_out'); assert.equal(r.sent, undefined);
  }
  assert.equal((await run([{ id: 'dry-heat', size: 'S', qty: 1 }], { opt: { shop, drop: () => 'live' } })).status, 200);
});
test('every size out means the shirt is out; typos are caught', () => {
  assert.equal(listProducts(['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(z => `preheat:${z}`)).preheat.out, true);
  assert.deepEqual(badSoldOut(['salt', 'preheat:XS', 'pizza-night', 'slat', 'salt:M', 'preheat:XXXL']), ['slat', 'salt:M', 'preheat:XXXL']);
});
test('the drop opens and closes on time', () => {
  const d = { items: [], opens: '2027-03-05T17:00:00-07:00', closes: '2027-03-08T17:00:00-07:00' }, at = t => dropState(d, Date.parse(t));
  assert.equal(at('2027-03-05T23:59:59Z'), 'soon'); assert.equal(at('2027-03-06T00:00:00Z'), 'live'); assert.equal(at('2027-03-09T00:00:00Z'), 'over');
  assert.equal(dropState({ ...d, opens: null }), 'soon'); assert.equal(dropState({ ...d, closes: null }, Date.parse('2030-01-01')), 'live');
  d.ships = 'in April'; d.printToOrder = true; assert.equal(badDrop(d), '');
  for (const x of [{ opens: '2027-03-05T17:00:00' }, { opens: 'Friday' }, { closes: d.opens }, { opens: null }, { ships: null }, { closes: null }, { items: ['salt'] }]) assert.notEqual(badDrop({ ...d, ...x }), '');
});
test('drop items only sell while it is open', async () => {
  const shop = { tee: { name: 'Tee', price: 30, sizes: ['S'], drop: true }, flour: { name: 'Flour', price: 12 } }, tee = [{ id: 'tee', size: 'S', qty: 1 }];
  for (const st of ['soon', 'over']) { const r = await run(tee, { opt: { shop, drop: () => st } }); assert.equal(r.status, 409); assert.equal(r.body.error, 'drop_closed'); assert.equal(r.sent, undefined); }
  const live = await run(tee, { opt: { shop, drop: () => 'live' } }); assert.equal(live.status, 200); assert.ok(live.sent.init.body.get('expires_at') > Date.now() / 1000 + 1800);
  const flour = await run([{ id: 'flour', qty: 1 }], { opt: { shop, drop: () => 'soon' } }); assert.equal(flour.status, 200); assert.equal(flour.sent.init.body.get('expires_at'), null);
});
test('print to order: sizes are counted and the ship date is on the payment page', () => {
  const line = (id, size, qty) => ({ id, size, qty, name: id, amount: 100, drop: id === 'tee' }), lines = [line('tee', 'XS', 2), line('tee', 'S', 1), line('tee', 'XS', 1), line('flour', '', 1)];
  assert.deepEqual(counts(lines), { 'tee XS': '3', 'tee S': '1', flour: '1' });
  assert.match(sessionParams(lines, 'https://x.test', s, true, 'in April').custom_text.submit.message, /ship in April\. Everything else ships right away/);
  assert.doesNotMatch(sessionParams(lines.slice(0, 3), 'https://x.test', s, true, 'in April').custom_text.submit.message, /Everything else/);
  assert.equal(sessionParams(lines, 'https://x.test', s, false, 'in April').custom_text, undefined);
});
