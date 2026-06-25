const CALZAYA_CONFIG = window.CALZAYA_CONFIG || {};
const API_BASE_URL = String(CALZAYA_CONFIG.apiBaseUrl || "").replace(/\/$/, "");
const API_URL = apiUrl("/api/bata/products");
const SETTINGS_URL = apiUrl("/api/bata/settings");
const UPLOAD_URL = apiUrl("/api/bata/upload");
const ADMIN_SESSION_URL = apiUrl("/api/admin/session");
const ADMIN_LOGIN_URL = apiUrl("/api/admin/login");
const ADMIN_LOGOUT_URL = apiUrl("/api/admin/logout");

function apiUrl(path) {
  return `${API_BASE_URL}${path}`;
}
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
const themeFields = [
  "primaryColor",
  "accentColor",
  "pageBackgroundColor",
  "headerBackgroundColor",
  "productCardBackgroundColor",
  "priceColor",
  "primaryButtonColor",
  "primaryButtonTextColor",
  "textColor",
  "promoTagColor",
  "promoTagTextColor",
  "marqueeBackgroundColor",
  "marqueeTextColor",
  "filterBackgroundColor",
  "addToCartButtonColor",
  "whatsappButtonColor",
  "carouselIndicatorColor",
  "normalCardBackgroundColor",
  "normalCardBackgroundImage",
  "variantCardBackgroundColor",
  "variantCardBackgroundImage",
  "pageGroupCardBackgroundColor",
  "pageGroupCardBackgroundImage",
  "leatherCardBackgroundColor",
  "leatherCardBackgroundImage",
  "productNameFont",
  "productCodeFont",
  "productPriceFont"
];
const state = {
  products: [],
  settings: null,
  offerSlides: [],
  selectedId: null,
  search: "",
  category: "",
  eventsBound: false
};

const fields = [
  "productId",
  "name",
  "code",
  "category",
  "subcategory",
  "price_boleta",
  "price_before",
  "margin_rate",
  "sizes",
  "material_tags",
  "promo_tags",
  "image_url",
  "specs",
  "description",
  "hidden"
];

const els = Object.fromEntries(fields.map((id) => [id, document.querySelector(`#${id}`)]));
els.searchAdmin = document.querySelector("#searchAdmin");
els.categoryFilter = document.querySelector("#categoryFilter");
els.newProduct = document.querySelector("#newProduct");
els.adminProducts = document.querySelector("#adminProducts");
els.productForm = document.querySelector("#productForm");
els.deleteProduct = document.querySelector("#deleteProduct");
els.statusText = document.querySelector("#statusText");
els.editorMode = document.querySelector("#editorMode");
els.editorTitle = document.querySelector("#editorTitle");
els.settingBrandName = document.querySelector("#settingBrandName");
els.settingTagline = document.querySelector("#settingTagline");
els.settingLogoUrl = document.querySelector("#settingLogoUrl");
els.settingWhatsappNumber = document.querySelector("#settingWhatsappNumber");
els.settingPublicCatalogUrl = document.querySelector("#settingPublicCatalogUrl");
els.settingPreviewImageUrl = document.querySelector("#settingPreviewImageUrl");
els.settingBrandDisplayMode = document.querySelector("#settingBrandDisplayMode");
els.settingDescriptionsEnabled = document.querySelector("#settingDescriptionsEnabled");
els.logoImageInput = document.querySelector("#logoImageInput");
els.previewImageInput = document.querySelector("#previewImageInput");
els.uploadLogo = document.querySelector("#uploadLogo");
els.uploadPreviewImage = document.querySelector("#uploadPreviewImage");
els.cardBackgroundInput = document.querySelector("#cardBackgroundInput");
themeFields.forEach((field) => {
  const id = `setting${field.charAt(0).toUpperCase()}${field.slice(1)}`;
  els[id] = document.querySelector(`#${id}`);
});
els.settingMarqueeEnabled = document.querySelector("#settingMarqueeEnabled");
els.settingMarqueeItems = document.querySelector("#settingMarqueeItems");
els.settingOffersEnabled = document.querySelector("#settingOffersEnabled");
els.settingOfferSpeed = document.querySelector("#settingOfferSpeed");
els.offerSlidesList = document.querySelector("#offerSlidesList");
els.addOfferSlide = document.querySelector("#addOfferSlide");
els.offerImageInput = document.querySelector("#offerImageInput");
els.saveSettings = document.querySelector("#saveSettings");
els.saveAppearance = document.querySelector("#saveAppearance");
els.adminLayout = document.querySelector(".admin-layout");
els.collapseAdminNav = document.querySelector("#collapseAdminNav");
els.adminTabs = document.querySelectorAll("[data-admin-tab]");
els.adminPanels = document.querySelectorAll(".admin-tab");
els.adminLoginForm = document.querySelector("#adminLoginForm");
els.adminUser = document.querySelector("#adminUser");
els.adminPassword = document.querySelector("#adminPassword");
els.adminLoginError = document.querySelector("#adminLoginError");
els.logoutAdmin = document.querySelector("#logoutAdmin");

