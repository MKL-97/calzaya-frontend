const DEFAULT_WHATSAPP_NUMBER = "51946390325";
const MONEY = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const CALZAYA_CONFIG = window.CALZAYA_CONFIG || {};
const API_BASE_URL = String(CALZAYA_CONFIG.apiBaseUrl || "").replace(/\/$/, "");
const ASSET_BASE_URL = String(CALZAYA_CONFIG.assetBaseUrl || CALZAYA_CONFIG.apiBaseUrl || "").replace(/\/$/, "");
const DEFAULT_THEME = {
  primaryColor: "#d0021b",
  accentColor: "#c38b32",
  pageBackgroundColor: "#f7f3ee",
  headerBackgroundColor: "#ffffff",
  productCardBackgroundColor: "#ffffff",
  priceColor: "#d0021b",
  primaryButtonColor: "#d0021b",
  primaryButtonTextColor: "#ffffff",
  textColor: "#1b1a18",
  promoTagColor: "#f2ebe3",
  promoTagTextColor: "#706861",
  marqueeBackgroundColor: "#ffffff",
  marqueeTextColor: "#d0021b",
  filterBackgroundColor: "#ffffff",
  addToCartButtonColor: "#d0021b",
  whatsappButtonColor: "#128c7e",
  carouselIndicatorColor: "#ffffff",
  normalCardBackgroundColor: "#ffffff",
  normalCardBackgroundImage: "",
  variantCardBackgroundColor: "#fff5f5",
  variantCardBackgroundImage: "",
  pageGroupCardBackgroundColor: "#fff8e8",
  pageGroupCardBackgroundImage: "",
  leatherCardBackgroundColor: "#f1d58a",
  leatherCardBackgroundImage: "",
  productNameFont: "elegant",
  productCodeFont: "modern",
  productPriceFont: "modern"
};
const state = {
  settings: null,
  products: [],
  filtered: [],
  offerIndex: 0,
  offerTimer: null,
  category: "all",
  search: "",
  size: "",
  leatherOnly: false,
  maxPrice: "",
  sort: "featured",
  selected: null,
  selectedSize: "",
  selectedQty: 1,
  cart: []
};
let zoomLevel = 1;
let clickZoomLocked = false;

const els = {
  totalProducts: document.querySelector("#totalProducts"),
  brandLogo: document.querySelector("#brandLogo"),
  brandMark: document.querySelector("#brandMark"),
  brandName: document.querySelector("#brandName"),
  brandTagline: document.querySelector("#brandTagline"),
  promoMarquee: document.querySelector("#promoMarquee"),
  promoMarqueeTrack: document.querySelector("#promoMarqueeTrack"),
  offerSlider: document.querySelector("#offerSlider"),
  offerSliderTrack: document.querySelector("#offerSliderTrack"),
  offerPrev: document.querySelector("#offerPrev"),
  offerNext: document.querySelector("#offerNext"),
  offerDots: document.querySelector("#offerDots"),
  categoryTabs: document.querySelector("#categoryTabs"),
  searchInput: document.querySelector("#searchInput"),
  sizeSelect: document.querySelector("#sizeSelect"),
  leatherOnly: document.querySelector("#leatherOnly"),
  maxPrice: document.querySelector("#maxPrice"),
  sortSelectMobile: document.querySelector("#sortSelectMobile"),
  clearFilters: document.querySelector("#clearFilters"),
  openFilters: document.querySelector("#openFilters"),
  closeFilters: document.querySelector("#closeFilters"),
  sideFilters: document.querySelector("#sideFilters"),
  filterBackdrop: document.querySelector("#filterBackdrop"),
  resultCount: document.querySelector("#resultCount"),
  activeCategory: document.querySelector("#activeCategory"),
  productGrid: document.querySelector("#productGrid"),
  productDialog: document.querySelector("#productDialog"),
  closeProduct: document.querySelector("#closeProduct"),
  dialogImage: document.querySelector("#dialogImage"),
  zoomViewport: document.querySelector(".zoom-viewport"),
  dialogCode: document.querySelector("#dialogCode"),
  dialogName: document.querySelector("#dialogName"),
  dialogMeta: document.querySelector("#dialogMeta"),
  dialogDescription: document.querySelector("#dialogDescription"),
  dialogPrice: document.querySelector("#dialogPrice"),
  dialogSizeOptions: document.querySelector("#dialogSizeOptions"),
  dialogQty: document.querySelector("#dialogQty"),
  qtyMinus: document.querySelector("#qtyMinus"),
  qtyPlus: document.querySelector("#qtyPlus"),
  addToCart: document.querySelector("#addToCart"),
  openCart: document.querySelector("#openCart"),
  closeCart: document.querySelector("#closeCart"),
  cartDrawer: document.querySelector("#cartDrawer"),
  cartCount: document.querySelector("#cartCount"),
  cartItemsCount: document.querySelector("#cartItemsCount"),
  cartItems: document.querySelector("#cartItems"),
  cartTotal: document.querySelector("#cartTotal"),
  cartProfit: document.querySelector("#cartProfit"),
  bonusNotice: document.querySelector("#bonusNotice"),
  cartPointsNotice: document.querySelector("#cartPointsNotice"),
  sendWhatsApp: document.querySelector("#sendWhatsApp")
};

const categoryLabels = {
  all: "Todo",
  damas: "Damas",
  caballeros: "Caballeros",
  summer: "Summer"
};

init();

