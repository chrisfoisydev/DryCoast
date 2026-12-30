# Dry Coast store

Static, mobile-first store. No framework, no dependencies. One server function handles checkout.

```bash
node build.mjs
```

Builds one HTML file per page into `dist/`. Checkout also needs the server function, so deploy the repository (below), not just the folder.
`node build.mjs --preview` builds the whole site as one hash-routed HTML file in `preview/`.

## Fill in the blanks

Everything missing is `null` in `src/data.mjs` and shows on the site as a dashed `[placeholder]`: prices, ingredients, allergens, salt net weight, size chart, fabric, policies, contact, markets and stores. Replace the `null`, rebuild. Two exceptions, `[add social links]` and `[add fit notes]`, are in `src/pages.mjs`.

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

A drop is a time window, not a count. Either print to order after it closes, or keep a close eye on Stripe and use the sold-out list below. Someone already on the payment page when it closes has up to 31 minutes to finish.

## Mark something sold out

Edit `soldOut` at the top of `src/data.mjs`, then push. Netlify redeploys the site and the checkout together.

```js
export const soldOut = ['salt', 'dry-heat:XS'];
```

The item stays visible but can't be added or bought, even from a cart filled earlier. The bundle stops when any of its four items is out. A misspelled entry stops the build. This is a manual switch, not a count.

## Email signup

Set `signupUrl` in `src/data.mjs` to a form endpoint that accepts a POST with `email`. Until then the form says plainly that nothing was sent.

## Layout

- `brand/` supplied artwork, untouched
- `src/` data, page templates, CSS, cart script, web images, fonts (Barlow, OFL)
- `netlify/` the checkout function
- `tools/images.py` crops `brand/` into `src/img/`
- `tools/words.py` builds the rippled words from Barlow outlines
