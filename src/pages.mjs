import { existsSync, readFileSync } from 'node:fs';
import { settings as S, bundle, packs, shirts, sizes, sizeChart, kinds, drive, sellable, drop, films, heroFilms } from './data.mjs';

export const all = [...packs, ...shirts];
const by = Object.fromEntries(all.map(p => [p.id, p]));
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const todo = t => `<span class="todo">[${t}]</span>`;
const or = (v, t) => v == null ? todo(t) : esc(v);
const price = v => v == null ? todo('add price') : `$${v.toFixed(2)}`;
const sizeOf = p => p.kind === 'shirts' ? sizes[0] + ' to ' + sizes.at(-1) : or(p.size, p.sizeLabel);
const gone = () => `<p class="btn gone">Sold out</p>`;
// Drop state is shown by CSS from <html data-drop>, which the script keeps current.
const when = (state, tag, html, cls = '') => `<${tag} data-when="${state}"${cls && ` class="${cls}"`}>${html}</${tag}>`;
const clock = '<span data-clock role="timer"></span>';
const dropLine = () => when('soon', 'span', drop.opens ? `Opens in ${clock}` : todo('add drop date')) + when('live', 'span', drop.closes ? `Open. Closes in ${clock}` : 'Open now') + when('over', 'span', 'This drop is over');
const ships = () => `Printed after the drop closes. Ships ${or(drop.ships, 'add ship date')}.`;
const signup = id => `<form data-signup><label for="${id}">Email</label><div class="row"><input id="${id}" name="email" type="email" autocomplete="email" required placeholder="you@example.com"><button class="btn main">Sign up</button></div>
  <p class="note" role="status" hidden></p></form>`;
const word = n => readFileSync(new URL(`./words/${n}.svg`, import.meta.url), 'utf8');

// Lemon-slice sun: flat shapes only
const wedge = i => { const a = (i * 40 - 90 + 4) * Math.PI / 180, b = a + 32 * Math.PI / 180, m = (a + b) / 2, P = (r, t) => (50 + r * Math.cos(t)).toFixed(1) + ' ' + (50 + r * Math.sin(t)).toFixed(1); return `M${P(6, m)}L${P(37, a)}A37 37 0 0 1 ${P(37, b)}Z`; };
const lemon = c => `<svg class="lemon ${c}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="49" fill="#FB6A1E"/><circle cx="50" cy="50" r="44" fill="#F6E4D6"/><path fill="#FDD00A" stroke="#FDD00A" stroke-width="2" stroke-linejoin="round" d="${[...Array(9).keys()].map(wedge).join('')}"/></svg>`;

// Landing videos: a clip shows up here as soon as tools/film.py has made it
const shot = id => ['mp4', 'webp'].every(x => existsSync(new URL(`./film/${id}.${x}`, import.meta.url)));
const clip = (id, alt) => `<video data-film muted loop playsinline preload="none" poster="film/${id}.webp" src="film/${id}.mp4" aria-label="${esc(alt)}"></video>`;
const filmed = heroFilms.every(f => shot(f.id));

const img = (p, view = '', eager) => {
  const at = eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  if (p.kind !== 'shirts') return `<img src="img/${p.id}-880.webp" width="880" height="1060" alt="${esc(p.alt)}" ${at}>`;
  view ||= 'back';
  const alt = { back: `Back of the ${p.color.toLowerCase()} “${p.name}” T-shirt, printed with ${p.art}.`, front: `Front of the ${p.color.toLowerCase()} “${p.name}” T-shirt, with the Dry Coast logo on the chest.`, art: `Close-up of the “${p.name}” back print: ${p.art}.` }[view];
  return `<img src="img/${p.id}-${view}-1000.webp" srcset="img/${p.id}-${view}-480.webp 480w, img/${p.id}-${view}-1000.webp 1000w" sizes="${eager !== undefined ? '(min-width:900px) 55vw, 100vw' : '(min-width:900px) 25vw, 75vw'}" width="1000" height="${view === 'art' ? 836 : 734}" alt="${esc(alt)}" ${at}>`;
};