async function init() {
  await loadSettings();
  const products = await loadProducts();
  const normalizedProducts = products.filter((product) => !product.hidden).map(normalizeProduct);
  state.products = removeDenseCatalogPages(normalizedProducts);
  state.filtered = state.products;
  if (els.totalProducts) els.totalProducts.textContent = state.products.length;
  renderCategories();
  renderSizes();
  bindEvents();
  applyFilters();
}

async function loadProducts() {
  return fetchJsonWithFallback(apiUrl("/api/bata/products"), "data/bata/products_public.json");
}

async function loadSettings() {
  try {
    state.settings = await fetchJsonWithFallback(apiUrl("/api/bata/settings"), "data/bata/store_settings.json");
  } catch {
    state.settings = null;
  }
  applySettings();
}

async function fetchJsonWithFallback(primaryUrl, fallbackUrl) {
  try {
    const response = await fetch(primaryUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  } catch (error) {
    const fallbackResponse = await fetch(fallbackUrl);
    if (!fallbackResponse.ok) throw error;
    return fallbackResponse.json();
  }
}

function applySettings() {
  const settings = state.settings || {};
  const brandMode = normalizeBrandDisplayMode(settings.brandDisplayMode);
  const hasLogo = Boolean(settings.logoUrl);
  els.brandName.textContent = settings.brandName || "CalzaYa";
  els.brandTagline.textContent = settings.tagline || "Del catÃ¡logo, a tus pies.";
  applyShareMeta(settings);
  applyTheme(settings.theme || {});
  if (hasLogo) {
    els.brandLogo.src = assetUrl(settings.logoUrl);
    els.brandLogo.hidden = brandMode === "name_only";
    els.brandMark.hidden = true;
    els.brandName.parentElement.hidden = brandMode === "logo_only";
  } else {
    els.brandLogo.hidden = true;
    els.brandMark.hidden = brandMode === "name_only";
    els.brandName.parentElement.hidden = brandMode === "logo_only";
    els.brandMark.textContent = (settings.brandName || "CalzaYa").trim().charAt(0).toUpperCase() || "C";
  }
  const marquee = settings.marquee || {};
  const items = Array.isArray(marquee.items) ? marquee.items.filter(Boolean) : [];
  if (marquee.enabled && items.length) {
    const repeated = [...items, ...items];
    els.promoMarquee.hidden = false;
    els.promoMarqueeTrack.innerHTML = repeated.map((item) => `<span class="promo-marquee__item">${escapeHtml(item)}</span>`).join("");
  } else {
    els.promoMarquee.hidden = true;
    els.promoMarqueeTrack.innerHTML = "";
  }
  renderOffers(settings.offers || {});
}

function normalizeBrandDisplayMode(value) {
  if (value === "image_only" || value === "logo_only") return "logo_only";
  if (value === "name_only") return "name_only";
  return "logo_name";
}

function applyShareMeta(settings) {
  const brandName = settings.brandName || "CalzaYa";
  const publicUrl = String(settings.publicCatalogUrl || window.location.href).trim();
  const previewImage = absoluteUrl(settings.previewImageUrl || "data/bata/page-images/damas-p001.jpg");
  const description = "Del catÃ¡logo, a tus pies. Explora ofertas, elige tu talla y haz tu pedido por WhatsApp.";
  document.title = brandName;
  setMeta("meta[property='og:title']", brandName);
  setMeta("meta[property='og:description']", description);
  setMeta("meta[property='og:url']", publicUrl);
  setMeta("meta[property='og:image']", previewImage);
  setMeta("meta[name='twitter:title']", brandName);
  setMeta("meta[name='twitter:description']", description);
  setMeta("meta[name='twitter:image']", previewImage);
  const canonical = document.querySelector("link[rel='canonical']");
  if (canonical) canonical.href = publicUrl;
}

function apiUrl(path) {
  return `${API_BASE_URL}${path}`;
}

function assetUrl(value) {
  const text = String(value || "").trim();
  if (!text || /^(https?:|data:|blob:)/i.test(text)) return text;
  return `${ASSET_BASE_URL}/${text.replace(/^\/+/, "")}`;
}

function absoluteUrl(value) {
  const text = assetUrl(value);
  if (/^https?:\/\//i.test(text)) return text;
  return new URL(String(text || "").replace(/^\/+/, ""), window.location.origin + "/").href;
}

function setMeta(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.setAttribute("content", value);
}

function applyTheme(theme) {
  const values = { ...DEFAULT_THEME, ...theme };
  const nameFont = productFontStyle(values.productNameFont);
  const codeFont = productFontStyle(values.productCodeFont);
  const priceFont = productFontStyle(values.productPriceFont);
  const root = document.documentElement;
  root.style.setProperty("--bg", values.pageBackgroundColor);
  root.style.setProperty("--surface", values.productCardBackgroundColor);
  root.style.setProperty("--ink", values.textColor);
  root.style.setProperty("--brand", values.primaryColor);
  root.style.setProperty("--brand-dark", values.primaryColor);
  root.style.setProperty("--gold", values.accentColor);
  root.style.setProperty("--header-bg", values.headerBackgroundColor);
  root.style.setProperty("--card-bg", values.productCardBackgroundColor);
  root.style.setProperty("--price-color", values.priceColor);
  root.style.setProperty("--button-bg", values.primaryButtonColor);
  root.style.setProperty("--button-text", values.primaryButtonTextColor);
  root.style.setProperty("--tag-bg", values.promoTagColor);
  root.style.setProperty("--tag-text", values.promoTagTextColor);
  root.style.setProperty("--marquee-bg", values.marqueeBackgroundColor);
  root.style.setProperty("--marquee-text", values.marqueeTextColor);
  root.style.setProperty("--filter-bg", values.filterBackgroundColor);
  root.style.setProperty("--add-cart-bg", values.addToCartButtonColor);
  root.style.setProperty("--whatsapp-bg", values.whatsappButtonColor);
  root.style.setProperty("--carousel-indicator", values.carouselIndicatorColor);
  root.style.setProperty("--card-normal-bg", values.normalCardBackgroundColor);
  root.style.setProperty("--card-normal-image", cssImage(values.normalCardBackgroundImage));
  root.style.setProperty("--card-variant-bg", values.variantCardBackgroundColor);
  root.style.setProperty("--card-variant-image", cssImage(values.variantCardBackgroundImage));
  root.style.setProperty("--card-page-bg", values.pageGroupCardBackgroundColor);
  root.style.setProperty("--card-page-image", cssImage(values.pageGroupCardBackgroundImage));
  root.style.setProperty("--card-leather-bg", values.leatherCardBackgroundColor);
  root.style.setProperty("--card-leather-image", cssImage(values.leatherCardBackgroundImage));
  root.style.setProperty("--product-name-font", nameFont.family);
  root.style.setProperty("--product-name-weight", nameFont.weight);
  root.style.setProperty("--product-name-style", nameFont.style);
  root.style.setProperty("--product-name-spacing", nameFont.spacing);
  root.style.setProperty("--product-name-transform", nameFont.transform);
  root.style.setProperty("--product-code-font", codeFont.family);
  root.style.setProperty("--product-code-weight", codeFont.weight);
  root.style.setProperty("--product-code-style", codeFont.style);
  root.style.setProperty("--product-code-spacing", codeFont.spacing);
  root.style.setProperty("--product-code-transform", codeFont.transform);
  root.style.setProperty("--product-price-font", priceFont.family);
  root.style.setProperty("--product-price-weight", priceFont.weight);
  root.style.setProperty("--product-price-style", priceFont.style);
  root.style.setProperty("--product-price-spacing", priceFont.spacing);
  root.style.setProperty("--product-price-transform", priceFont.transform);
}

function cssImage(value) {
  return value ? `url("${String(value).replaceAll('"', '\\"')}")` : "none";
}

function productFontStyle(value) {
  const fonts = {
    modern: {
      family: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      weight: "850",
      style: "normal",
      spacing: "0",
      transform: "uppercase"
    },
    elegant: {
      family: 'Aptos Display, Avenir Next, Montserrat, Inter, ui-sans-serif, system-ui, sans-serif',
      weight: "760",
      style: "normal",
      spacing: "0.01em",
      transform: "uppercase"
    },
    classic: {
      family: 'Georgia, "Times New Roman", serif',
      weight: "800",
      style: "normal",
      spacing: "0",
      transform: "uppercase"
    },
    editorial: {
      family: 'Georgia, "Times New Roman", serif',
      weight: "700",
      style: "italic",
      spacing: "0.015em",
      transform: "none"
    },
    rounded: {
      family: '"Trebuchet MS", Verdana, Inter, ui-sans-serif, system-ui, sans-serif',
      weight: "900",
      style: "normal",
      spacing: "0",
      transform: "uppercase"
    },
    condensed: {
      family: '"Arial Narrow", "Roboto Condensed", "Segoe UI", Arial, sans-serif',
      weight: "900",
      style: "normal",
      spacing: "0.02em",
      transform: "uppercase"
    }
  };
  return fonts[value] || fonts.elegant;
}

function renderOffers(offers) {
  const slides = Array.isArray(offers.slides) ? offers.slides.filter((slide) => slide.imageUrl) : [];
  if (!offers.enabled || !slides.length) {
    els.offerSlider.hidden = true;
    els.offerSliderTrack.innerHTML = "";
    els.offerDots.innerHTML = "";
    stopOffers();
    return;
  }

  els.offerSlider.hidden = false;
  els.offerSliderTrack.innerHTML = slides.map((slide) => `
    <article class="offer-slide${slide.targetCategory ? " is-clickable" : ""}" data-offer-category="${escapeHtml(slide.targetCategory || "")}">
      <img src="${escapeHtml(assetUrl(slide.imageUrl))}" alt="${escapeHtml(slide.title || "Oferta")}">
    </article>
  `).join("");
  els.offerDots.innerHTML = slides.map((_, index) => `<button type="button" data-offer-dot="${index}" aria-label="Ver oferta ${index + 1}"></button>`).join("");
  els.offerSlider.querySelectorAll(".offer-slide[data-offer-category]").forEach((slide) => {
    slide.addEventListener("click", () => {
      if (!slide.dataset.offerCategory) return;
      state.category = slide.dataset.offerCategory;
      applyFilters();
      document.querySelector(".filters")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  els.offerDots.querySelectorAll("[data-offer-dot]").forEach((button) => {
    button.addEventListener("click", () => showOffer(Number(button.dataset.offerDot), true));
  });
  showOffer(0, false);
  startOffers(Number(offers.speedSeconds || 5));
}

function startOffers(speedSeconds) {
  stopOffers();
  state.offerTimer = setInterval(() => showOffer(state.offerIndex + 1, false), Math.max(2, speedSeconds) * 1000);
}

function stopOffers() {
  if (state.offerTimer) clearInterval(state.offerTimer);
  state.offerTimer = null;
}

function showOffer(index, restart) {
  const slides = els.offerSliderTrack.children.length;
  if (!slides) return;
  state.offerIndex = (index + slides) % slides;
  els.offerSliderTrack.style.transform = `translateX(-${state.offerIndex * 100}%)`;
  els.offerDots.querySelectorAll("button").forEach((button, dotIndex) => {
    button.classList.toggle("is-active", dotIndex === state.offerIndex);
  });
  if (restart && state.settings?.offers?.enabled) startOffers(Number(state.settings.offers.speedSeconds || 5));
}

function bindEvents() {
  els.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    applyFilters();
  });
  els.sizeSelect.addEventListener("change", (event) => {
    state.size = event.target.value;
    applyFilters();
  });
  els.leatherOnly.addEventListener("change", (event) => {
    state.leatherOnly = event.target.checked;
    applyFilters();
  });
  els.maxPrice.addEventListener("input", (event) => {
    state.maxPrice = event.target.value;
    applyFilters();
  });
  els.sortSelectMobile.addEventListener("change", (event) => {
    state.sort = event.target.value;
    applyFilters();
  });
  els.clearFilters.addEventListener("click", clearFilters);
  els.openFilters.addEventListener("click", openFilters);
  els.closeFilters.addEventListener("click", closeFilters);
  els.filterBackdrop.addEventListener("click", closeFilters);
  els.closeProduct.addEventListener("click", () => els.productDialog.close());
  els.productDialog.addEventListener("click", (event) => {
    if (event.target === els.productDialog) els.productDialog.close();
  });
  els.zoomViewport.addEventListener("mousemove", panZoomedImage);
  els.zoomViewport.addEventListener("mouseenter", () => {
    if (!clickZoomLocked) setZoom(1.5);
  });
  els.zoomViewport.addEventListener("mouseleave", () => {
    if (!clickZoomLocked) setZoom(1);
  });
  els.zoomViewport.addEventListener("click", (event) => {
    clickZoomLocked = !clickZoomLocked;
    setZoom(clickZoomLocked ? 2.5 : 1.5);
    panZoomedImage(event);
  });
  els.qtyMinus.addEventListener("click", () => setDialogQty(state.selectedQty - 1));
  els.qtyPlus.addEventListener("click", () => setDialogQty(state.selectedQty + 1));
  els.addToCart.addEventListener("click", addSelectedToCart);
  els.openCart.addEventListener("click", openCart);
  els.closeCart.addEventListener("click", closeCart);
  els.cartDrawer.addEventListener("click", (event) => {
    if (event.target === els.cartDrawer) closeCart();
  });
  els.offerPrev.addEventListener("click", () => showOffer(state.offerIndex - 1, true));
  els.offerNext.addEventListener("click", () => showOffer(state.offerIndex + 1, true));
  els.sendWhatsApp.addEventListener("click", sendToWhatsApp);
}

function renderCategories() {
  const categories = ["all", "damas", "caballeros", "summer"];
  els.categoryTabs.innerHTML = categories.map((category) => {
    return `<button type="button" data-category="${category}">${categoryLabels[category]}</button>`;
  }).join("");
  els.categoryTabs.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.category = button.dataset.category;
      applyFilters();
    });
  });
}

