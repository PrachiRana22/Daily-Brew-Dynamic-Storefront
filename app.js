/**
 * Daily Brew — Product Page Template & Scheduled Offer Banner
 * Plain Vanilla JavaScript (zero frameworks, zero external dependencies)
 */
(function () {
  "use strict";

  // Everything the page shows is fetched from these files. To add a product,
  // drop a new JSON file in /data and add one line to data/products.json.
  const DATA_DIR = "./data/";
  const CATALOG_URL = DATA_DIR + "products.json";
  const SITE_COPY_URL = DATA_DIR + "site.json";
  const OFFER_CONFIG_URL = "./config/offers.json";
  const CART_STORAGE_KEY = "daily_brew_cart_v2";

  const state = {
    catalog: { default: "", products: [] },
    site: {},
    activeKey: "",
    currentProduct: null,
    activeImageIndex: 0,
    quantity: 1,
    mobileDetailsExpanded: false,
    activeOffer: null,
    offerConfig: null,
    offerTimer: null,
    loadToken: 0,
    appliedPromo: null,
    cart: loadCartFromStorage(),
    toastTimer: null,
    copyTimer: null,
  };

  // DOM References
  const els = {
    offerBanner: document.getElementById("offer-banner"),
    offerText: document.getElementById("offer-text"),
    copyCodeBtn: document.getElementById("copy-code-btn"),
    copyCodeLabel: document.getElementById("copy-code-label"),

    switcher: document.getElementById("product-switcher"),
    tabs: [],
    productStage: document.getElementById("product-stage"),
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    retryLoadBtn: document.getElementById("retry-load-btn"),

    galleryMainFrame: document.getElementById("gallery-main-frame"),
    galleryThumbs: document.getElementById("gallery-thumbs"),
    productCategory: document.getElementById("product-category"),
    productRatingAnchor: document.getElementById("product-rating-anchor"),
    productName: document.getElementById("product-name"),
    productSubtitle: document.getElementById("product-subtitle"),
    productPrice: document.getElementById("product-price"),
    productMrp: document.getElementById("product-mrp"),
    productDiscount: document.getElementById("product-discount"),
    pdpDetails: document.getElementById("pdp-details"),
    mobileDetailsToggle: document.getElementById("mobile-details-toggle"),
    productDescription: document.getElementById("product-description"),
    productTastingNotes: document.getElementById("product-tasting-notes"),
    productPackDetails: document.getElementById("product-pack-details"),
    productCaffeine: document.getElementById("product-caffeine"),
    productShelfLife: document.getElementById("product-shelf-life"),
    productAvailability: document.getElementById("product-availability"),
    productPriceNote: document.getElementById("product-price-note"),
    nutritionTitle: document.getElementById("nutrition-title"),

    qtyDecrease: document.getElementById("qty-decrease"),
    qtyIncrease: document.getElementById("qty-increase"),
    qtyValue: document.getElementById("qty-value"),
    addToCartBtn: document.getElementById("add-to-cart-btn"),
    addToCartTotal: document.getElementById("add-to-cart-total"),

    benefitsGrid: document.getElementById("benefits-grid"),
    ingredientsList: document.getElementById("ingredients-list"),
    ingredientsOrigin: document.getElementById("ingredients-origin"),
    ingredientsDietary: document.getElementById("ingredients-dietary"),
    nutritionGrid: document.getElementById("nutrition-grid"),
    serveSteps: document.getElementById("serve-steps"),
    reviewsSummary: document.getElementById("reviews-summary"),
    reviewsList: document.getElementById("reviews-list"),
    reviewsPrevBtn: document.getElementById("reviews-prev-btn"),
    reviewsNextBtn: document.getElementById("reviews-next-btn"),
    faqList: document.getElementById("faq-list"),

    cartTrigger: document.getElementById("cart-trigger"),
    cartCount: document.getElementById("cart-count"),
    cartBackdrop: document.getElementById("cart-backdrop"),
    cartDrawer: document.getElementById("cart-drawer"),
    cartCloseBtn: document.getElementById("cart-close-btn"),
    cartItems: document.getElementById("cart-items"),
    cartFooter: document.getElementById("cart-footer"),
    promoForm: document.getElementById("promo-form"),
    promoInput: document.getElementById("promo-input"),
    promoFeedback: document.getElementById("promo-feedback"),
    cartSubtotal: document.getElementById("cart-subtotal"),
    cartDiscountRow: document.getElementById("cart-discount-row"),
    cartDiscountLabel: document.getElementById("cart-discount-label"),
    cartDiscountAmount: document.getElementById("cart-discount-amount"),
    cartTotal: document.getElementById("cart-total"),
    checkoutBtn: document.getElementById("checkout-btn"),
    checkoutConfirmation: document.getElementById("checkout-confirmation"),

    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toast-message"),
    toastAction: document.getElementById("toast-action"),
  };

  /* ========================================================================
     1. Offer Banner (config/offers.json + System Date Range Validation)
     ======================================================================== */
  async function initOfferBanner() {
    try {
      const response = await fetch(OFFER_CONFIG_URL, { cache: "no-store" });
      if (!response.ok) {
        hideOfferBanner();
        return;
      }

      state.offerConfig = await response.json();
      refreshOfferBanner();

      // The page can stay open for hours: re-check the dates every 30 seconds so the
      // banner (and the cart discount) switch off or on at the exact start / end time.
      window.clearInterval(state.offerTimer);
      state.offerTimer = window.setInterval(refreshOfferBanner, 30000);
    } catch (_error) {
      hideOfferBanner();
    }
  }

  function refreshOfferBanner() {
    const offer = state.offerConfig;
    if (!isOfferCurrentlyActive(offer)) {
      hideOfferBanner();
      return;
    }
    if (state.activeOffer === offer) return; // already showing

    state.activeOffer = offer;
    els.offerText.textContent = offer.text;
    els.copyCodeLabel.textContent = "Copy " + offer.code;
    els.copyCodeBtn.setAttribute("aria-label", "Copy promo code " + offer.code);
    els.offerBanner.style.display = "block";
    updateCartTotals();
  }

  function isOfferCurrentlyActive(offer) {
    if (!offer || offer.active !== true || !offer.startDate || !offer.endDate) {
      return false;
    }

    const now = getNow();
    const start = new Date(offer.startDate);
    const end = new Date(offer.endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return false;
    }

    return now >= start && now <= end;
  }

  // QA helper: open the page with ?offerDate=2027-02-05T10:00:00+05:30 to see how the
  // banner behaves at another moment (before start, after end). Real prices and coupon
  // validity must always be enforced on the server at checkout, never in this page.
  function getNow() {
    const raw = new URLSearchParams(window.location.search).get("offerDate");
    if (raw) {
      const forced = new Date(raw);
      if (!Number.isNaN(forced.getTime())) {
        console.info("[QA] Offer banner evaluated at", forced.toString());
        return forced;
      }
    }
    return new Date();
  }

  function hideOfferBanner() {
    const wasShowing = state.activeOffer !== null;
    state.activeOffer = null;
    els.offerBanner.style.display = "none";
    if (wasShowing) {
      // An applied code stops counting as soon as the offer is over.
      state.appliedPromo = null;
      els.promoFeedback.textContent = "";
      els.promoFeedback.className = "promo-feedback";
      updateCartTotals();
    }
  }

  async function handleCopyOfferCode() {
    if (!state.activeOffer || !state.activeOffer.code) return;
    const code = state.activeOffer.code;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        fallbackCopyText(code);
      }
    } catch (_err) {
      fallbackCopyText(code);
    }

    els.copyCodeBtn.classList.add("is-copied");
    els.copyCodeLabel.textContent = "Copied";
    showToast("Code " + code + " copied — apply it in your cart.", false);

    window.clearTimeout(state.copyTimer);
    state.copyTimer = window.setTimeout(function () {
      els.copyCodeBtn.classList.remove("is-copied");
      els.copyCodeLabel.textContent = "Copy " + code;
    }, 2200);
  }

  function fallbackCopyText(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
    } catch (_err) {
      // Ignore if clipboard access is blocked
    }
    document.body.removeChild(textarea);
  }

  /* ========================================================================
     2. URL Query Parameter Resolution & Dynamic Product Loading
     ======================================================================== */
  function findProduct(key) {
    const k = String(key || "").trim().toLowerCase();
    return state.catalog.products.find(function (p) {
      return p.id === k || p.slug === k;
    });
  }

  function resolveProductKeyFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const match = findProduct(params.get("product"));
    return match ? match.id : state.catalog.default;
  }

  function buildSwitcherTabs() {
    els.switcher.innerHTML = "";
    state.catalog.products.forEach(function (p) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.id = "tab-" + p.id;
      tab.className = "product-switcher__tab";
      tab.dataset.product = p.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "product-stage");
      tab.setAttribute("aria-selected", "false");
      tab.textContent = p.label;
      tab.addEventListener("click", function () {
        if (p.id !== state.activeKey) {
          loadProduct(p.id, { pushHistory: true });
        }
      });
      tab.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const i = els.tabs.indexOf(tab);
        const next = els.tabs[(i + (event.key === "ArrowRight" ? 1 : els.tabs.length - 1)) % els.tabs.length];
        next.focus();
        next.click();
      });
      els.switcher.appendChild(tab);
    });
    els.tabs = Array.from(els.switcher.querySelectorAll(".product-switcher__tab"));
  }

  async function loadJson(url, cacheMode) {
    const response = await fetch(url, { cache: cacheMode || "no-cache" });
    if (!response.ok) {
      throw new Error("HTTP " + response.status + " while loading " + url);
    }
    return response.json();
  }

  function applySiteCopy() {
    document.querySelectorAll("[data-site]").forEach(function (node) {
      const value = node.dataset.site.split(".").reduce(function (acc, part) {
        return acc && acc[part] !== undefined ? acc[part] : undefined;
      }, state.site);
      node.textContent = typeof value === "string" ? value : "";
    });
  }

  function syncUrlParam(productKey) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("product", productKey);
      window.history.pushState({ product: productKey }, "", url.toString());
    } catch (_err) {
      // Ignore history mutation errors on opaque origins
    }
  }

  function updateSwitcherTabs(activeKey) {
    els.tabs.forEach(function (tab) {
      const isSelected = tab.dataset.product === activeKey;
      tab.setAttribute("aria-selected", String(isSelected));
    });
  }

  function setMobileDetailsExpanded(expanded) {
    state.mobileDetailsExpanded = Boolean(expanded);
    if (els.pdpDetails) {
      els.pdpDetails.classList.toggle("is-expanded", state.mobileDetailsExpanded);
    }
    if (els.mobileDetailsToggle) {
      els.mobileDetailsToggle.setAttribute("aria-expanded", String(state.mobileDetailsExpanded));
      els.mobileDetailsToggle.textContent = state.mobileDetailsExpanded
        ? "Show Less ↑"
        : "Read More ↓";
    }
  }

  async function loadProduct(productKey, options) {
    const opts = options || { pushHistory: false };
    const entry = findProduct(productKey) || findProduct(state.catalog.default);
    const safeKey = entry.id;

    const token = (state.loadToken += 1);
    state.activeKey = safeKey;
    state.activeImageIndex = 0;
    state.quantity = 1;
    setMobileDetailsExpanded(false);
    updateSwitcherTabs(safeKey);

    if (opts.pushHistory) {
      syncUrlParam(safeKey);
    }

    els.errorState.hidden = true;
    els.productStage.hidden = false;
    els.productStage.classList.add("is-loading");

    try {
      const product = await loadJson(DATA_DIR + entry.file);
      if (token !== state.loadToken) return; // a newer tab click already took over
      state.currentProduct = product;
      renderProduct(product);
      document.title = product.name + " | Daily Brew";
      setMetaDescription(product);
    } catch (error) {
      if (token !== state.loadToken) return;
      els.productStage.hidden = true;
      els.errorState.hidden = false;
      console.error(error);
      els.errorMessage.textContent =
        "We could not load " + entry.label + ". Check your connection and try again.";
    } finally {
      if (token === state.loadToken) {
        els.productStage.classList.remove("is-loading");
      }
    }
  }

  // Search / share previews should describe the product on screen, so they come from the JSON too.
  function setMetaDescription(product) {
    const text = product.description || "";
    [
      'meta[name="description"]',
      'meta[property="og:description"]',
    ].forEach(function (selector) {
      const tag = document.querySelector(selector);
      if (tag) tag.setAttribute("content", text);
    });
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", product.name + " | Daily Brew");
  }

  /* ========================================================================
     3. Dynamic Product Rendering (Zero Hardcoded Product Markup)
     ======================================================================== */
  function renderProduct(product) {
    const currency = product.currency || "₹";
    const discountPercent =
      product.mrp > product.price
        ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
        : 0;

    // Gallery
    renderGallery(product);

    // Purchase Summary
    els.productCategory.textContent = product.category;
    els.productRatingAnchor.innerHTML =
      '<span class="star-glyph" aria-hidden="true">★</span>' +
      escapeHtml(product.reviews.average.toFixed(1)) +
      " (" +
      escapeHtml(String(product.reviews.count)) +
      " reviews)";

    els.productName.textContent = product.name;
    els.productSubtitle.textContent = product.subtitle;
    els.productPrice.textContent = formatPrice(product.price, currency);
    els.productMrp.textContent = formatPrice(product.mrp, currency);

    if (discountPercent > 0) {
      els.productDiscount.textContent = discountPercent + "% OFF";
      els.productDiscount.hidden = false;
    } else {
      els.productDiscount.hidden = true;
    }

    els.productDescription.textContent = product.description;
    els.productTastingNotes.textContent = product.tastingNotes.join(" · ");
    els.productPackDetails.textContent = product.packDetails;
    els.productCaffeine.textContent = product.caffeine;
    els.productShelfLife.textContent = product.shelfLife;
    els.productAvailability.textContent = product.availabilityText || "";
    els.productPriceNote.textContent = product.priceNote || "";

    updateQuantityUi();

    // Benefits
    renderBenefits(product.benefits);

    // Ingredients & Nutrition
    els.ingredientsList.textContent = product.ingredients.list;
    els.ingredientsOrigin.textContent = product.ingredients.origin;
    els.ingredientsDietary.textContent = product.ingredients.dietary;
    els.nutritionTitle.textContent = product.ingredients.nutritionTitle || "";
    renderNutrition(product.ingredients.nutrition);

    // How to Serve
    renderHowToServe(product.howToServe);

    // Reviews
    renderReviews(product.reviews);

    // FAQs
    renderFaqs(product.faqs);
  }

  function renderGallery(product) {
    const images = Array.isArray(product.images) ? product.images : [];
    const activeImage = images[state.activeImageIndex] || images[0];

    renderMainGalleryImage(activeImage, product.shortName);

    els.galleryThumbs.innerHTML = "";
    images.forEach(function (imgObj, index) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gallery-thumb";
      btn.setAttribute("aria-pressed", String(index === state.activeImageIndex));
      btn.setAttribute("aria-label", "View " + imgObj.caption);

      const thumbImg = document.createElement("img");
      thumbImg.className = "gallery-thumb__img";
      thumbImg.src = imgObj.src;
      thumbImg.alt = imgObj.alt;
      thumbImg.referrerPolicy = "no-referrer";
      thumbImg.loading = "lazy";
      thumbImg.onerror = function () {
        thumbImg.style.display = "none";
      };

      const label = document.createElement("span");
      label.className = "gallery-thumb__caption";
      label.textContent = imgObj.caption;

      btn.appendChild(thumbImg);
      btn.appendChild(label);

      btn.addEventListener("click", function () {
        state.activeImageIndex = index;
        renderMainGalleryImage(imgObj, product.shortName);
        Array.from(els.galleryThumbs.children).forEach(function (child, idx) {
          child.setAttribute("aria-pressed", String(idx === index));
        });
      });

      els.galleryThumbs.appendChild(btn);
    });
  }

  function renderMainGalleryImage(imageObj, fallbackTitle) {
    els.galleryMainFrame.innerHTML = "";
    if (!imageObj || !imageObj.src) {
      els.galleryMainFrame.appendChild(createImageFallback(fallbackTitle));
      return;
    }

    const img = document.createElement("img");
    img.src = imageObj.src;
    img.alt = imageObj.alt || fallbackTitle;
    img.referrerPolicy = "no-referrer";
    img.loading = "eager";
    img.onerror = function () {
      els.galleryMainFrame.innerHTML = "";
      els.galleryMainFrame.appendChild(createImageFallback(fallbackTitle));
    };
    els.galleryMainFrame.appendChild(img);
  }

  function createImageFallback(title) {
    const box = document.createElement("div");
    box.className = "gallery-fallback";
    box.innerHTML =
      '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
      '<path d="M17 8h1a4 4 0 1 1 0 8h-1"></path>' +
      '<path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"></path>' +
      '<line x1="6" x2="6" y1="2" y2="4"></line>' +
      '<line x1="10" x2="10" y1="2" y2="4"></line>' +
      '<line x1="14" x2="14" y1="2" y2="4"></line>' +
      "</svg>" +
      '<p class="gallery-fallback__title">' +
      escapeHtml(title || "Daily Brew Cold Brew") +
      "</p>";
    return box;
  }

  function renderBenefits(benefits) {
    els.benefitsGrid.innerHTML = "";
    benefits.forEach(function (item, idx) {
      const article = document.createElement("article");
      article.className = "benefit-item";

      const num = document.createElement("span");
      num.className = "benefit-item__index tabular-nums";
      num.textContent = "0" + (idx + 1);

      const title = document.createElement("h3");
      title.className = "benefit-item__title";
      title.textContent = item.title;

      const detail = document.createElement("p");
      detail.className = "benefit-item__detail";
      detail.textContent = item.detail;

      article.appendChild(num);
      article.appendChild(title);
      article.appendChild(detail);
      els.benefitsGrid.appendChild(article);
    });
  }

  function renderNutrition(nutritionItems) {
    els.nutritionGrid.innerHTML = "";
    nutritionItems.forEach(function (item) {
      const cell = document.createElement("div");
      cell.className = "nutrition-cell";

      const dt = document.createElement("dt");
      dt.textContent = item.label;

      const dd = document.createElement("dd");
      dd.className = "tabular-nums";
      dd.textContent = item.value;

      cell.appendChild(dt);
      cell.appendChild(dd);
      els.nutritionGrid.appendChild(cell);
    });
  }

  function renderHowToServe(steps) {
    els.serveSteps.innerHTML = "";
    steps.forEach(function (stepObj) {
      const li = document.createElement("li");
      li.className = "serve-step";

      const num = document.createElement("span");
      num.className = "serve-step__num tabular-nums";
      num.textContent = stepObj.step;

      const content = document.createElement("div");
      const title = document.createElement("h3");
      title.className = "serve-step__title";
      title.textContent = stepObj.title;

      const detail = document.createElement("p");
      detail.className = "serve-step__detail";
      detail.textContent = stepObj.detail;

      content.appendChild(title);
      content.appendChild(detail);
      li.appendChild(num);
      li.appendChild(content);
      els.serveSteps.appendChild(li);
    });
  }

  function renderReviews(reviews) {
    els.reviewsSummary.innerHTML =
      '<span class="reviews-summary__score tabular-nums">' +
      escapeHtml(reviews.average.toFixed(1)) +
      "</span>" +
      '<span class="reviews-summary__stars" aria-label="' +
      escapeHtml(reviews.average.toFixed(1)) +
      ' out of 5 stars">' +
      renderStarsSvg(Math.round(reviews.average)) +
      "</span>" +
      '<span class="reviews-summary__count tabular-nums">Based on ' +
      escapeHtml(String(reviews.count)) +
      " verified reviews</span>";

    els.reviewsList.innerHTML = "";
    reviews.items.forEach(function (review) {
      const card = document.createElement("article");
      card.className = "review-card";

      const top = document.createElement("div");
      top.className = "review-card__top";
      top.innerHTML =
        '<span class="review-card__stars" aria-label="' +
        escapeHtml(String(review.rating)) +
        ' out of 5 stars">' +
        renderStarsSvg(review.rating) +
        "</span>" +
        '<time class="review-card__date">' +
        escapeHtml(review.date) +
        "</time>";

      const title = document.createElement("h3");
      title.className = "review-card__title";
      title.textContent = review.title;

      const body = document.createElement("p");
      body.className = "review-card__body";
      body.textContent = review.body;

      const author = document.createElement("p");
      author.className = "review-card__author";
      author.innerHTML =
        "<strong>" +
        escapeHtml(review.author) +
        "</strong> · " +
        escapeHtml(review.location) +
        " · Verified Buyer";

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(body);
      card.appendChild(author);
      els.reviewsList.appendChild(card);
    });

    // Reset carousel to the first review seamlessly on product switch
    els.reviewsList.scrollTo({ left: 0, behavior: "auto" });
    window.requestAnimationFrame(updateReviewsCarouselButtons);
  }

  function getReviewsScrollStep() {
    const firstCard = els.reviewsList.querySelector(".review-card");
    if (!firstCard) {
      return els.reviewsList.clientWidth * 0.85;
    }
    const styles = window.getComputedStyle(els.reviewsList);
    const gap = parseFloat(styles.columnGap || styles.gap || "16") || 16;
    return firstCard.getBoundingClientRect().width + gap;
  }

  function scrollReviewsBy(direction) {
    const step = getReviewsScrollStep();
    els.reviewsList.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  }

  function updateReviewsCarouselButtons() {
    if (!els.reviewsPrevBtn || !els.reviewsNextBtn || !els.reviewsList) return;
    const maxScrollLeft = Math.max(0, els.reviewsList.scrollWidth - els.reviewsList.clientWidth);
    const currentScroll = els.reviewsList.scrollLeft;
    els.reviewsPrevBtn.disabled = currentScroll <= 2;
    els.reviewsNextBtn.disabled = maxScrollLeft <= 2 || currentScroll >= maxScrollLeft - 2;
  }

  function renderStarsSvg(count) {
    const safeCount = Math.max(1, Math.min(5, Number(count) || 5));
    let html = "";
    for (let i = 1; i <= 5; i += 1) {
      const fill = i <= safeCount ? "currentColor" : "none";
      html +=
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="' +
        fill +
        '" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
        '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' +
        "</svg>";
    }
    return html;
  }

  function renderFaqs(faqs) {
    els.faqList.innerHTML = "";
    faqs.forEach(function (faq, index) {
      const item = document.createElement("div");
      item.className = "faq-item";

      const triggerId = "faq-trigger-" + index;
      const panelId = "faq-panel-" + index;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = triggerId;
      btn.className = "faq-trigger";
      btn.setAttribute("aria-expanded", index === 0 ? "true" : "false");
      btn.setAttribute("aria-controls", panelId);

      const qSpan = document.createElement("span");
      qSpan.textContent = faq.question;

      const chevron = document.createElement("span");
      chevron.className = "faq-chevron";
      chevron.setAttribute("aria-hidden", "true");
      chevron.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="m6 9 6 6 6-6"></path></svg>';

      btn.appendChild(qSpan);
      btn.appendChild(chevron);

      const panel = document.createElement("div");
      panel.id = panelId;
      panel.className = "faq-panel";
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-labelledby", triggerId);
      panel.hidden = index !== 0;

      const answer = document.createElement("p");
      answer.className = "faq-answer";
      answer.textContent = faq.answer;

      panel.appendChild(answer);

      btn.addEventListener("click", function () {
        const isOpen = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!isOpen));
        panel.hidden = isOpen;
      });

      item.appendChild(btn);
      item.appendChild(panel);
      els.faqList.appendChild(item);
    });
  }

  /* ========================================================================
     4. Quantity Selector, Cart Drawer & Toast Feedback
     ======================================================================== */
  function updateQuantityUi() {
    els.qtyValue.textContent = String(state.quantity);
    els.qtyDecrease.disabled = state.quantity <= 1;
    els.qtyIncrease.disabled = state.quantity >= 10;

    if (state.currentProduct) {
      const lineTotal = state.currentProduct.price * state.quantity;
      els.addToCartTotal.textContent =
        "— " + formatPrice(lineTotal, state.currentProduct.currency || "₹");
    }
  }

  function handleAddToCart() {
    if (!state.currentProduct) return;

    const product = state.currentProduct;
    const existing = state.cart.find(function (entry) {
      return entry.id === product.id;
    });

    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + state.quantity);
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        shortName: product.shortName,
        price: product.price,
        currency: product.currency || "₹",
        image: product.images && product.images[0] ? product.images[0].src : "",
        quantity: state.quantity,
      });
    }

    saveCartToStorage();
    renderCart();

    const packWord = state.quantity === 1 ? "pack" : "packs";
    showToast(
      "Added " + state.quantity + " " + packWord + " of " + product.shortName + " to cart.",
      true
    );
  }

  function renderCart() {
    const totalCount = state.cart.reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
    els.cartCount.textContent = String(totalCount);

    els.cartItems.innerHTML = "";
    els.checkoutConfirmation.hidden = true;

    if (state.cart.length === 0) {
      els.cartFooter.hidden = true;
      els.cartItems.innerHTML =
        '<div class="cart-empty">' +
        "<p><strong>" + escapeHtml((state.site.emptyCart || {}).title || "") + "</strong></p>" +
        "<p>" + escapeHtml((state.site.emptyCart || {}).text || "") + "</p>" +
        "</div>";
      return;
    }

    els.cartFooter.hidden = false;

    state.cart.forEach(function (item) {
      const row = document.createElement("div");
      row.className = "cart-item";

      const img = document.createElement("img");
      img.className = "cart-item__thumb";
      img.src = item.image;
      img.alt = item.shortName;
      img.referrerPolicy = "no-referrer";

      const details = document.createElement("div");
      const name = document.createElement("p");
      name.className = "cart-item__name";
      name.textContent = item.name;

      const price = document.createElement("p");
      price.className = "cart-item__price tabular-nums";
      price.textContent = formatPrice(item.price * item.quantity, item.currency);

      const controls = document.createElement("div");
      controls.className = "cart-item__controls";

      const qtyBox = document.createElement("div");
      qtyBox.className = "cart-qty";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.textContent = "−";
      decBtn.setAttribute("aria-label", "Decrease quantity for " + item.shortName);
      decBtn.addEventListener("click", function () {
        updateCartItemQty(item.id, item.quantity - 1);
      });

      const qtyNum = document.createElement("span");
      qtyNum.className = "tabular-nums";
      qtyNum.textContent = String(item.quantity);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.textContent = "+";
      incBtn.setAttribute("aria-label", "Increase quantity for " + item.shortName);
      incBtn.addEventListener("click", function () {
        updateCartItemQty(item.id, Math.min(20, item.quantity + 1));
      });

      qtyBox.appendChild(decBtn);
      qtyBox.appendChild(qtyNum);
      qtyBox.appendChild(incBtn);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-remove-btn";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", function () {
        updateCartItemQty(item.id, 0);
      });

      controls.appendChild(qtyBox);
      controls.appendChild(removeBtn);

      details.appendChild(name);
      details.appendChild(price);
      details.appendChild(controls);

      row.appendChild(img);
      row.appendChild(details);
      els.cartItems.appendChild(row);
    });

    updateCartTotals();
  }

  function updateCartItemQty(itemId, nextQty) {
    if (nextQty <= 0) {
      state.cart = state.cart.filter(function (item) {
        return item.id !== itemId;
      });
    } else {
      const target = state.cart.find(function (item) {
        return item.id === itemId;
      });
      if (target) {
        target.quantity = nextQty;
      }
    }
    saveCartToStorage();
    renderCart();
  }

  function updateCartTotals() {
    const subtotal = state.cart.reduce(function (sum, item) {
      return sum + item.price * item.quantity;
    }, 0);

    const cartCurrency = (state.cart[0] && state.cart[0].currency) || "₹";
    let discountAmount = 0;
    if (
      state.appliedPromo &&
      state.activeOffer &&
      state.appliedPromo === state.activeOffer.code &&
      Number(state.activeOffer.discountPercent) > 0 &&
      Number(state.activeOffer.discountPercent) <= 100
    ) {
      const pct = Number(state.activeOffer.discountPercent);
      discountAmount = Math.round((subtotal * pct) / 100);
      els.cartDiscountLabel.textContent = "Code " + state.appliedPromo + " (" + pct + "% off)";
      els.cartDiscountAmount.textContent = "−" + formatPrice(discountAmount, cartCurrency);
      els.cartDiscountRow.hidden = false;
    } else {
      els.cartDiscountRow.hidden = true;
    }

    const total = Math.max(0, subtotal - discountAmount);
    els.cartSubtotal.textContent = formatPrice(subtotal, cartCurrency);
    els.cartTotal.textContent = formatPrice(total, cartCurrency);
  }

  function handlePromoSubmit(event) {
    event.preventDefault();
    const entered = els.promoInput.value.trim().toUpperCase();
    els.promoFeedback.className = "promo-feedback";

    if (!entered) {
      els.promoFeedback.textContent = "Enter a promo code to apply a discount.";
      els.promoFeedback.classList.add("is-error");
      return;
    }

    if (
      state.activeOffer &&
      Number(state.activeOffer.discountPercent) > 0 &&
      entered === String(state.activeOffer.code).toUpperCase()
    ) {
      state.appliedPromo = state.activeOffer.code;
      els.promoFeedback.textContent =
        "Promo code " + state.appliedPromo + " applied successfully.";
      els.promoFeedback.classList.add("is-valid");
      updateCartTotals();
      return;
    }

    state.appliedPromo = null;
    els.promoFeedback.textContent = "That promo code is invalid or has expired.";
    els.promoFeedback.classList.add("is-error");
    updateCartTotals();
  }

  function openCartDrawer() {
    els.cartBackdrop.hidden = false;
    els.cartDrawer.hidden = false;
    els.cartTrigger.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    els.cartCloseBtn.focus();
  }

  function closeCartDrawer() {
    els.cartBackdrop.hidden = true;
    els.cartDrawer.hidden = true;
    els.cartTrigger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    els.cartTrigger.focus();
  }

  function showToast(message, showCartLink) {
    els.toastMessage.textContent = message;
    els.toastAction.hidden = !showCartLink;
    els.toast.classList.add("is-visible");

    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("is-visible");
    }, 3400);
  }

  /* ========================================================================
     5. Helpers & Persistence
     ======================================================================== */
  function formatPrice(amount, currency) {
    return (currency || "₹") + Number(amount).toLocaleString("en-IN");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadCartFromStorage() {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveCartToStorage() {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch (_err) {
      // Ignore storage quota / privacy mode errors
    }
  }

  /* ========================================================================
     6. Event Binding & Bootstrapping
     ======================================================================== */
  function bindEvents() {
    els.copyCodeBtn.addEventListener("click", handleCopyOfferCode);

    window.addEventListener("popstate", function () {
      const urlKey = resolveProductKeyFromUrl();
      if (urlKey !== state.activeKey) {
        loadProduct(urlKey, { pushHistory: false });
      }
    });

    els.retryLoadBtn.addEventListener("click", function () {
      if (state.catalog.products.length === 0) {
        bootstrap();
      } else {
        loadProduct(state.activeKey, { pushHistory: false });
      }
    });

    els.qtyDecrease.addEventListener("click", function () {
      if (state.quantity > 1) {
        state.quantity -= 1;
        updateQuantityUi();
      }
    });

    els.qtyIncrease.addEventListener("click", function () {
      if (state.quantity < 10) {
        state.quantity += 1;
        updateQuantityUi();
      }
    });

    if (els.mobileDetailsToggle) {
      els.mobileDetailsToggle.addEventListener("click", function () {
        setMobileDetailsExpanded(!state.mobileDetailsExpanded);
      });
    }

    els.addToCartBtn.addEventListener("click", handleAddToCart);

    if (els.reviewsPrevBtn) {
      els.reviewsPrevBtn.addEventListener("click", function () {
        scrollReviewsBy(-1);
      });
    }

    if (els.reviewsNextBtn) {
      els.reviewsNextBtn.addEventListener("click", function () {
        scrollReviewsBy(1);
      });
    }

    els.reviewsList.addEventListener("scroll", updateReviewsCarouselButtons, { passive: true });
    window.addEventListener("resize", updateReviewsCarouselButtons);

    els.cartTrigger.addEventListener("click", openCartDrawer);
    els.cartCloseBtn.addEventListener("click", closeCartDrawer);
    els.cartBackdrop.addEventListener("click", closeCartDrawer);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !els.cartDrawer.hidden) {
        closeCartDrawer();
      }
    });

    els.toastAction.addEventListener("click", function () {
      els.toast.classList.remove("is-visible");
      openCartDrawer();
    });

    els.promoForm.addEventListener("submit", handlePromoSubmit);

    els.checkoutBtn.addEventListener("click", function () {
      const orderNum = "DB-" + String(Math.floor(1000 + Math.random() * 9000));
      els.checkoutConfirmation.textContent = (state.site.checkoutConfirmation || "").replace(
        "{order}",
        orderNum
      );
      els.checkoutConfirmation.hidden = false;
    });
  }

  function init() {
    bindEvents();
    initOfferBanner();
    bootstrap();
  }

  async function bootstrap() {
    // Site copy is optional: if it fails, the page still works with empty headings hidden.
    try {
      state.site = await loadJson(SITE_COPY_URL);
    } catch (error) {
      console.error(error);
    }
    applySiteCopy();
    renderCart();

    try {
      state.catalog = await loadJson(CATALOG_URL);
    } catch (error) {
      console.error(error);
      els.productStage.hidden = true;
      els.errorState.hidden = false;
      els.errorMessage.textContent = "The product list could not be loaded. Check your connection and try again.";
      return;
    }
    buildSwitcherTabs();
    loadProduct(resolveProductKeyFromUrl(), { pushHistory: false });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