init();

async function init() {
  bindAuthEvents();
  const session = await getAdminSession();
  if (!session.authenticated) {
    lockAdmin();
    return;
  }
  await enterAdmin();
}

function bindAuthEvents() {
  els.adminLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const user = els.adminUser.value.trim();
    const password = els.adminPassword.value;
    const response = await fetch(ADMIN_LOGIN_URL, {
      method: "POST",
      headers: {
        "X-Admin-User": user,
        "X-Admin-Password": password
      }
    });
    if (!response.ok) {
      els.adminLoginError.textContent = "Usuario o contrasena incorrectos.";
      els.adminPassword.value = "";
      els.adminPassword.focus();
      return;
    }
    els.adminLoginError.textContent = "";
    await enterAdmin();
  });
  els.logoutAdmin.addEventListener("click", async () => {
    await fetch(ADMIN_LOGOUT_URL, { method: "POST" });
    lockAdmin();
    els.adminPassword.value = "";
    els.adminUser.focus();
  });
}

async function getAdminSession() {
  try {
    const response = await fetch(ADMIN_SESSION_URL);
    if (!response.ok) return { authenticated: false };
    return response.json();
  } catch {
    return { authenticated: false };
  }
}

async function enterAdmin() {
  unlockAdmin();
  bindEvents();
  await loadSettings();
  await loadProducts();
}

function lockAdmin() {
  document.body.classList.add("admin-locked");
  document.body.classList.remove("admin-unlocked");
}

function unlockAdmin() {
  document.body.classList.remove("admin-locked");
  document.body.classList.add("admin-unlocked");
}

function bindEvents() {
  if (state.eventsBound) return;
  state.eventsBound = true;
  els.adminTabs.forEach((button) => {
    button.addEventListener("click", () => showAdminTab(button.dataset.adminTab));
  });
  els.collapseAdminNav.addEventListener("click", () => {
    const collapsed = els.adminLayout.classList.toggle("nav-collapsed");
    els.collapseAdminNav.textContent = collapsed ? "Abrir panel" : "Contraer panel";
  });
  els.searchAdmin.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    renderProducts();
  });
  els.categoryFilter.addEventListener("change", (event) => {
    state.category = event.target.value;
    renderProducts();
  });
  els.saveSettings.addEventListener("click", saveSettings);
  els.saveAppearance.addEventListener("click", saveSettings);
  els.uploadLogo.addEventListener("click", () => els.logoImageInput.click());
  els.logoImageInput.addEventListener("change", uploadLogoImage);
  els.uploadPreviewImage.addEventListener("click", () => els.previewImageInput.click());
  els.previewImageInput.addEventListener("change", uploadPreviewImage);
  document.querySelectorAll("[data-upload-card-bg]").forEach((button) => {
    button.addEventListener("click", () => {
      els.cardBackgroundInput.dataset.target = button.dataset.uploadCardBg;
      els.cardBackgroundInput.click();
    });
  });
  els.cardBackgroundInput.addEventListener("change", uploadCardBackgroundImage);
  els.addOfferSlide.addEventListener("click", () => els.offerImageInput.click());
  els.offerImageInput.addEventListener("change", uploadOfferImage);
  els.newProduct.addEventListener("click", newProduct);
  els.productForm.addEventListener("submit", saveProduct);
  els.deleteProduct.addEventListener("click", deleteProduct);
}