function renderSizes() {
  const sizes = [...new Set(state.products.filter(hasSizes).flatMap((item) => item.sizes || []))].sort((a, b) => a - b);
  els.sizeSelect.innerHTML = `<option value="">Todas</option>${sizes.map((size) => `<option value="${size}">${size}</option>`).join("")}`;
}

function applyFilters() {
  let products = [...state.products];
  if (state.category !== "all") products = products.filter((item) => item.category === state.category);
  if (state.search) {
    products = products.filter((item) => {
      const haystack = `${item.name} ${item.code} ${item.subcategory}`.toLowerCase();
      return haystack.includes(state.search);
    });
  }
  if (state.size) products = products.filter((item) => hasSizes(item) && (item.sizes || []).includes(Number(state.size)));
  if (state.leatherOnly) products = products.filter((item) => (item.material_tags || []).includes("cuero"));
  if (state.maxPrice) products = products.filter((item) => Number(item.price_boleta || 0) <= Number(state.maxPrice));
  products.sort(sortProducts);
  state.filtered = products;
  renderProducts();
}

function sortProducts(a, b) {
  if (state.sort === "price-asc") return Number(a.price_boleta || 0) - Number(b.price_boleta || 0);
  if (state.sort === "price-desc") return Number(b.price_boleta || 0) - Number(a.price_boleta || 0);
  if (state.sort === "name") return String(a.name).localeCompare(String(b.name));
  return Number(a.page || 0) - Number(b.page || 0);
}

