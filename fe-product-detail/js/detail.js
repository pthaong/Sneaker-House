
/* Sneaker House - Product Detail | fe-product-detail/js/detail.js */
(() => {
  "use strict";

  const config = window.SNEAKER_DETAIL_CONFIG || window.PRODUCT_DETAIL_CONFIG || {};
  const API = String(config.apiBaseUrl || "http://localhost:8080/api").replace(/\/+$/, "");
  const DETAIL_PATH = String(config.productDetailPath || "/product-details").replace(/\/+$/, "");
  const STORAGE_KEY = "sneakerhouse.recentProducts.v1";
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const productId = Number(new URLSearchParams(location.search).get("id"));

  const state = { product: null, color: "", size: "", quantity: 1, images: [], photos: [], photoIndex: 0 };
  const asArray = (value) => Array.isArray(value) ? value : [];
  const clean = (value) => String(value ?? "").trim();
  const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
  const money = (value) => new Intl.NumberFormat("vi-VN", {
    style: "currency", currency: "VND", maximumFractionDigits: 0
  }).format(Number(value) || 0);
  const setText = (selector, value) => {
    const element = $(selector);
    if (element) element.textContent = String(value ?? "");
  };
  const setVisible = (selector, visible) => {
    const element = $(selector);
    if (element) element.hidden = !visible;
  };
  const unique = (items) => [...new Set(items.map(clean).filter(Boolean))];

  function imageURL(raw) {
    if (typeof raw !== "string") return "";
    const path = raw.trim().replace(/\\/g, "/");
    if (!path || path.startsWith("//")) return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return "";
    if (path.startsWith("/fe-home/") || path.startsWith("/fe-product-detail/")) {
      return location.origin + path;
    }
    if (path.startsWith("./") || path.startsWith("../")) {
      return new URL(path, location.href).href;
    }
    if (path.startsWith("fe-home/")) {
      return new URL("../" + path, location.href).href;
    }
    if (path.startsWith("/")) return new URL(path, API).href;
    return new URL(path, API + "/").href;
  }

  async function getJSON(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        credentials: "include",
        signal: controller.signal
      });
      if (!response.ok) {
        throw new Error(response.status === 404
          ? "Không tìm thấy sản phẩm."
          : `API trả về HTTP ${response.status}.`);
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  const icons = {
    truck: '<path d="M3 6h11v11H3zM14 10h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6m-3-3h6"/>',
    photo: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowDown: '<path d="M12 4v16m-6-6 6 6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cart: '<path d="M3 3h2l2.5 12h11L21 7H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/>',
    package: '<path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v10"/>',
    headset: '<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 14h4v6H6a2 2 0 0 1-2-2v-4Zm16 0h-4v6h2a2 2 0 0 0 2-2v-4Z"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>'
  };
  function icon(name) {
    return `<svg class="pd-icon" viewBox="0 0 24 24" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${icons[name] || icons.photo}</svg>`;
  }
  function initIcons() {
    $$('i[data-icon]').forEach((element) => {
      element.outerHTML = icon(element.dataset.icon);
    });
  }

  function getImages(product) {
    const details = asArray(product.imageDetails).map((item) => ({
      url: imageURL(item?.imageUrl),
      color: clean(item?.color),
      order: Number(item?.sortOrder) || 0,
      primary: item?.primaryImage === true
    })).filter((item) => item.url);
    if (!details.length) {
      const fallback = asArray(product.images);
      if (!fallback.length && product.imageUrl) fallback.push(product.imageUrl);
      fallback.forEach((url, index) => {
        const resolved = imageURL(url);
        if (resolved) details.push({ url: resolved, color: "", order: index, primary: index === 0 });
      });
    }
    const found = new Set();
    return details.filter((item) => {
      const key = `${item.color}|${item.url}`;
      if (found.has(key)) return false;
      found.add(key);
      return true;
    }).sort((a, b) => Number(b.primary) - Number(a.primary) || a.order - b.order);
  }

  function photosForColor() {
    const specific = state.images.filter((item) => item.color && same(item.color, state.color));
    const common = state.images.filter((item) => !item.color);
    const chosen = specific.length ? [...specific, ...common] : common;
    const seen = new Set();
    return chosen.filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });
  }

  function renderGallery() {
    const grid = $('[data-gallery-grid]');
    if (!grid) return;
    grid.replaceChildren();
    state.photos = photosForColor();

    state.photos.forEach((photo, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pd-gallery__tile";
      button.setAttribute("aria-label", `Phóng to ảnh số ${index + 1}`);
      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = `${state.product.name}, ảnh ${index + 1}`;
      img.loading = index < 2 ? "eager" : "lazy";
      img.addEventListener("error", () => {
        button.disabled = true;
        button.classList.add("pd-gallery__tile--placeholder");
        button.replaceChildren(document.createTextNode("Không tải được ảnh."));
      });
      const zoom = document.createElement("span");
      zoom.className = "pd-gallery__magnify";
      zoom.innerHTML = icon("zoom");
      button.append(img, zoom);
      button.addEventListener("click", () => openPhoto(index));
      grid.append(button);
    });

    for (let i = state.photos.length; i < 2; i++) {
      const div = document.createElement("div");
      div.className = "pd-gallery__tile pd-gallery__tile--pending";
      div.innerHTML = `<div class="pd-gallery__pending-body">${icon("photo")}<span>Đang cập nhật góc chụp khác</span></div>`;
      grid.append(div);
    }
    setVisible('[data-gallery-note]', state.photos.length < 2);
  }

  function getColors() {
    return unique([
      ...asArray(state.product.colors),
      ...asArray(state.product.variants).map((item) => item.color),
      ...state.images.map((item) => item.color)
    ]);
  }
  function getSizes() {
    return unique([
      ...asArray(state.product.sizes),
      ...asArray(state.product.variants).map((item) => item.size)
    ]).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  }
  function getVariant(color, size) {
    return asArray(state.product.variants).find((item) =>
      same(item?.color, color) && same(item?.size, size)
    ) || null;
  }
  function getStock(variant) {
    if (!variant) return null; // Chưa nhập dữ liệu cho màu/size này
    if (variant.active === false) return 0;
    const value = Number(variant.stockQuantity);
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null;
  }

  function renderColors() {
    const root = $('[data-color-options]');
    if (!root) return;
    root.replaceChildren();
    const colors = getColors();
    colors.forEach((color) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pd-color";
      button.title = `Màu ${color}`;
      button.setAttribute("aria-label", `Chọn giày màu ${color}`);
      button.setAttribute("aria-pressed", String(same(state.color, color)));
      const specific = state.images.find((photo) => photo.color && same(photo.color, color));
      const shared = state.images.find((photo) => !photo.color);
      const photo = specific || shared;
      if (photo) {
        const img = document.createElement("img");
        img.src = photo.url;
        img.alt = `Ảnh giày màu ${color}${specific ? "" : " (ảnh dùng chung)"}`;
        img.loading = "lazy";
        img.addEventListener("error", () => {
          const fallback = document.createElement("span");
          fallback.className = "pd-color__fallback";
          fallback.innerHTML = icon("photo");
          img.replaceWith(fallback);
        });
        button.append(img);
      } else {
        const span = document.createElement("span");
        span.className = "pd-color__fallback";
        span.innerHTML = icon("photo");
        button.append(span);
      }
      const label = document.createElement("span");
      label.className = "pd-color__name";
      label.textContent = color;
      button.append(label);
      button.addEventListener("click", () => {
        state.color = color;
        state.size = "";
        state.quantity = 1;
        renderSelections();
      });
      root.append(button);
    });
    setText('[data-selected-color]', state.color || "Chưa chọn");
    const hasSpecific = state.images.some((photo) => photo.color && same(photo.color, state.color));
    const note = $('[data-color-image-note]');
    if (note) {
      note.hidden = !state.color || hasSpecific;
      note.textContent = hasSpecific ? "" : "Admin chưa cập nhật ảnh riêng cho màu này; hiện đang sử dụng ảnh chung.";
    }
  }