function showAdminTab(tab) {
  els.adminTabs.forEach((button) => button.classList.toggle("is-active", button.dataset.adminTab === tab));
  els.adminPanels.forEach((panel) => panel.classList.toggle("is-active", panel.id === `tab-${tab}`));
}

async function loadSettings() {
  const response = await fetch(SETTINGS_URL);
  state.settings = await response.json();
  els.settingBrandName.value = state.settings.brandName || "CalzaYa";
  els.settingTagline.value = state.settings.tagline || "Del catÃ¡logo, a tus pies.";
  els.settingLogoUrl.value = state.settings.logoUrl || "";
  els.settingWhatsappNumber.value = state.settings.whatsappNumber || "51946390325";
  els.settingPublicCatalogUrl.value = state.settings.publicCatalogUrl || "";
  els.settingPreviewImageUrl.value = state.settings.previewImageUrl || "data/bata/page-images/damas-p001.jpg";
  els.settingBrandDisplayMode.value = normalizeBrandDisplayMode(state.settings.brandDisplayMode);
  els.settingDescriptionsEnabled.checked = Boolean(state.settings.productDescriptions?.enabled);
  loadThemeFields(state.settings.theme || {});
  els.settingMarqueeEnabled.checked = Boolean(state.settings.marquee?.enabled);
  els.settingMarqueeItems.value = (state.settings.marquee?.items || []).join("\n");
  els.settingOffersEnabled.checked = Boolean(state.settings.offers?.enabled);
  els.settingOfferSpeed.value = state.settings.offers?.speedSeconds || 5;
  state.offerSlides = [...(state.settings.offers?.slides || [])];
  renderOfferSlides();
}

async function saveSettings() {
  const payload = {
    brandName: els.settingBrandName.value,
    tagline: els.settingTagline.value,
    logoUrl: els.settingLogoUrl.value,
    whatsappNumber: els.settingWhatsappNumber.value,
    publicCatalogUrl: els.settingPublicCatalogUrl.value,
    previewImageUrl: els.settingPreviewImageUrl.value,
    brandDisplayMode: els.settingBrandDisplayMode.value,
    productDescriptions: {
      enabled: els.settingDescriptionsEnabled.checked
    },
    theme: collectThemeFields(),
    marquee: {
      enabled: els.settingMarqueeEnabled.checked,
      items: els.settingMarqueeItems.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
    },
    offers: {
      enabled: els.settingOffersEnabled.checked,
      speedSeconds: Number(els.settingOfferSpeed.value || 5),
      slides: collectOfferSlides()
    }
  };
  const response = await fetch(SETTINGS_URL, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    setStatus("No se pudo guardar apariencia.");
    return;
  }
  setStatus("Apariencia guardada.");
  await loadSettings();
}

function loadThemeFields(theme) {
  const values = { ...DEFAULT_THEME, ...theme };
  themeFields.forEach((field) => {
    const id = `setting${field.charAt(0).toUpperCase()}${field.slice(1)}`;
    if (els[id]) els[id].value = values[field];
  });
}

function collectThemeFields() {
  return Object.fromEntries(themeFields.map((field) => {
    const id = `setting${field.charAt(0).toUpperCase()}${field.slice(1)}`;
    return [field, els[id]?.value || DEFAULT_THEME[field]];
  }));
}