function renderProducts() {
  els.categoryTabs.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.category === state.category);
  });
  els.resultCount.textContent = `${state.filtered.length} producto${state.filtered.length === 1 ? "" : "s"}`;
  els.activeCategory.textContent = state.category === "all" ? "Todas las categorÃ­as" : categoryLabels[state.category];
  els.productGrid.innerHTML = buildDisplayItems(state.filtered).map(displayCard).join("");
  els.productGrid.querySelectorAll("[data-product]:not([data-card-choice])").forEach((button) => {
    button.addEventListener("click", () => openProduct(button.dataset.product));
  });
  els.productGrid.querySelectorAll("[data-card-choice]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      selectCardVariant(button);
    });
  });
  els.productGrid.querySelectorAll("[data-page-next]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      slidePageGroup(button);
    });
  });
}

function buildDisplayItems(products) {
  const items = [];
  const visited = new Set();
  const pageGroups = new Map();

  for (const product of products) {
    const key = pageKey(product);
    if (!pageGroups.has(key)) {
      const samePage = products.filter((item) => pageKey(item) === key);
      const hasDistinctModels = samePage.length > 1 && samePage.some((item) => item.misma_pagina_con_modelos_distintos === "SI");
      if (hasDistinctModels) pageGroups.set(key, samePage);
    }
  }

  for (const product of products) {
    if (visited.has(product.id)) continue;
    const samePage = pageGroups.get(pageKey(product));
    if (samePage) {
      samePage.forEach((item) => visited.add(item.id));
      items.push({ type: "page_group", products: samePage });
      continue;
    }
    const sameVariant = products.filter((item) => {
      return item.grupo_variante &&
        item.grupo_variante === product.grupo_variante &&
        !pageGroups.has(pageKey(item));
    });
    if (sameVariant.length > 1 && product.tipo_visual === "variante_color") {
      sameVariant.forEach((item) => visited.add(item.id));
      items.push({ type: "variant", products: sameVariant });
      continue;
    }
    visited.add(product.id);
    items.push({ type: "single", product });
  }
  return items;
}