function renderSizes() {
  const root = $('[data-size-options]');
  if (!root) return;

  root.replaceChildren();

  getSizes().forEach((size) => {
    const stock = state.color
      ? getStock(getVariant(state.color, size))
      : null;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "pd-size";

    button.textContent = `EUR ${size}`;

    // Size hết hàng
    if (stock === 0) {
      button.classList.add("pd-size--out");

      // Biểu tượng chuông nhỏ trong ô size
      const notify = document.createElement("span");
      notify.className = "pd-size__notify";
      notify.innerHTML = icon("bell");
      notify.setAttribute("aria-hidden", "true");

      button.appendChild(notify);

      // Tooltip giống PUMA
      button.dataset.tooltip = "Thông báo cho tôi";

      button.setAttribute(
        "aria-label",
        `Size EUR ${size} đã hết hàng. Nhấn để đăng ký thông báo.`
      );
    } else if (stock === null) {
      button.classList.add("pd-size--unknown");

      button.setAttribute(
        "aria-label",
        `Size EUR ${size} chưa có dữ liệu tồn kho.`
      );
    } else {
      button.setAttribute(
        "aria-label",
        `Size EUR ${size}, còn ${stock} đôi.`
      );
    }

    button.setAttribute(
      "aria-pressed",
      String(same(state.size, size))
    );

    // Sự kiện khi chọn size
    button.addEventListener("click", () => {
      state.size = size;
      state.quantity = 1;

      renderSizes();
      updatePurchase();

      // Nhấn size hết hàng -> mở popup
      if (stock === 0) {
        openStockAlert();
      }
    });

    root.appendChild(button);
  });

  setText(
    '[data-selected-size]',
    state.size || "Chưa chọn"
  );

  setText('[data-variant-note]', '');
}

  function updatePurchase() {
    const selected = Boolean(state.color && state.size);
    const stock = selected ? getStock(getVariant(state.color, state.size)) : null;
    const button = $('[data-add-cart]');
    if (button) {
      button.disabled = !(selected && stock !== null && stock > 0);
      button.textContent = !selected ? "CHỌN MÀU VÀ KÍCH THƯỚC"
        : stock === null ? "CHƯA CÓ DỮ LIỆU TỒN KHO"
        : stock === 0 ? "SIZE NÀY ĐÃ HẾT HÀNG" : "THÊM VÀO GIỎ HÀNG";
    }
    setVisible('[data-stock-alert]', false);
    const status = $('[data-product-stock]');
    if (status) {
      status.classList.toggle("pd-stock--out", selected && stock === 0);
      status.classList.toggle("pd-stock--low", selected && stock !== null && stock > 0 && stock <= 3);
      status.textContent = !selected ? ""
        : stock === null ? "Chưa xác nhận tồn kho cho màu và size này."
        : stock === 0 ? "Size này đã hết hàng."
        : stock <= 3 ? `Chỉ còn ${stock} đôi.` : `Còn ${stock} đôi.`;
    }
    const input = $('[data-quantity]');
    if (input) {
      const max = stock === null ? 1 : Math.max(1, stock);
      state.quantity = Math.max(1, Math.min(max, state.quantity));
      input.max = String(max);
      input.value = String(state.quantity);
    }
  }
  function renderSelections() {
    renderColors();
    renderSizes();
    renderGallery();
    updatePurchase();
  }

  function openPhoto(index) {
    if (!state.photos.length) return;
    state.photoIndex = (index + state.photos.length) % state.photos.length;
    renderPhoto();
    const modal = $('[data-photo-modal]');
    if (modal && !modal.open) modal.showModal();
  }
  function renderPhoto() {
    if (!state.photos.length) return;
    const img = $('[data-photo-large]');
    if (!img) return;
    img.src = state.photos[state.photoIndex].url;
    img.alt = `${state.product.name}, ảnh ${state.photoIndex + 1}`;
    $$('[data-photo-prev], [data-photo-next]').forEach((button) => {
      button.disabled = state.photos.length < 2;
    });
  }
  function movePhoto(direction) {
    if (!state.photos.length) return;
    state.photoIndex = (state.photoIndex + direction + state.photos.length) % state.photos.length;
    renderPhoto();
  }

  function renderDescription(product) {
    const description = clean(product.description);
    setText('[data-product-description-short]', description.length > 170
      ? description.slice(0, 170).trimEnd() + "…" : description || "Chưa có mô tả sản phẩm.");
    setText('[data-product-description-full]', description);
    setVisible('[data-full-description-section]', Boolean(description));
    setVisible('[data-read-more]', Boolean(description));

    const featuresRoot = $('[data-product-features]');
    if (featuresRoot) {
      featuresRoot.replaceChildren();
      asArray(product.features).forEach((feature) => {
        if (!clean(feature)) return;
        const li = document.createElement("li");
        li.textContent = feature;
        featuresRoot.append(li);
      });
      setVisible('[data-product-features-wrap]', featuresRoot.children.length > 0);
    }
    const specsRoot = $('[data-product-specs]');
    if (specsRoot) {
      specsRoot.replaceChildren();
      const specs = product.specifications;
      if (specs && typeof specs === "object" && !Array.isArray(specs)) {
        Object.entries(specs).forEach(([key, value]) => {
          if (value === null || value === undefined || typeof value === "object") return;
          const dt = document.createElement("dt");
          const dd = document.createElement("dd");
          dt.textContent = key;
          dd.textContent = String(value);
          specsRoot.append(dt, dd);
        });
      }
      setVisible('[data-product-specs-wrap]', specsRoot.children.length > 0);
    }
  }

  function recentIDs() {
    try {
      const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return asArray(items).map(Number).filter((id) => Number.isSafeInteger(id) && id > 0);
    } catch { return []; }
  }
  function saveRecent(id) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([id, ...recentIDs().filter((old) => old !== id)].slice(0, 15)));
    } catch { /* Trình duyệt có thể chặn localStorage. */ }
  }
  async function renderRecent(ids) {
    const track = $('[data-recent-track]');
    if (!track) return;
    const others = [...new Set(ids)].slice(0, 10);
    if (!others.length) return;
    const products = await Promise.all(others.map(async (id) => {
      try { return await getJSON(`${API}${DETAIL_PATH}/${id}`); }
      catch { return null; }
    }));
    track.replaceChildren();
    products.filter((product) => product?.id).forEach((product) => {
      const card = document.createElement("article");
      card.className = "pd-card";
      const a = document.createElement("a");
      a.className = "pd-card__image";
      a.href = `product.html?id=${encodeURIComponent(product.id)}`;
      const photo = getImages(product)[0];
      if (photo) {
        const img = document.createElement("img");
        img.src = photo.url;
        img.alt = product.name || "Sản phẩm";
        img.loading = "lazy";
        a.append(img);
      } else {
        const placeholder = document.createElement("span");
        placeholder.className = "pd-gallery__pending-body";
        placeholder.textContent = "Chưa có ảnh";
        a.append(placeholder);
      }
      const price = Number(product.salePrice ?? product.originalPrice ?? 0);
      const original = Number(product.originalPrice ?? 0);
      if (original > price && price > 0) {
        const badge = document.createElement("span");
        badge.className = "pd-card__discount";
        badge.textContent = `-${Math.round((original - price) / original * 100)}%`;
        a.append(badge);
      }
      card.append(a);
      const brand = document.createElement("span");
      brand.className = "pd-card__brand";
      brand.textContent = product.brandName || "Sneaker House";
      const title = document.createElement("a");
      title.className = "pd-card__name";
      title.href = a.href;
      title.textContent = product.name || "Sản phẩm";
      const newPrice = document.createElement("strong");
      newPrice.className = "pd-card__price";
      newPrice.textContent = money(price);
      card.append(brand, title, newPrice);
      if (original > price && price > 0) {
        const oldPrice = document.createElement("del");
        oldPrice.className = "pd-card__old";
        oldPrice.textContent = money(original);
        card.append(oldPrice);
      }
      track.append(card);
    });
    setVisible('[data-recent-section]', track.children.length > 0);
  }

  function actionMessage(message, error = true) {
    const element = $('[data-action-message]');
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("pd-action-message--error", error);
    element.classList.toggle("pd-action-message--success", !error);
  }
  function changeQuantity(change) {
    const input = $('[data-quantity]');
    if (!input) return;
    const stock = getStock(getVariant(state.color, state.size));
    const max = stock === null ? 1 : Math.max(1, stock);
    state.quantity = Math.max(1, Math.min(max, Math.floor(Number(input.value) || 1) + change));
    input.value = String(state.quantity);
  }
  function openStockAlert() {
    const variant = getVariant(state.color, state.size);
    if (!state.product || !state.color || !state.size || getStock(variant) !== 0) return;
    setText('[data-alert-product]', `${state.product.name} — ${state.color}, size ${state.size}`);
    setText('[data-alert-result]', "");
    $('[data-alert-form]')?.reset();
    $('[data-alert-modal]')?.showModal();
  }

  function bindEvents() {
    $('[data-quantity-minus]')?.addEventListener("click", () => changeQuantity(-1));
    $('[data-quantity-plus]')?.addEventListener("click", () => changeQuantity(1));
    $('[data-quantity]')?.addEventListener("change", () => changeQuantity(0));
    $('[data-add-cart]')?.addEventListener("click", () => {
      actionMessage("Giỏ hàng chưa kết nối API. Chưa có sản phẩm nào được thêm vào giỏ.");
    });
    $('[data-add-wishlist]')?.addEventListener("click", () => {
      actionMessage("Danh sách yêu thích chưa kết nối API. Sản phẩm chưa được lưu.");
    });
    $('[data-stock-alert]')?.addEventListener("click", openStockAlert);
    $('[data-alert-close]')?.addEventListener("click", () => $('[data-alert-modal]')?.close());
    $('[data-alert-form]')?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const result = $('[data-alert-result]');
      const variant = getVariant(state.color, state.size);
      if (!variant || getStock(variant) !== 0) {
        result.textContent = "Size này không còn ở trạng thái hết hàng. Vui lòng tải lại trang.";
        return;
      }
      if (!config.stockAlertPath) {
        result.textContent = "Chưa kết nối API báo hàng. Email chưa được lưu.";
        return;
      }
      const submit = $('[data-alert-submit]');
      const email = clean(new FormData(event.currentTarget).get("email"));
      if (!email) return;
      submit.disabled = true;
      try {
        const path = String(config.stockAlertPath).replace("{id}", encodeURIComponent(productId));
        const url = path.startsWith("http") ? path : API + (path.startsWith("/") ? path : "/" + path);
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          credentials: "include",
          body: JSON.stringify({ productId, variantId: variant.id, color: state.color, size: state.size, email })
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        result.textContent = "Đã lưu đăng ký. Bạn sẽ được thông báo khi hàng về.";
        event.currentTarget.reset();
      } catch {
        result.textContent = "Chưa thể lưu đăng ký. Backend có thể chưa hỗ trợ chức năng này.";
      } finally { submit.disabled = false; }
    });
    $('[data-photo-close]')?.addEventListener("click", () => $('[data-photo-modal]')?.close());
    $('[data-photo-prev]')?.addEventListener("click", () => movePhoto(-1));
    $('[data-photo-next]')?.addEventListener("click", () => movePhoto(1));
    $('[data-size-guide]')?.addEventListener("click", () => $('[data-size-modal]')?.showModal());
    $('[data-size-close]')?.addEventListener("click", () => $('[data-size-modal]')?.close());
    $('[data-preview-toggle]')?.addEventListener("click", (event) => {
      const content = $('[data-preview-content]');
      if (!content) return;
      content.hidden = !content.hidden;
      event.currentTarget.setAttribute("aria-expanded", String(!content.hidden));
    });
    $('[data-read-more]')?.addEventListener("click", (event) => {
      const section = $('[data-full-description-section]');
      if (!section || section.hidden) return;
      event.preventDefault();
      section.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    });
    const track = $('[data-recent-track]');
    $('[data-recent-prev]')?.addEventListener("click", () => track?.scrollBy({ left: -320, behavior: "smooth" }));
    $('[data-recent-next]')?.addEventListener("click", () => track?.scrollBy({ left: 320, behavior: "smooth" }));
    $('[data-search]')?.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = clean($('#q')?.value);
      if (value) location.href = "../fe-home/index.html?q=" + encodeURIComponent(value) + "#shop";
    });
  }

  function renderProduct(product) {
    state.product = product;
    state.images = getImages(product);
    state.color = getColors()[0] || "";
    state.size = "";
    state.quantity = 1;
    const price = Number(product.salePrice ?? product.originalPrice ?? 0);
    const original = Number(product.originalPrice ?? 0);
    setText('[data-product-brand]', product.brandName || "SNEAKER HOUSE");
    setText('[data-product-name]', product.name || "Sản phẩm");
    setText('[data-product-sku]', product.sku || "—");
    setText('[data-product-price]', money(price));
    setText('[data-product-original-price]', money(original));
    setVisible('[data-product-original-price]', original > price && price > 0);
    setText('[data-product-discount]', original > price && price > 0
      ? `-${Math.round((original - price) / original * 100)}%` : "");
    setVisible('[data-product-discount]', original > price && price > 0);
    setText('[data-product-breadcrumb]', product.name || "Chi tiết sản phẩm");
    document.title = `${product.name || "Chi tiết sản phẩm"} | Sneaker House`;
    renderSelections();
    renderDescription(product);
    setVisible('[data-product-detail]', true);
    setVisible('[data-detail-status]', false);
  }

  async function init() {
    initIcons();
    bindEvents();
    const status = $('[data-detail-status]');
    if (!Number.isSafeInteger(productId) || productId < 1) {
      status.textContent = "ID sản phẩm không hợp lệ. Hãy mở trang với ?id=1.";
      status.classList.add("pd-status--error");
      return;
    }
    try {
      const previous = recentIDs();
      const product = await getJSON(`${API}${DETAIL_PATH}/${productId}`);
      if (Number(product?.id) !== productId) throw new Error("Dữ liệu sản phẩm không hợp lệ.");
      renderProduct(product);
      saveRecent(productId);
      renderRecent(recentIDs()).catch(() => {});
    } catch (error) {
      if (status) {
        status.hidden = false;
        status.textContent = `Không thể tải sản phẩm: ${error.message}`;
        status.classList.add("pd-status--error");
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
