# Dry Coast store

Static, mobile-first store. No framework, no dependencies. One server function handles checkout.

```bash
node build.mjs
```

Builds one HTML file per page into `dist/`. Checkout also needs the server function, so deploy the repository (below), not just the folder.
`node build.mjs --preview` builds the whole site as one hash-routed HTML file in `preview/`.

## Fill in the blanks

Everything missing is `null` in `src/data.mjs` and shows on the site as a dashed `[placeholder]`: prices, ingredients, allergens, size chart, fabric, policies, contact, markets and stores. Replace the `null`, rebuild. Two exceptions, `[add social links]` and `[add fit notes]`, are in `src/pages.mjs`.

## Turn on checkout (Stripe, on Netlify)

1. In `src/data.mjs`, set the prices, `shippingRates` and `shipCountries`. Checkout stays closed until these are in.
2. Import this repository in Netlify. `netlify.toml` already has the build settings.
3. In Netlify, add an environment variable named `STRIPE_SECRET_KEY` with your Stripe **test** key (`sk_test_…`). Mark it secret. Never put it in this repository.
4. Deploy. Buy something with Stripe's test card: 4242 4242 4242 4242, any future date, any CVC.
5. Check the order in Stripe's test dashboard: items, sizes, shipping, address.
6. To go live, swap the variable for your live key and deploy again.

Orders, addresses and refunds live in the Stripe dashboard. Turn on customer receipt emails there. Set `salesTax: true` only after setting up Stripe Tax.

The server prices every cart from `src/data.mjs`; the browser only sends item, size and quantity. The logic is in `netlify/checkout.mjs` and uses standard web requests, so it can move to another host. Stock is not counted; see the sold-out switch below.

```bash
node --test test/*.test.mjs
```

## Run a drop

Edit `drop` near the top of `src/data.mjs`: name, which shirts, when it opens and closes. Push before it opens; the pages flip by themselves on time, and the server refuses early and late orders. Everything not listed sells all the time.

Print to order (`printToOrder: true`) also needs `closes` and `ships`; the build stops without them. The ship date shows on the shirt, in the cart, on Stripe's payment page and in the FAQ.

Orders that mix shirts with anything else go out in two boxes: everything else right away, shirts once printed. The buyer pays shipping once, so price shipping with that in mind. In Stripe, those payments list both kinds of item; do not mark them done after the first box.

When the drop closes:

1. Wait 31 minutes, so anyone already paying can finish.
2. In Stripe, export the payments from the drop dates, with metadata columns included. Each item has its own column, like `dry-heat XS`.
3. Keep succeeded payments, take out refunded ones, and add up each column. That is your print order.

For a fixed run instead, set `printToOrder: false` and use the sold-out list below. Stock is not counted.

## Mark something sold out

Edit `soldOut` at the top of `src/data.mjs`, then push. Netlify redeploys the site and the checkout together.

```js
export const soldOut = ['salt', 'dry-heat:XS'];
```

The item stays visible but can't be added or bought, even from a cart filled earlier. The bundle stops when any of its five items is out. A misspelled entry stops the build. This is a manual switch, not a count.

## Email signup

Set `signupUrl` in `src/data.mjs` to a form endpoint that accepts a POST with `email`. Until then the form says plainly that nothing was sent.

## Layout

- `brand/` supplied artwork, untouched, plus `label updates/`
- `src/` data, page templates, CSS, cart script, web images, fonts (Barlow, OFL)
- `netlify/` the checkout function
- `tools/images.py` crops `brand/` into `src/img/`
- `tools/cutouts.py` cuts PIZZA, OIL, ZEST, HOT, HERB and SAUCE out of `brand/11 Product lineup.webp`, SALT out of `brand/12 Product lineup with salt.webp`, BREAD and ALL out of `brand/13 Bread and all-purpose flour.webp`
- `tools/relabel.py` draws the vector ALL label art: `brand/label updates/All-purpose - ALL.svg`
- `tools/hero.py` draws the home page hero, wide and tall. Landmarks are traced from the supplied poster (`tools/landmarks.json`)
- `tools/tops.py` draws the picture at the top of Shop, Our story, Find us, Help and the order, canceled and lost pages
- `tools/words.py` builds the rippled words from Barlow outlines

## Landing videos
The landing page has eight video slots, listed in `films` and `heroFilms` in `src/data.mjs`. An empty slot shows a marked placeholder. The two hero clips fill the sky behind the headline once both exist; until then the illustrated hero shows.

```bash
python3 tools/film.py phx-dough ~/Downloads/IMG_1234.mov 2 6
```

That takes six seconds starting at second 2, removes the sound and location data, shrinks it, and saves the clip and a still to `src/film/`. Then run the build.

Filming: phones are fine. Hold each shot 8 to 10 seconds, one action per shot, daylight. Keep the action in the upper middle, because a landmark stands at the bottom of each tile. Shoot tiles upright and the two hero clips sideways. Electric ovens only, no flames, no seagulls. Get a yes from anyone whose face shows.

- `tools/stickers.py` draws the landmarks on the video tiles