function pageKey(product) {
  return `${product.source_pdf || ""}::${product.page || ""}`;
}

function displayCard(item) {
  if (item.type === "variant") return variantCard(item.products);
  if (item.type === "page_group") return pageGroupCard(item.products);
  return productCard(item.product);
}

function normalizeProduct(product) {
  const fixed = { ...product };
  fixed.name = fixText(fixed.name);
  fixed.color = fixText(fixed.color);
  fixed.modelo_base = fixText(fixed.modelo_base);
  fixed.subcategory = normalizeSubcategory(fixed);
  fixed.sizes = isFootwear(fixed) ? fixed.sizes : [];
  return fixed;
}

function fixText(value) {
  return String(value || "")
    .replaceAll("ÃƒÂ¡", "Ã¡")
    .replaceAll("ÃƒÂ©", "Ã©")
    .replaceAll("ÃƒÂ­", "Ã­")
    .replaceAll("ÃƒÂ³", "Ã³")
    .replaceAll("ÃƒÂº", "Ãº")
    .replaceAll("ÃƒÂ±", "Ã±")
    .replaceAll("Ãƒâ€˜", "Ã‘")
    .replaceAll("Ãƒâ€°", "Ã‰")
    .replaceAll("Ãƒâ€œ", "Ã“")
    .replaceAll("MARRÃâ€œN", "MARRÃ“N")
    .replaceAll("MARRÃƒâ€œN", "MARRÃ“N")
    .replaceAll("MARRAâ€œN", "MARRÃ“N")
    .replaceAll("Ã¢â€ â€™", "â†’")
    .trim();
}

function normalizeSubcategory(product) {
  const text = `${product.name || ""} ${product.subcategory || ""}`.toLowerCase();
  if (/correa|mochila|bolso|bolsa|cartera|billetera|morral|satchel|shoulder/.test(text)) return "Accesorios";
  return fixText(product.subcategory || "Calzado");
}

function isFootwear(product) {
  return normalizeSubcategory(product).toLowerCase() !== "accesorios";
}

function hasSizes(product) {
  return isFootwear(product) && Array.isArray(product.sizes) && product.sizes.length > 0;
}

function productCard(product) {
  const isLeather = (product.material_tags || []).includes("cuero");
  return `
    <article class="product-card product-card--normal${isLeather ? " is-leather" : ""}">
      <div class="card-open" role="button" tabindex="0" data-product="${product.id}">
        ${isLeather ? `<span class="quality-badge">Cuero premium</span>` : ""}
        <img class="product-image" src="${assetUrl(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy">
        ${productInfo(product)}
      </div>
    </article>
  `;
}

function variantCard(products) {
  const displayProducts = uniqueColorProducts(products);
  const product = displayProducts[0];
  const variants = displayProducts.map((item) => variantPayload(item));
  const isLeather = displayProducts.some((item) => (item.material_tags || []).includes("cuero"));
  return `
    <article class="product-card product-card--variant${isLeather ? " is-leather" : ""}" data-card-variants='${escapeAttr(JSON.stringify(variants))}'>
      <div class="card-open" role="button" tabindex="0" data-product="${product.id}">
        ${isLeather ? `<span class="quality-badge">Cuero premium</span>` : ""}
        <img class="product-image" src="${assetUrl(product.image_url)}" alt="${escapeHtml(product.modelo_base || product.name)}" loading="lazy">
        ${variantInfo(displayProducts, 0)}
      </div>
    </article>
  `;
}

function pageGroupCard(products) {
  const product = products[0];
  const groups = groupPageProducts(products);
  const pages = chunkGroups(groups, 2);
  const hasMore = pages.length > 1;
  return `
    <article class="product-card product-card--page-group${hasMore ? " product-card--page-slider" : ""}">
      <img class="product-image" src="${assetUrl(product.image_url)}" alt="${escapeHtml(product.modelos_base_misma_pagina || product.name)}" loading="lazy">
      <div class="page-group-panel">
        <div class="page-group-track" style="--page-index: 0">
          ${pages.map((page) => pageGroupPage(page)).join("")}
        </div>
        ${hasMore ? `<button class="page-next" type="button" data-page-next aria-label="Ver mas productos">â†’</button>` : ""}
      </div>
    </article>
  `;
}

function productInfo(product) {
  const sizeText = sizeRange(product);
  return `
    <div class="product-body">
      <span class="product-code">${product.code}</span>
      <h2 class="product-name">${escapeHtml(product.name)}</h2>
      <strong class="product-price">${money(product.price_boleta)}</strong>
      <div class="product-card-footer">
        <div class="product-meta">
          <span class="chip">${categoryLabels[product.category] || product.category}</span>
          ${sizeText ? `<span class="chip">${sizeText}</span>` : ""}
        </div>
      </div>
    </div>
  `;
}

