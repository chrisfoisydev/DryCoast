# Dry Coast store

Static, mobile-first store. No framework, no dependencies.

```bash
node build.mjs
```

Builds one HTML file per page into `dist/`. Upload that folder to any static host.
`node build.mjs --preview` builds the whole site as one hash-routed HTML file in `preview/`.

## Fill in the blanks

Everything missing is `null` in `src/data.mjs` and shows on the site as a dashed `[placeholder]`: prices, ingredients, allergens, salt net weight, size chart, fabric, policies, contact, markets and stores. Replace the `null`, rebuild. Two exceptions, `[add social links]` and `[add fit notes]`, are in `src/pages.mjs`.

## Connect before launch

- `signupUrl`: form endpoint that accepts a POST with `email`.
- `checkoutUrl`: receives `?items=id:size:qty,id:size:qty`. The page is static, so your checkout must look up prices itself. Never trust prices from the browser.

Until these are set, both buttons say plainly that nothing was sent or charged.

## Layout

- `brand/` supplied artwork, untouched
- `src/` data, page templates, CSS, cart script, web images, fonts (Barlow, OFL)
- `tools/images.py` crops `brand/` into `src/img/`
- `tools/words.py` builds the rippled words from Barlow outlines