function normalizeBrandDisplayMode(value) {
  if (value === "image_only" || value === "logo_only") return "logo_only";
  if (value === "name_only") return "name_only";
  return "logo_name";
}

function renderOfferSlides() {
  els.offerSlidesList.innerHTML = state.offerSlides.length ? state.offerSlides.map((slide, index) => `
    <div class="offer-slide-row" data-offer-row="${index}">
      <img src="${escapeHtml(slide.imageUrl)}" alt="">
      <div>
        <input data-offer-field="imageUrl" value="${escapeHtml(slide.imageUrl || "")}" placeholder="Ruta imagen">
        <select data-offer-field="targetCategory" aria-label="CategorÃ­a destino">
          <option value=""${!slide.targetCategory ? " selected" : ""}>Sin filtro</option>
          <option value="damas"${slide.targetCategory === "damas" ? " selected" : ""}>Damas</option>
          <option value="caballeros"${slide.targetCategory === "caballeros" ? " selected" : ""}>Caballeros</option>
          <option value="summer"${slide.targetCategory === "summer" ? " selected" : ""}>Summer</option>
        </select>
      </div>
      <div class="offer-slide-actions">
        <button type="button" data-move-offer="${index}" data-direction="-1" ${index === 0 ? "disabled" : ""}>Subir</button>
        <button type="button" data-move-offer="${index}" data-direction="1" ${index === state.offerSlides.length - 1 ? "disabled" : ""}>Bajar</button>
        <button type="button" data-remove-offer="${index}">Eliminar</button>
      </div>
    </div>
  `).join("") : `<p class="status">AÃºn no hay imÃ¡genes en el carrusel.</p>`;

  els.offerSlidesList.querySelectorAll("[data-move-offer]").forEach((button) => {
    button.addEventListener("click", () => {
      const from = Number(button.dataset.moveOffer);
      const to = from + Number(button.dataset.direction);
      if (to < 0 || to >= state.offerSlides.length) return;
      const [slide] = state.offerSlides.splice(from, 1);
      state.offerSlides.splice(to, 0, slide);
      renderOfferSlides();
    });
  });

  els.offerSlidesList.querySelectorAll("[data-remove-offer]").forEach((button) => {
    button.addEventListener("click", () => {
      state.offerSlides.splice(Number(button.dataset.removeOffer), 1);
      renderOfferSlides();
    });
  });
}

function collectOfferSlides() {
  return [...els.offerSlidesList.querySelectorAll("[data-offer-row]")].map((row) => {
    const slide = {};
    row.querySelectorAll("[data-offer-field]").forEach((field) => {
      slide[field.dataset.offerField] = field.value.trim();
    });
    return slide;
  }).filter((slide) => slide.imageUrl);
}

async function uploadOfferImage(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const uploaded = await uploadImage(file);
  state.offerSlides.push({ imageUrl: uploaded.url, targetCategory: "" });
  renderOfferSlides();
}

async function uploadLogoImage(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const uploaded = await uploadImage(file);
  els.settingLogoUrl.value = uploaded.url;
  setStatus("Logo subido. Guarda apariencia para aplicarlo.");
}

async function uploadPreviewImage(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const uploaded = await uploadImage(file);
  els.settingPreviewImageUrl.value = uploaded.url;
  setStatus("Imagen preview subida. Guarda apariencia para aplicarla al compartir.");
}

async function uploadCardBackgroundImage(event) {
  const file = event.target.files?.[0];
  const target = event.target.dataset.target;
  event.target.value = "";
  if (!file || !target) return;
  const uploaded = await uploadImage(file);
  if (els[target]) els[target].value = uploaded.url;
  setStatus("Imagen de fondo subida. Guarda apariencia para aplicarla.");
}

async function uploadImage(file) {
  const dataUrl = await fileToDataUrl(file);
  const response = await fetch(UPLOAD_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: file.name, dataUrl })
  });
  if (!response.ok) throw new Error("No se pudo subir la imagen.");
  return response.json();
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function loadProducts() {
  const response = await fetch(API_URL);
  state.products = await response.json();
  renderProducts();
  if (state.products.length && !state.selectedId) selectProduct(state.products[0].id);
}