const LINEUP = 'All nine Dry Coast products in a row: bags of Pizza Flour, High-Protein Bread Flour and All-Purpose Flour, square bottles marked OIL, ZEST, HOT and HERB, a jar of Pizza Tomato Sauce and a jar of Citrus Finishing Salt.';
const lineup = (alt, c = 'full', n = 'lineup', w = 1800, h = 680) => `<img class="${c}" src="img/${n}-900.webp" srcset="img/${n}-900.webp 900w, img/${n}-${w}.webp ${w}w" sizes="${c === 'full' ? '100vw' : '(min-aspect-ratio:1/1) 84vw, 200vw'}" width="${w}" height="${h}" alt="${alt}">`;
const top = (w, h1, sub, theme, more = '') => `<section class="top t-${w} ${theme}"><h1 class="sr">${h1}</h1><div class="art">${word(w)}${w === 'shop' ? lineup(LINEUP, 'stand', 'row', 1632, 398) : ''}</div><div class="wrap"><p class="big">${sub}</p>${more}</div></section>`;

export function pages(url) {
  const card = (p, h = 3) => `<li class="card ${p.theme}" data-kind="${p.kind}">
  <a href="${url('product-' + p.id)}" class="pic"${p.photo ? ` style="background:${p.photo}"` : ''}>${img(p)}</a>
  <div class="cap"><h${h}><a href="${url('product-' + p.id)}">${esc(p.short || p.name)}</a></h${h}></div>
  <div class="meta"><p>${sizeOf(p)}<br>${price(p.price)}</p>${sellable[p.id].out ? gone() : p.kind === 'shirts'
    ? (sellable[p.id].drop ? [['soon', 'See it'], ['live', 'Pick a size'], ['over', 'See it']] : [['', 'Pick a size']]).map(([w, t]) => `<a class="btn dark"${w && ` data-when="${w}"`} href="${url('product-' + p.id)}">${t}<span class="sr">: ${esc(p.name)}</span></a>`).join('')
    : `<button class="btn dark" type="button" data-add="${p.id}">Add<span class="sr"> ${esc(p.name)} to cart</span></button>`}</div></li>`;

  const home = `
<section class="hero blue${filmed ? ' filmed' : ''}"><div class="wrap">
  <h1 class="sr">Preheat to Phoenix.</h1>
  <div class="poster">${filmed ? `<div class="sky">${heroFilms.map(f => clip(f.id, f.alt)).join('')}</div>` : ''}<div role="img" aria-label="Phoenix meets the Pacific: a saguaro and a red Camelback Mountain on the left, a palm tree in front of a giant pizza sun on the right, and the headline between them, all reflected in rippling water.">${word('hero-tall')}${word('hero-mid')}${word('hero-wide')}</div></div>
  <div class="cta"><p class="big">Flour, oil, sauce and salt for pizza at home. Ocean not included.</p><a class="btn main" href="${url('shop')}">Shop</a></div>
</div></section>
<section class="cream reel"><div class="wrap"><h2>Same pizza.<br>Two forecasts.</h2><button class="btn dark" type="button" data-motion aria-pressed="false">Stop the motion</button></div>
  <ul class="films">${films.map(f => `<li class="film ${f.color}">${shot(f.id) ? clip(f.id, `${f.place}: ${f.shot}`) : todo(`add video: ${f.shot}`)}${word('s-' + f.art)}<div class="say"><p class="place">${f.place}</p><h3>${esc(f.line)}</h3><a class="btn main" href="${url('product-' + f.product)}">${esc(by[f.product].short || by[f.product].name)}</a></div></li>`).join('')}</ul></section>
<section class="cream sec"><div class="wrap"><h2>Nine things.<br>All for pizza.</h2></div>
  <ul class="grid nine">${packs.map(p => card(p)).join('')}</ul></section>
<section class="yellow sec bundle"><div class="wrap split">
  <div><h2>Pizza night.</h2><p class="big">One flour, one sauce, one oil, one bad idea, one salt. Friends sold separately.</p>
    <ul class="plain">${bundle.items.map(i => `<li><a href="${url('product-' + i)}">${esc(by[i].name)}</a></li>`).join('')}</ul>
    <p class="price">${price(S.bundlePrice)}</p>
    ${sellable[bundle.id].out ? gone() : `<button class="btn main" type="button" data-add="${bundle.id}">Add the bundle</button>`}</div>
  <div class="four">${bundle.items.map(i => img(by[i])).join('')}</div>
</div></section>
<section class="orange sec"><div class="wrap">${drop.items.length ? `<h2>${esc(drop.name)}.<br>${dropLine()}</h2>` : '<h2>Thin crust.<br>Thick skin.</h2>'}<p class="big">Five shirts. Logo on the front. The good part is on the back.${drop.items.length && drop.printToOrder ? ` ${ships()}` : ''}</p></div>
  <ul class="rail" tabindex="0" aria-label="Shirts">${shirts.map(p => card(p)).join('')}</ul></section>
<section class="cream story"><img src="img/pizza-poster-960.webp" srcset="img/pizza-poster-960.webp 960w, img/pizza-poster-1920.webp 1920w" sizes="100vw" width="1920" height="1075" loading="lazy" decoding="async" alt="Dry Coast poster: the giant word PIZZA on a blue horizon, with a saguaro, Joshua tree, wind turbine, palm and pier cut into it, a pizza for a sun, and its reflection rippling below in yellow, orange and pink.">
  <div class="wrap split sec"><h2>Phoenix to the Pacific.</h2><div><p class="big">Phoenix has the heat. Southern California has the water. We make pizza things for the drive between.</p><a class="btn dark" href="${url('story')}">Take the drive</a></div></div></section>
<section class="red sec signup"><div class="wrap split"><h2>Get the forecast.</h2>
  <div><p class="big">New things, when there are new things. ${drop.items.length ? 'Drops, before they open. ' : ''}It will be hot either way.</p>${signup('email')}</div></div></section>`;

  const shop = top('shop', 'Shop', 'Flour, oil, sauce, salt. Shirts for the spills.', 'yellow') + `
<section class="cream sec"><div class="wrap filters" role="group" aria-label="Filter products">${kinds.map(([k, n], i) => `<button type="button" class="tab" data-filter="${k}" aria-pressed="${!i}">${n.replace('&', '&amp;')}</button>`).join('')}</div>
<p class="sr" role="status" data-count></p><ul class="grid" data-list>${all.map(p => card(p, 2)).join('')}<li class="card promo" data-kind="bundle"><h2>Pizza night.</h2><p>${bundle.items.map(i => esc(by[i].short || by[i].name)).join(', ')}.<br>${price(S.bundlePrice)}</p>${sellable[bundle.id].out ? gone() : `<button class="btn dark" type="button" data-add="${bundle.id}">Add the bundle</button>`}</li></ul></section>`;

  const buy = p => `<form class="buy" data-buy="${p.id}"${sellable[p.id].drop ? ' data-dropped' : ''}>
  ${p.kind === 'shirts' ? `<fieldset class="sizes"><legend>Size</legend><div>${sizes.map(s => `<label><input type="radio" name="size" value="${s}"${sellable[p.id].outSizes.includes(s) ? ' disabled' : ''}><span>${s}${sellable[p.id].outSizes.includes(s) ? '<b class="sr">, sold out</b>' : ''}</span></label>`).join('')}</div><p class="note" id="size-note" role="alert" hidden>Pick a size first.</p></fieldset>` : ''}
  <div class="bar">${sellable[p.id].out ? gone() : `${sellable[p.id].drop ? when('soon', 'p', drop.opens ? `Opens in ${clock}` : `${esc(drop.name)} ${todo('add drop date')}`, 'btn gone') + when('over', 'p', 'This drop is over', 'btn gone') : ''}<div class="qty"><button type="button" data-step="-1" aria-label="One less">−</button><input name="qty" type="number" inputmode="numeric" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-step="1" aria-label="One more">+</button></div>
  <button class="btn main">Add to cart</button>`}</div>${sellable[p.id].outSizes?.length && !sellable[p.id].out ? '<p class="big">Crossed out means sold out.</p>' : ''}</form>`;

  const product = p => {
    const shirt = p.kind === 'shirts';
    return `<section class="pdp ${p.theme}"><div class="shot${shirt ? ' tee' : ''}">${shirt
      ? `<div class="views" style="--photo:${p.photo}" tabindex="0" aria-label="Photos of ${esc(p.name)}, scrolls sideways" role="region">${['back', 'front', 'art'].map((v, i) => `<div class="v-${v}">${img(p, v, !i)}</div>`).join('')}</div>
      <div class="thumbs" role="group" aria-label="Choose a photo">${[['back', 'Back'], ['front', 'Front'], ['art', 'The art']].map(([v, n], i) => `<button type="button" class="tab" data-view="${i}" aria-pressed="${!i}">${n}</button>`).join('')}</div>`
      : img(p, '', true)}</div>
  <div class="info"><h1>${esc(p.name)}</h1><p class="big">${esc(p.line)}</p>
  <p class="facts"><span>${shirt ? esc(p.color) : sizeOf(p)}</span><span>${price(p.price)}</span></p>${sellable[p.id].drop ? `<p class="droptag">${esc(drop.name)}. ${dropLine()}</p>${drop.printToOrder ? `<p class="big">${ships()}</p>` : ''}` : ''}${buy(p)}${sellable[p.id].drop ? when('soon', 'div', `<p class="big">Want a warning first?</p>${signup('drop-email')}`, 'signup') : ''}</div></section>
<section class="cream sec"><div class="wrap split">${shirt
      ? `<div><h2>How it fits</h2><table><caption class="sr">Size chart, in inches</caption><thead><tr><th scope="col">Size</th><th scope="col">Chest (in)</th><th scope="col">Length (in)</th></tr></thead><tbody>${sizes.map(s => `<tr><th scope="row">${s}</th><td>${or(sizeChart[s]?.chest, 'add')}</td><td>${or(sizeChart[s]?.length, 'add')}</td></tr>`).join('')}</tbody></table></div>
      <div><h2>What it’s for</h2><ul class="plain"><li>Making pizza</li><li>Eating pizza</li><li>Standing in shade</li></ul><h3>Fabric and care</h3><p>${or(p.fabric, 'add fabric and care')}</p><h3>The print</h3><p>Logo on the front. On the back, ${esc(p.art)}.</p></div>`
      : `<div><h2>What it’s for</h2><ul class="plain">${p.uses.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div>
      <div><h2>What’s in it</h2><h3>Ingredients</h3><p>${or(p.ingredients, 'add ingredients')}</p><h3>Allergens</h3><p>${or(S.allergens, 'add allergen statement')}</p><h3>Size</h3><p>${sizeOf(p)}</p></div>`}</div></section>
${shirt ? '' : `<section class="${p.theme === 'red' ? 'black' : p.theme} sec recipe"><div class="wrap"><h2>${esc(p.recipe.name)}</h2><p class="big">${esc(p.recipe.makes)}</p><div class="split"><div><h3>You need</h3><ul class="plain">${p.recipe.need.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div><div><h3>You do</h3><ol>${p.recipe.steps.map(n => `<li>${esc(n)}</li>`).join('')}</ol></div></div></div></section>`}
<section class="cream sec"><div class="wrap"><h2>Goes well with</h2></div><ul class="grid three">${p.pairs.map(i => card(by[i])).join('')}</ul></section>`;
  };

  const story = top('story', 'Our story: Phoenix to the Pacific', 'It starts at 110°. It ends at the water. There is pizza the whole way.', 'blue') + `
<section class="cream sec"><div class="wrap split"><h2>One road.<br>Nine stops.</h2><p class="big">We come from Phoenix and Southern California. Drive from one to the other and you pass everything on our labels. Look for it in the letters.</p></div></section>
<ol class="drive">${drive.map(i => by[i]).map(p => `<li class="${p.stop.theme || p.theme}"><div class="wrap">
  ${img(p)}
  <div><h2>${esc(p.stop.place)}</h2><p class="big">${esc(p.stop.text)}</p><a class="btn main" href="${url('product-' + p.id)}">${esc(p.short || p.name)}</a></div></div></li>`).join('')}</ol>`;

  const spots = (list, what) => `<ul class="spots">${list.map(m => `<li><h3>${esc(m.region)}</h3><p class="big">${or(m.name, `add ${what} name`)}</p><p>${or(m.where, 'add address')}</p><p>${or(m.when, 'add days and hours')}</p></li>`).join('')}</ul>`;
  const find = top('find', 'Find us: markets and stores', 'We will be the ones in the shade.', 'red') + `
${lineup(LINEUP)}
<section class="cream sec"><div class="wrap split"><div><h2>Markets</h2>${spots(S.markets, 'market')}</div><div><h2>Stores</h2>${spots(S.stores, 'store')}</div></div></section>
<section class="yellow sec"><div class="wrap split"><h2>Nowhere near you?</h2><div><p class="big">The internet has shade.</p><a class="btn main" href="${url('shop')}">Shop online</a></div></div></section>`;

  const faq = [
    ['Do I need a pizza oven?', 'No. A home electric oven works. Turn it all the way up, put a steel or stone inside, and give it 45 minutes.'],
    ['Which flour should I get?', 'Thin and round: Pizza Flour. Tall and chewy: High-Protein Bread. No plan: All-Purpose.'],
    ['When do I add the finishing oil?', 'After the oven. That is the finishing part.'],
    ['Any allergens?', or(S.allergens, 'add allergen statement')],
    ['How do the shirts fit?', `Every shirt page has a size chart. ${todo('add fit notes')}`],
    ...(drop.items.length ? [['What’s a drop?', 'A short window to buy the shirts. It opens. It closes. Flour is always here.'], ...(drop.printToOrder ? [['When does my shirt ship?', `${ships()} We only print what people order.`], ['What if I order flour and a shirt?', 'Two boxes. The flour ships right away. The shirt ships when it’s printed. You pay shipping once.']] : [])] : []),
    ['Where do you ship?', or(S.shipsTo, 'add shipping regions')],
    ['Is the ocean included?', 'No.'],
  ];
  const help = top('help', 'Help: shipping, returns, contact and FAQ', 'Short answers. It’s too hot for long ones.', 'black', `<ul class="jump">${[['shipping', 'Shipping'], ['returns', 'Returns'], ['contact', 'Contact'], ['faq', 'Questions']].map(([i, n]) => `<li><button class="btn main" type="button" data-jump="${i}">${n}</button></li>`).join('')}</ul>`) + `
<section class="cream sec"><div class="wrap split"><div id="shipping" tabindex="-1"><h2>Shipping</h2><p>${or(S.shipping, 'add shipping policy: cost, speed, regions')}</p></div><div id="returns" tabindex="-1"><h2>Returns</h2><p>${or(S.returns, 'add returns policy: time limit, condition, who pays')}</p></div></div></section>
<section class="blue sec" id="contact" tabindex="-1"><div class="wrap split"><h2>Say something.</h2><div><p class="big">Orders, wholesale, dough problems.</p><p class="big">${S.email ? `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>` : todo('add contact email')}</p></div></div></section>
<section class="yellow sec" id="faq" tabindex="-1"><div class="wrap"><h2>Fair questions.</h2><div class="faq">${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>`;

  const lost = top('lost', 'Page not found', 'Nothing out here. Keep the windows up.', 'red') + `<section class="cream sec"><div class="wrap"><a class="btn dark" href="${url('shop')}">Back to the shop</a></div></section>`;

  const order = top('order', 'Your order', '<span data-order role="status">Checking with the bank.</span>', 'blue') + `<section class="cream sec"><div class="wrap split"><h2>Now, preheat.</h2><div><p class="big">Questions about an order? Ask us.</p><a class="btn dark" href="${url('help')}">Help</a></div></div></section>`;
  const canceled = top('canceled', 'Order canceled', 'Nothing was charged. Your cart is where you left it.', 'yellow') + `<section class="cream sec"><div class="wrap"><button class="btn dark" type="button" data-cart>Open the cart</button></div></section>`;

  const P = (title, desc, theme, html) => ({ title, desc, theme, html });
  return {
    home: P('Dry Coast. Preheat to Phoenix.', 'Flour, oils, sauce and salt for pizza at home, from Phoenix and Southern California. Ocean not included.', 'blue', home),
    shop: P('Shop | Dry Coast', 'Flour, oils, sauce, salt and shirts from Dry Coast.', 'yellow', shop),
    story: P('Our story | Dry Coast', 'The drive from Phoenix to the Pacific, one landmark per product.', 'blue', story),
    find: P('Find us | Dry Coast', 'Markets and stores that carry Dry Coast.', 'red', find),
    help: P('Shipping, returns and FAQ | Dry Coast', 'Shipping, returns, contact and short answers from Dry Coast.', 'black', help),
    'order-confirmed': { ...P('Your order | Dry Coast', 'Your Dry Coast order.', 'blue', order), private: true },
    'order-canceled': { ...P('Order canceled | Dry Coast', 'Nothing was charged.', 'yellow', canceled), private: true },
    404: P('Lost | Dry Coast', 'Page not found.', 'red', lost),
    ...Object.fromEntries(all.map(p => ['product-' + p.id, P(`${p.name} | Dry Coast`, `${p.line} ${p.name}${p.kind === 'shirts' ? ' T-shirt' : ''} by Dry Coast.`, p.theme, product(p))])),
  };
}

const nav = [['shop', 'Shop'], ['story', 'Our story'], ['find', 'Find us'], ['help', 'Help']];
export const catalog = {
  drop: drop.items.length ? { opens: drop.opens && Date.parse(drop.opens), closes: drop.closes && Date.parse(drop.closes), ships: drop.printToOrder ? drop.ships || undefined : undefined } : null,
  open: !!(S.shippingRates?.length && S.shipCountries?.length), signup: S.signupUrl,
  items: Object.fromEntries([...all.map(p => [p.id, { name: p.name, price: p.price, shirt: p.kind === 'shirts' || undefined, drop: sellable[p.id].drop || undefined, out: sellable[p.id].out || (sellable[p.id].outSizes?.length ? sellable[p.id].outSizes : undefined), img: p.kind === 'shirts' ? `img/${p.id}-back-480.webp` : `img/${p.id}-880.webp` }]),
    [bundle.id, { name: bundle.name + ' bundle', price: S.bundlePrice, out: sellable[bundle.id].out || undefined, img: 'img/pizza-flour-880.webp' }]]),
};

export const shell = (url, key, page, extra = '') => `<a class="skip" href="#main" data-skip>Skip to content</a>
<header class="${page.theme}"><a class="logo" href="${url('home')}"><img class="lc" src="img/logo-cream-240.webp" width="240" height="135" alt="Dry Coast home"><img class="lb" src="img/logo-black-240.webp" width="240" height="135" alt="Dry Coast home"></a>
<nav aria-label="Main" id="nav">${nav.map(([k, n]) => `<a href="${url(k)}"${k === key ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
<button class="hbtn menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<button class="hbtn" type="button" data-cart aria-haspopup="dialog">Cart <span class="count" data-n>0</span></button></header>
<main id="main" tabindex="-1">${page.html}</main>
<footer class="blue"><div class="wrap"><p class="sr">Ocean not included.</p><div class="sea">${lemon('sun')}${word('ocean')}<p class="big" aria-hidden="true">Not included.</p></div>
<div class="foot"><nav aria-label="Footer">${nav.map(([k, n]) => `<a href="${url(k)}">${n}</a>`).join('')}</nav><p>Phoenix to the Pacific.<br>${todo('add social links')}</p><button class="btn main" type="button" data-motion aria-pressed="false">Stop the motion</button></div></div></footer>
<dialog id="cart" aria-labelledby="cart-h"><div class="cart-in"><div class="cart-top"><h2 id="cart-h">Cart</h2><button class="hbtn" type="button" data-close>Close</button></div>
<ul class="lines" data-lines></ul><div class="empty" data-empty><p class="big">Empty. Like the desert.</p><a class="btn dark" href="${url('shop')}" data-close>Shop</a></div>
<div class="cart-end" data-end><p class="split-note" data-split hidden>Two boxes. Shirts ship when they’re printed. Everything else ships right away. You pay shipping once.</p><p class="total"><span>Subtotal</span><span data-total></span></p><button class="btn dark" type="button" data-checkout>Check out</button><p class="note" role="status" data-checkout-note hidden></p></div></div></dialog>
<p class="sr" role="status" data-live></p>${extra}
<script type="application/json" id="catalog">${JSON.stringify(catalog).replace(/</g, '\\u003c')}</script>`;