function variantInfo(products, activeIndex) {
  const product = products[activeIndex] || products[0];
  return `
    <div class="product-body product-body--variant">
      <span class="product-code">${product.code}</span>
      <h2 class="product-name">${escapeHtml(displayProductName(product, products.length > 1))}</h2>
      <strong class="product-price">${money(product.price_boleta)}</strong>
      <div class="product-card-footer">
        <div class="product-meta">
          <span class="chip">${categoryLabels[product.category] || product.category}</span>
          ${sizeRange(product) ? `<span class="chip">${sizeRange(product)}</span>` : ""}
        </div>
        <div class="variant-control" aria-label="Colores disponibles">
          <div class="color-dots">
            ${products.map((item, index) => colorDot(item, index === activeIndex)).join("")}
          </div>
          <span class="color-name">${escapeHtml(product.color || "Color")}</span>
        </div>
      </div>
    </div>
  `;
}

function colorDot(product, active) {
  const dotColor = colorValue(product.color || product.name);
  return `
    <button
      class="color-dot${active ? " is-active" : ""}"
      type="button"
      data-card-choice
      data-product="${product.id}"
      title="${escapeHtml(product.color || product.name)}"
      style="--dot-color: ${dotColor}; background-color: ${dotColor}; border-color: #000000;"
      aria-label="${escapeHtml(product.color || product.name)}">
    </button>
  `;
}

function groupPageProducts(products) {
  const map = new Map();
  for (const product of products) {
    const key = product.grupo_variante || product.id;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(product);
  }
  return [...map.values()];
}

function removeDenseCatalogPages(products) {
  const byPage = new Map();
  for (const product of products) {
    const key = pageKey(product);
    if (!byPage.has(key)) byPage.set(key, []);
    byPage.get(key).push(product);
  }
  const blockedPages = new Set();
  byPage.forEach((items, key) => {
    const declaredMax = Math.max(...items.map((item) => Number(item.productos_en_misma_pagina || 0)));
    const listedCodes = new Set();
    items.forEach((item) => {
      String(item.codigos_misma_pagina || "")
        .split(",")
        .map((code) => code.trim())
        .filter(Boolean)
        .forEach((code) => listedCodes.add(code));
    });
    if (declaredMax >= 6 || listedCodes.size >= 6 || items.length >= 6) blockedPages.add(key);
  });
  return products.filter((product) => !blockedPages.has(pageKey(product)));
}

function uniqueColorProducts(products) {
  const seen = new Set();
  const unique = [];
  for (const product of products) {
    const colorKey = normalizeColorName(product.color || product.name);
    if (seen.has(colorKey)) continue;
    seen.add(colorKey);
    unique.push(product);
  }
  return unique.length ? unique : products;
}

function normalizeColorName(value) {
  return fixText(value).toLowerCase().replace(/\s+/g, " ").trim();
}

function chunkGroups(groups, size) {
  const chunks = [];
  for (let index = 0; index < groups.length; index += size) {
    chunks.push(groups.slice(index, index + size));
  }
  return chunks;
}

function pageGroupPage(groups) {
  return `
    <div class="page-group-page">
      ${groups.map((group) => pageProductBlock(group)).join("")}
    </div>
  `;
}

function pageProductBlock(products) {
  const displayProducts = uniqueColorProducts(products);
  return `
    <div class="page-product-block" data-card-variants='${escapeAttr(JSON.stringify(displayProducts.map((product) => variantPayload(product))))}'>
      <div class="card-open" role="button" tabindex="0" data-product="${displayProducts[0].id}">
        ${displayProducts.length > 1 ? variantInfo(displayProducts, 0) : productInfo(displayProducts[0])}
      </div>
    </div>
  `;
}

function variantPayload(product) {
  return {
    id: product.id,
    code: product.code,
    name: displayProductName(product, true),
    color: product.color || "",
    price: money(product.price_boleta),
    image: assetUrl(product.image_url),
    category: categoryLabels[product.category] || product.category,
    sizes: sizeRange(product),
    dot: colorValue(product.color || product.name)
  };
}

function displayProductName(product, useBaseName) {
  if (!useBaseName) return product.name;
  return product.modelo_base || stripColorFromName(product.name, product.color);
}

function stripColorFromName(name, color) {
  const cleanName = fixText(name);
  const cleanColor = fixText(color);
  if (!cleanColor) return cleanName;
  const pattern = new RegExp(`\\s+${escapeRegExp(cleanColor)}$`, "i");
  return cleanName.replace(pattern, "").trim();
}

function escapeRegExp(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function selectCardVariant(button) {
  const container = button.closest("[data-card-variants]");
  if (!container) return;
  const variants = JSON.parse(container.dataset.cardVariants || "[]");
  const selected = variants.find((item) => item.id === button.dataset.product);
  if (!selected) return;
  const card = button.closest(".product-card");
  const image = card?.querySelector(".product-image");
  const opener = container.querySelector(".card-open");
  if (image) {
    image.src = selected.image;
    image.alt = selected.name;
  }
  if (opener) opener.dataset.product = selected.id;
  container.querySelector(".product-code").textContent = selected.code;
  container.querySelector(".product-name").textContent = selected.name;
  container.querySelector(".product-price").textContent = selected.price;
  const colorName = container.querySelector(".color-name");
  if (colorName) colorName.textContent = selected.color || "Color";
  const meta = container.querySelectorAll(".product-meta span");
  if (meta[0]) meta[0].textContent = selected.category;
  if (meta[1]) meta[1].textContent = selected.sizes;
  container.querySelectorAll(".color-dot").forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.product === selected.id);
  });
}