function renderProducts() {
  const products = state.products.filter((product) => {
    const text = `${product.name} ${product.code} ${product.category}`.toLowerCase();
    return text.includes(state.search) && (!state.category || product.category === state.category);
  });
  els.adminProducts.innerHTML = products.map((product) => `
    <button class="product-row${product.id === state.selectedId ? " is-active" : ""}${product.hidden ? " is-hidden" : ""}" type="button" data-id="${product.id}">
      <img src="${product.image_url}" alt="">
      <span>
        <strong>${escapeHtml(product.name)}</strong>
        <small>${product.code} Â· ${product.category}${product.hidden ? " Â· oculto" : ""}</small>
      </span>
    </button>
  `).join("");
  els.adminProducts.querySelectorAll("[data-id]").forEach((button) => {
    button.addEventListener("click", () => selectProduct(button.dataset.id));
  });
}

function selectProduct(id) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return;
  state.selectedId = id;
  els.editorMode.textContent = "Editando";
  els.editorTitle.textContent = product.name;
  els.productId.value = product.id;
  els.name.value = product.name || "";
  els.code.value = product.code || "";
  els.category.value = product.category || "damas";
  els.subcategory.value = product.subcategory || "";
  els.price_boleta.value = product.price_boleta ?? "";
  els.price_before.value = product.price_before ?? "";
  els.margin_rate.value = product.margin_rate ?? "";
  els.sizes.value = (product.sizes || []).join(", ");
  els.material_tags.value = (product.material_tags || []).join(", ");
  els.promo_tags.value = (product.promo_tags || []).join(", ");
  els.image_url.value = product.image_url || "";
  els.specs.value = (product.specs || []).join("\n");
  els.description.value = product.description || "";
  els.hidden.checked = Boolean(product.hidden);
  renderProducts();
}

function newProduct() {
  state.selectedId = null;
  els.productForm.reset();
  els.editorMode.textContent = "Creando";
  els.editorTitle.textContent = "Producto nuevo";
  els.productId.value = "";
  els.category.value = "damas";
  els.margin_rate.value = "0.30";
  els.image_url.value = "data/bata/page-images/damas-p006.jpg";
  renderProducts();
}

async function saveProduct(event) {
  event.preventDefault();
  const payload = formPayload();
  const id = els.productId.value;
  const response = await fetch(id ? `${API_URL}/${encodeURIComponent(id)}` : API_URL, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    setStatus("No se pudo guardar.");
    return;
  }
  const saved = await response.json();
  setStatus("Guardado.");
  await loadProducts();
  selectProduct(saved.id);
}

async function deleteProduct() {
  const id = els.productId.value;
  if (!id) return;
  if (!confirm("Â¿Eliminar este producto del catÃ¡logo editable?")) return;
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) {
    setStatus("No se pudo eliminar.");
    return;
  }
  setStatus("Eliminado.");
  state.selectedId = null;
  await loadProducts();
}

function formPayload() {
  return {
    id: els.productId.value || undefined,
    name: els.name.value,
    code: els.code.value,
    category: els.category.value,
    subcategory: els.subcategory.value,
    price_boleta: Number(els.price_boleta.value || 0),
    price_before: els.price_before.value ? Number(els.price_before.value) : null,
    margin_rate: Number(els.margin_rate.value || 0),
    sizes: els.sizes.value,
    material_tags: els.material_tags.value,
    promo_tags: els.promo_tags.value,
    image_url: els.image_url.value,
    specs: els.specs.value,
    description: els.description.value,
    hidden: els.hidden.checked
  };
}

function setStatus(message) {
  els.statusText.textContent = message;
  setTimeout(() => {
    if (els.statusText.textContent === message) els.statusText.textContent = "";
  }, 2500);
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}





