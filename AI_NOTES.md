# AI notes

## 3 places where the AI got something wrong or sub-optimal

### 1. Product photos showed other brands
- **What went wrong:** the generated product photos showed "Arctic Bean Cold Brew" on every bottle of the Classic 6-pack, a "Columbia 12 oz" bottle next to the glass in the pour photo, and "Arched" on the Hazelnut labels. None of it said Daily Brew.
- **How I caught it:** I opened the page at 375 px and actually looked at the screenshots instead of only checking that images loaded.
- **Fix:** cropped the off-brand bottle out of the pour photo, and on both 6-pack photos removed the old label text (OpenCV inpainting) and drew "Daily Brew" on the labels. The edges are not perfect up close, so the README lists real photography as the proper fix.

### 2. Page facts contradicted the assignment's knowledge base (and made unsupported claims)
- **What went wrong:** the product JSON said 165 mg caffeine, "finish within 24 hours once opened", "2–8 °C", "dispatched within 24 hrs" and one review said "delivered within a day". The brief's sample knowledge base says about 150 mg, 7 days once opened, 2–6 °C, ships in 1–2 business days, delivery in 3–7 business days. It also claimed "up to 65% less acidic" with no source.
- **How I caught it:** I compared the JSON line by line with kb-001, kb-004 and kb-005 from the assignment brief.
- **Fix:** the JSON now matches the brief. The acidity number is removed, and the caffeine FAQ points pregnant customers and people with heart conditions or on medication to their doctor, as kb-003 requires. A later pass also reworded a benefit title ("Low-Acid") and two reviews that read like health claims ("easy on the stomach", "without jitters").

### 3. "Content comes from JSON" was only partly true, and there was dead boilerplate
- **What went wrong:** the delivery note, section headings, footer text and cart messages were typed into `index.html` / `app.js`. The product list was a hard-coded map in `app.js` and the tabs were hard-coded in the HTML, so a third product needed code changes. The page's `<meta description>` still described one specific product. The project also carried unused React, Tailwind, Express and Gemini scaffolding.
- **How I caught it:** by searching the HTML for copy, and by trying to add a third product using JSON only.
- **Fix:** tabs now come from `data/products.json`, shared copy from `data/site.json`, price and nutrition notes from each product file, and the meta description from the product JSON. An automated check adds a third catalog line and expects a third tab. Unused scaffolding is deleted.

### Also found and fixed
- The banner only checked the dates once, on page load. A page left open past the end time kept showing the banner and still accepted the code. It now re-checks every 30 seconds; a test with an offer that ends 4 seconds after load proves it.
- Clicking tabs quickly could show the product from the slower, earlier click. A request counter now makes the last click win (tested with a deliberately slow response).
- Navigation links were only 22 px tall on phones (now 44 px), images totalled 2.7 MB (now about 240 KB as WebP), and an offer that expired on 31 Dec 2026 would have looked "broken" to a reviewer in January (end date extended, plus the `?offerDate=` test parameter).


## 4. Mobile usability improvements

- **What went wrong:** The section navigation (Benefits, Ingredients, How to Serve, Reviews) was not visible at phone width, and the product description was too long for a small screen.
- **How I caught it:** I tested the page at a 375 px mobile viewport instead of relying only on the laptop layout.
- **Fix:** I made the navigation visible on mobile devices and added a "Read More / Show Less" button that shortens the description on small screens only.
- **Result:** The mobile product page became easier to navigate and the product description more manageable on smaller screens.