function slidePageGroup(button) {
  const panel = button.closest(".page-group-panel");
  const track = panel?.querySelector(".page-group-track");
  if (!track) return;
  const totalPages = track.children.length;
  const maxIndex = Math.max(0, totalPages - 1);
  const current = Number(track.dataset.pageIndex || 0);
  const next = current >= maxIndex ? 0 : current + 1;
  track.dataset.pageIndex = String(next);
  track.style.setProperty("--page-index", next);
}

function sizeRange(product) {
  return hasSizes(product) ? `Tallas ${product.sizes[0]}-${product.sizes[product.sizes.length - 1]}` : "";
}

function colorValue(value) {
  const color = String(value || "").toLowerCase();
  if (color.includes("negro")) return "#1f1f1f";
  if (color.includes("chocolate")) return "#4a2f24";
  if (color.includes("marr")) return "#8a5a38";
  if (color.includes("oscuro")) return "#5b3426";
  if (color.includes("cafe") || color.includes("cafÃ©")) return "#6f4b34";
  if (color.includes("camel")) return "#b9824a";
  if (color.includes("tan")) return "#b9824a";
  if (color.includes("cognac")) return "#9a5b28";
  if (color.includes("taupe")) return "#8b7b6e";
  if (color.includes("beige") || color.includes("nude") || color.includes("arena")) return "#d8bd98";
  if (color.includes("hueso") || color.includes("crema") || color.includes("marfil")) return "#ede1c8";
  if (color.includes("blanco") || color.includes("white") || color.includes("off white")) return "#f7f7f2";
  if (color.includes("humo")) return "#d9d5cc";
  if (color.includes("navy")) return "#1f3557";
  if (color.includes("burgundy") || color.includes("vino")) return "#6b1f2a";
  if (color.includes("azul")) return "#376aa6";
  if (color.includes("gris")) return "#909090";
  if (color.includes("plata") || color.includes("silver")) return "#c8c8c8";
  if (color.includes("dorado") || color.includes("oro") || color.includes("gold")) return "#c8a13a";
  if (color.includes("rosa") || color.includes("rosado")) return "#d9a0ad";
  if (color.includes("lila") || color.includes("morado")) return "#8b6aa7";
  if (color.includes("rojo")) return "#c6202d";
  if (color.includes("verde")) return "#45734d";
  if (color.includes("animal") || color.includes("pit")) return "#9a7a5a";
  return "#9c8f7a";
}

function openProduct(id) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return;
  state.selected = product;
  clickZoomLocked = false;
  setZoom(1);
  els.dialogImage.src = assetUrl(product.image_url);
  els.dialogImage.alt = product.name;
  els.dialogCode.textContent = product.code;
  els.dialogName.textContent = product.name;
    els.dialogMeta.textContent = `${categoryLabels[product.category]} Â· ${product.subcategory || "Catalogo"}`;
  const showDescription = state.settings?.productDescriptions?.enabled === true;
  els.dialogDescription.hidden = !showDescription;
  els.dialogDescription.textContent = showDescription ? product.description || buildDescription(product) : "";
  els.dialogPrice.textContent = money(product.price_boleta);
  const sizes = hasSizes(product) ? product.sizes : [];
  state.selectedSize = sizes.length ? String(sizes[0]) : "";
  setDialogQty(1);
  renderSizeOptions(sizes);
  els.productDialog.showModal();
}

function renderSizeOptions(sizes) {
  const optionGroup = els.dialogSizeOptions.closest(".option-group");
  if (optionGroup) optionGroup.hidden = !sizes.length;
  if (!sizes.length) {
    els.dialogSizeOptions.innerHTML = "";
    return;
  }
  els.dialogSizeOptions.innerHTML = sizes.map((size) => {
    const value = String(size);
    return `<button class="size-option${value === state.selectedSize ? " is-selected" : ""}" type="button" data-size="${value}">${value}</button>`;
  }).join("");
  els.dialogSizeOptions.querySelectorAll("[data-size]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedSize = button.dataset.size;
      renderSizeOptions(sizes);
    });
  });
}

function setDialogQty(value) {
  state.selectedQty = Math.max(1, Number(value) || 1);
  els.dialogQty.textContent = state.selectedQty;
  els.qtyMinus.disabled = state.selectedQty <= 1;
}

function setZoom(value) {
  zoomLevel = Math.min(3, Math.max(0.75, value));
  els.dialogImage.style.width = `${zoomLevel * 100}%`;
  els.zoomViewport.classList.toggle("is-zoomed", zoomLevel > 1);
  if (zoomLevel === 1) {
    els.zoomViewport.scrollLeft = 0;
    els.zoomViewport.scrollTop = 0;
  }
}

function panZoomedImage(event) {
  if (zoomLevel <= 1) return;
  const rect = els.zoomViewport.getBoundingClientRect();
  const xRatio = (event.clientX - rect.left) / rect.width;
  const yRatio = (event.clientY - rect.top) / rect.height;
  const maxLeft = els.zoomViewport.scrollWidth - els.zoomViewport.clientWidth;
  const maxTop = els.zoomViewport.scrollHeight - els.zoomViewport.clientHeight;
  els.zoomViewport.scrollLeft = maxLeft * Math.min(1, Math.max(0, xRatio));
  els.zoomViewport.scrollTop = maxTop * Math.min(1, Math.max(0, yRatio));
}

