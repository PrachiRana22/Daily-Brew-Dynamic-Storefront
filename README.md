# Daily Brew — Dynamic Coffee E-commerce Storefront

> A responsive, data-driven coffee storefront built using HTML5, CSS3, JavaScript and JSON. This project demonstrates dynamic product rendering, shopping cart functionality, promotional offers and automated browser testing.

**Project Type:** Frontend Development | E-commerce Demo

**Status:** Portfolio Project — Part A

**Note:** Daily Brew is a fictional coffee brand created for a development assignment. This is a frontend demonstration, not a production e-commerce platform.


## Live Demo :- https://prachirana22.github.io/Daily-Brew-Dynamic-Storefront/

## Project Demo Video :- https://drive.google.com/drive/folders/17GZlvmw9jfp-wfYxFZ5wcodDPX2PQETh?usp=sharing

## GitHub Repository :- https://github.com/PrachiRana22/Daily-Brew-Dynamic-Storefront

"Daily Brew" is a made-up coffee brand used for a Tech Intern take-home assignment. This repo is **Part A only**
(product page template + scheduled offer banner). Part B lives in its own repository.

Also in this repo: [`CLAUDE.md`](CLAUDE.md) (context I gave the AI tool), [`AI_NOTES.md`](AI_NOTES.md),
[`ai-logs/`](ai-logs/), [`RELEASE_PLAN.md`](RELEASE_PLAN.md) (safe release, bonus), screenshots in [`docs/screenshots/`](docs/screenshots/).

---

## Run it in under 5 minutes

# Windows
python -m http.server 8000

# Alternative: npm
npm start


Things to try:

| URL | What you see |
|-----|--------------|
| `/` | Classic Cold Brew, banner "Flat 15% off with code BREW15" |
| `/?product=hazelnut` | The same template rendered from a second JSON file |
| `/?product=unknown` | Falls back to the default product |
| `/?offerDate=2026-11-30T10:00:00%2B05:30` | Banner **hidden** (before the start date) |
| `/?offerDate=2027-02-01T00:00:00%2B05:30` | Banner **hidden** (after the end date) |

`?offerDate=` only pretends the current time is different, so the banner can be tested without editing files or waiting.

## How it is built

Plain HTML, CSS and JavaScript. `index.html` has structure only; the product content comes from JSON.

```
├── index.html            one template
├── app.js                loads JSON, renders, banner / cart / tabs
├── styles.css            mobile-first (375 px first)
├── config/offers.json    banner text, code, %, startDate, endDate, active
├── data/products.json    list of products (builds the tabs and ?product=)
├── data/<product>.json   all content for one product
├── data/site.json        section headings, footer, cart and checkout text
├── assets/images/        4 WebP images, about 240 KB in total
└── tests/qa.mjs          52 automated browser checks (npm test)
```

**Add a new product:** copy a product JSON, edit it, add one line to `data/products.json`. No code change.
An automated check covers this (a third catalog line gives a third tab).

**Offer banner** (`config/offers.json`): shown only if `active` is `true` and *now* is between `startDate` and `endDate`.
Dates carry a `+05:30` offset. The dates are re-checked every 30 seconds, so a page that stays open hides the banner
(and stops counting the cart discount) by itself when the end time passes. If the file is missing, broken or the dates
are invalid, the banner stays hidden and the product page still works. The banner's code also drives the cart discount demo (15% off).

## What I tested

Headless Chrome driven by `puppeteer`. Run it yourself: `npm install && npm test` (about 40 seconds; the
live-expiry check waits for the 30-second timer).

| Check | Result |
|-------|--------|
| No sideways scroll at 375, 390, 768, 1024 and 1440 px, for both products | Pass |
| No JavaScript errors on load (Google Fonts are blocked in my sandbox, fallback fonts are set) | Pass |
| Links and buttons at least 44 px tall on a phone (touch emulation) | Pass (the banner's Copy button is 32 px tall with a larger touch area) |
| Banner: inside the window, at the exact start and end second, one second before start, before start, after end | Pass |
| Banner hidden with `active: false`, a 404, broken JSON and invalid dates, and the product page still renders | Pass |
| Banner hides itself while the page is open when the end time passes, and an applied code stops counting | Pass |
| Cart: 2 × ₹540 + ₹580 = ₹1,660; `BREW15` gives ₹1,411; a wrong code removes the discount; Escape closes the cart | Pass |
| Unknown `?product=`, slug, upper-case id; clicking tabs quickly shows the last one clicked | Pass |
| Broken product file shows an error with a Try again button | Pass |
| A new catalog line adds a tab with no code change | Pass |

**Not tested:** a physical phone, Safari or Firefox, screen readers beyond basic ARIA roles.

## Screenshots

Phone (375 px wide):

| Offer banner showing | Banner hidden after its end date (`?offerDate=`) | Classic 6-pack photo |
|---|---|---|
| ![Phone, banner showing](docs/screenshots/a-07-mobile-375-hero.png) | ![Phone, banner hidden](docs/screenshots/a-08-mobile-375-banner-hidden-after-end-date.png) | ![Phone, 6-pack photo](docs/screenshots/a-10-mobile-375-classic-6-pack-photo.png) |

_The phone shots were taken in a headless browser that could not download the web fonts, so headings use the fallback serif.
On a real device they use Fraunces and Plus Jakarta Sans, as in the desktop shots._

Desktop:

![Hero, Classic Cold Brew](docs/screenshots/a-01-desktop-hero-classic.png)
![Benefits](docs/screenshots/a-02-desktop-benefits.png)
![Ingredients and how to serve](docs/screenshots/a-03-desktop-ingredients-and-how-to-serve.png)
![Reviews](docs/screenshots/a-04-desktop-reviews.png)
![FAQ and footer](docs/screenshots/a-05-desktop-faq-and-footer.png)

Same template, second product (from `data/hazelnut-cold-brew.json`), and the cart with `BREW15` applied (₹540 → ₹459):

![Second product, Hazelnut](docs/screenshots/a-09-desktop-second-product-hazelnut.png)
![Cart with promo applied](docs/screenshots/a-06-cart-with-promo-applied.png)

## Facts used on the page

Caffeine (about 150 mg per 200 ml bottle), storage (2–6 °C, finish within 7 days of opening) and shipping (ships in 1–2
business days, delivery in 3–7 business days) match the sample knowledge-base entries in the assignment brief. The
60-day unopened shelf life and every price, review and rating are made up for this exercise. Medical questions (pregnancy,
heart conditions, medication) point to a doctor, and the page makes no health claims.

## Known limitations

- **Product photos are AI-generated placeholders.** The generated bottles first carried other brand names; I replaced the
  label text on the two 6-pack photos with "Daily Brew" by editing the images (inpainting plus new text), so look closely and
  the label edges are not perfect. Real photography would replace them.
- Cart and checkout are a demo: stored in `localStorage`, no payment, no server. The discount check lives in the browser;
  a real store must check the coupon and price on the server.
- The banner appears after its JSON loads, so an active banner can nudge the page down by about 44 px. Rendering it on
  the server or reserving its space would remove that.
- Prices, reviews and ratings are made up.

## Safe release (bonus)

See [`RELEASE_PLAN.md`](RELEASE_PLAN.md): preview, test matrix, small rollout, how to undo.

## What I would do next with another week

1. Real product photography and a short product video.
2. Move the discount check to a server and make the banner read from the store's real promotion.
3. Run `npm test` on every push (GitHub Actions) and add a Lighthouse budget.
4. Server-rendered HTML for the first paint (faster, and good for search engines).
5. Real-device testing on a few low-end Android phones, plus Safari and Firefox.
