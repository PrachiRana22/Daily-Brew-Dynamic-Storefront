# Releasing this page safely on a live store

Goal: a broken page or a wrong offer must never reach many customers, and we must be able to undo it in minutes.

## 1. Preview first
- Deploy the branch to a preview URL (Vercel, Netlify or Cloudflare Pages give one per branch). Do not touch production yet.
- Check on a real phone and in DevTools at 375 and 390 px, plus a laptop. No sideways scroll, every button easy to tap, images load, no console errors.
- Offer banner matrix (use `?offerDate=` to travel in time):

| Case | How to test | Expected |
|------|-------------|----------|
| Inside the window | no parameter, or a date between start and end | banner visible, code copies, cart accepts the code |
| Before start | `?offerDate=` earlier than `startDate` | banner hidden |
| After end | `?offerDate=` later than `endDate` | banner hidden, code rejected in cart |
| Kill switch | `"active": false` | banner hidden |
| Config missing or broken | block `config/offers.json` or break the JSON | banner hidden, product page still works |
| Product data broken | block one `data/<product>.json` | clear error message with a Try again button |

## 2. Release in small steps
- Keep the old product page live and send a small share of visitors (about 10%) to the new template, using the store's A/B or traffic-split feature or a CDN rule.
- Watch for 30 to 60 minutes: JavaScript errors, 4xx/5xx on `/data/*.json` and `/config/offers.json`, add-to-cart rate and checkout starts on mobile compared with the old page.
- If all is normal, go to 50% and then 100%.

## 3. Undo
- **Only the offer is wrong:** set `"active": false` in `config/offers.json` and deploy (or purge that one file from the CDN). The banner disappears, the page keeps selling. Give `offers.json` a short cache time (about 60 s) so this takes effect quickly.
- **The template is wrong:** point the host back to the previous deployment (one click on most hosts) or `git revert` the release commit. Then purge the CDN cache and check on a phone.

## 4. Rules that keep it safe
- The banner only controls what is *shown*. The real discount and the coupon's validity must be checked on the server at checkout, so a stale page or the `?offerDate=` test parameter can never give a customer a price they should not get.
- Changing prices, offers or copy means editing JSON, not code, so most changes need no risky deploy.