function buildDescription(product) {
  const specs = product.specs || [];
  const material = specs.find((item) => /CAPELLADA|EXTERIOR/i.test(item));
  const horma = specs.find((item) => /HORMA/i.test(item));
  const sizes = product.sizes?.length ? `Tallas ${product.sizes[0]} al ${product.sizes[product.sizes.length - 1]}.` : "";
  return [material, horma, sizes].filter(Boolean).join(" ");
}

function addSelectedToCart() {
  if (!state.selected) return;
  const product = state.selected;
  const size = hasSizes(product) ? state.selectedSize : "";
  const quantity = state.selectedQty;
  const key = `${product.id}-${size}`;
  const existing = state.cart.find((item) => item.key === key);
  if (existing) existing.quantity += quantity;
  else state.cart.push({ key, product, size, quantity });
  els.productDialog.close();
  renderCart();
  openCart();
}

function renderCart() {
  const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cartTotal();
  els.cartCount.textContent = totalItems;
  els.cartItemsCount.textContent = `${totalItems} producto${totalItems === 1 ? "" : "s"}`;
  els.cartTotal.textContent = money(total);
  if (els.cartProfit) els.cartProfit.textContent = "";
  if (els.bonusNotice) els.bonusNotice.textContent = "";
  if (els.cartPointsNotice) els.cartPointsNotice.textContent = pointsNotice(total);
  els.cartItems.innerHTML = state.cart.length ? state.cart.map(cartItem).join("") : `<p class="empty-cart">Tu carrito estÃ¡ vacÃ­o.</p>`;
  els.cartItems.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      state.cart = state.cart.filter((item) => item.key !== button.dataset.remove);
      renderCart();
    });
  });
}

function cartItem(item) {
  const sizeText = item.size ? ` Â· Talla ${item.size}` : "";
  return `
    <div class="cart-item">
      <img src="${assetUrl(item.product.image_url)}" alt="${escapeHtml(item.product.name)}">
      <div>
        <strong>${escapeHtml(item.product.name)}</strong>
        <span>${item.product.code}${sizeText} Â· Cant. ${item.quantity}</span>
        <span>${money(item.product.price_boleta)} c/u</span>
      </div>
      <button type="button" data-remove="${item.key}" aria-label="Quitar producto">Ã—</button>
    </div>
  `;
}

function openCart() {
  renderCart();
  els.cartDrawer.classList.add("is-open");
  els.cartDrawer.setAttribute("aria-hidden", "false");
  els.openCart.hidden = true;
}

function closeCart() {
  els.cartDrawer.classList.remove("is-open");
  els.cartDrawer.setAttribute("aria-hidden", "true");
  els.openCart.hidden = false;
}

function sendToWhatsApp() {
  if (!state.cart.length) return;
  const whatsappNumber = String(state.settings?.whatsappNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, "");
  const itemLines = state.cart.map((item, index) => {
    const sizeLine = item.size ? `Talla: ${item.size}` : "Talla: No aplica";
    const categoryLine = categoryLabels[item.product.category] ? `CatÃ¡logo: ${categoryLabels[item.product.category]}` : "";
    return [
      `${index + 1}. ${item.product.name}`,
      `CÃ³digo: ${item.product.code}`,
      categoryLine,
      sizeLine,
      `Cantidad: ${item.quantity}`,
      `Precio unitario: ${money(item.product.price_boleta)}`
    ].filter(Boolean).join("\n");
  });
  const lines = [
    "Hola, quiero hacer un pedido de CalzaYa.",
    "",
    ...itemLines,
    "",
    `Total del pedido: ${money(cartTotal())}`
  ];
  const text = encodeURIComponent(lines.join("\n\n"));
  const url = whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, "_blank", "noopener");
}

function clearFilters() {
  state.search = "";
  state.size = "";
  state.leatherOnly = false;
  state.maxPrice = "";
  state.sort = "featured";
  els.searchInput.value = "";
  els.sizeSelect.value = "";
  els.leatherOnly.checked = false;
  els.maxPrice.value = "";
  els.sortSelectMobile.value = "featured";
  applyFilters();
}

function openFilters() {
  els.sideFilters.classList.add("is-open");
  els.filterBackdrop.classList.add("is-open");
}

function closeFilters() {
  els.sideFilters.classList.remove("is-open");
  els.filterBackdrop.classList.remove("is-open");
}

function cartTotal() {
  return state.cart.reduce((sum, item) => sum + Number(item.product.price_boleta || 0) * item.quantity, 0);
}

function pointsNotice(productTotal) {
  if (!productTotal) return "Acumula CalzaPuntos con tus compras.";
  const points = Math.floor(productTotal / 100) * 5;
  const nextThreshold = (Math.floor(productTotal / 100) + 1) * 100;
  const missing = Math.max(0, nextThreshold - productTotal);
  if (points > 0) return `Con este pedido acumulas ${points} CalzaPuntos.`;
  return `Te faltan ${money(missing)} en productos para desbloquear 5 CalzaPuntos.`;
}

function cartProfit() {
  return state.cart.reduce((sum, item) => sum + Number(item.product.estimated_profit || 0) * item.quantity, 0);
}

function hasPromo(product, tag) {
  return (product.promo_tags || []).includes(tag);
}

function primaryPromo(product) {
  const tags = product.promo_tags || [];
  if (tags.includes("imbatible")) return "Imbatible";
  if (tags.includes("best_seller")) return "Best Seller";
  if (tags.includes("new_in")) return "New In";
  if (tags.includes("ultimas_tallas")) return "Ãšltimas tallas";
  if (tags.includes("stock_limitado")) return "Stock limitado";
  return "";
}

function money(value) {
  return MONEY.format(Number(value || 0));
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}


