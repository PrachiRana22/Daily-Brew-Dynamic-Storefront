# Project context for AI coding tools

Take-home assignment (Part A only) for a made-up D2C coffee brand, **Daily Brew**:
a product page template plus a scheduled offer banner. Static site, **no build step, no framework**.

## Structure
- `index.html`: one template. Contains structure only, no product copy.
- `app.js`: loads JSON, renders the page, handles banner / cart / tabs.
- `styles.css`: mobile-first (375 px first), then `min-width` breakpoints at 680 / 768 / 960 px.
- `data/products.json`: list of products (drives the tabs and `?product=`).
- `data/<product>.json`: everything shown for one product.
- `data/site.json`: section headings, footer, empty-cart and checkout text.
- `config/offers.json`: banner text, code, discount %, `startDate`, `endDate`, `active`.
- `assets/images/`: WebP images, each under about 100 KB.
- `tests/qa.mjs`: browser checks (`npm test`). `RELEASE_PLAN.md`: how to ship this safely.
- `docs/screenshots/`: README images, named `<part>-<nn>-<device>-<what>.png` (e.g. `a-07-mobile-375-hero.png`).

## How to run
```
python3 -m http.server 8000     # or: npm start
```
Open http://localhost:8000. Opening `index.html` as a `file://` URL does not work (fetch is blocked).

## Conventions
- Plain ES2017 JavaScript in one IIFE, no runtime dependencies, no bundler. (`package.json` has dev-only test packages.)
- **Never hard-code product or marketing copy in `index.html` or `app.js`.** It belongs in `data/*.json` or `data/site.json`.
- Build DOM with `textContent` / `createElement`. If a string must go into `innerHTML`, wrap it in `escapeHtml()`.
- Colours, spacing and fonts come from the CSS variables at the top of `styles.css`.
- Touch targets must be at least 44 px tall on phones.
- Dates in `offers.json` carry an explicit offset (`+05:30`).
- Facts (caffeine, storage, shipping) must match the sample knowledge-base entries in the assignment brief (kb-001, kb-004, kb-005).

## What not to do
- Do not add React, Tailwind, a bundler or any runtime dependency.
- Do not put API keys in the repo (this part needs none).
- Do not add health claims ("good for digestion", "easy on the stomach", "x% less acidic"). Medical questions go to a doctor.
- Do not trust a layout change or a generated image until it has been looked at on a 375 px and a 1440 px screenshot.
  Generated product photos have shown other brand names before.

