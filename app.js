(function () {
  "use strict";

  const STORAGE_KEY = "moss-cart-v1";
  const OPT_LABELS = { size: "Размер", storage: "Память", config: "Конфигурация", band: "Ремешок" };

  const fmt = (n) => new Intl.NumberFormat("ru-RU").format(n) + " ₽";

  const cart = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    Object.keys(saved).forEach((key) => {
      const item = saved[key];
      if (item && typeof item.price === "number" && item.qty > 0) cart.set(key, item);
    });
  } catch (err) {
    /* повреждённое хранилище — начинаем с пустой корзины */
  }

  const persist = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(cart)));
    } catch (err) {
      /* приватный режим — корзина живёт только в памяти */
    }
  };

  /* ---------- Product cards ---------- */

  const chipsOf = (card, opt) => card.querySelectorAll('.chip[data-opt="' + opt + '"]');

  function computePrice(card) {
    let price = Number(card.dataset.base) || 0;
    card.querySelectorAll(".chip.is-active").forEach((chip) => {
      price += Number(chip.dataset.delta) || 0;
    });
    return price;
  }

  function refreshPrice(card) {
    const el = card.querySelector("[data-price]");
    if (el) el.textContent = fmt(computePrice(card));
  }

  function selectedOptions(card) {
    const options = [];
    const color = card.querySelector(".swatch.is-active");
    if (color) options.push(color.dataset.val);
    card.querySelectorAll(".chip.is-active").forEach((chip) => {
      const label = OPT_LABELS[chip.dataset.opt] || chip.dataset.opt;
      options.push(label + ": " + chip.dataset.val);
    });
    return options;
  }

  function initCard(card) {
    const media = card.querySelector(".product-media");

    card.querySelectorAll(".swatch").forEach((swatch) => {
      swatch.addEventListener("click", () => {
        card.querySelectorAll(".swatch").forEach((s) => {
          s.classList.remove("is-active");
          s.setAttribute("aria-pressed", "false");
        });
        swatch.classList.add("is-active");
        swatch.setAttribute("aria-pressed", "true");

        if (media) {
          if (swatch.dataset.tint) {
            card.style.setProperty("--tint", swatch.dataset.tint);
          }

          const photo = media.querySelector("img.product-photo");
          if (photo && swatch.dataset.img) {
            photo.src = swatch.dataset.img;
            photo.alt = (card.dataset.name || "Товар") + ", " + swatch.dataset.val;
          }

          ["body", "body2", "frame", "band", "edge"].forEach((name) => {
            const value = swatch.dataset[name];
            if (value) media.style.setProperty("--" + name, value);
          });
        }

        card.querySelectorAll("[data-color-label]").forEach((label) => {
          label.textContent = swatch.dataset.val;
        });
      });
    });

    card.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        chipsOf(card, chip.dataset.opt).forEach((c) => {
          c.classList.remove("is-active");
          c.setAttribute("aria-pressed", "false");
        });
        chip.classList.add("is-active");
        chip.setAttribute("aria-pressed", "true");
        refreshPrice(card);
      });
    });

    const addButton = card.querySelector("[data-add]");
    if (addButton) {
      addButton.addEventListener("click", () => {
        const name = card.dataset.name;
        const options = selectedOptions(card);
        const price = computePrice(card);
        const key = [card.dataset.product].concat(options).join("|");

        const existing = cart.get(key);
        if (existing) {
          existing.qty += 1;
        } else {
          cart.set(key, { name, options, price, qty: 1 });
        }
        persist();
        renderCart();
        toast("«" + name + "» в корзине");
      });
    }

    refreshPrice(card);
  }

  document.querySelectorAll("[data-product]").forEach(initCard);

  /* ---------- Color gallery ---------- */

  document.querySelectorAll("[data-pick]").forEach((tile) => {
    tile.addEventListener("click", () => {
      const showcase = document.querySelector('[data-product="iphone-18-pro"]');
      if (!showcase) return;
      const target = Array.from(showcase.querySelectorAll(".swatch")).find(
        (swatch) => swatch.dataset.val === tile.dataset.pick
      );
      if (!target) return;
      target.click();
      showcase.scrollIntoView({ behavior: "smooth", block: "center" });
      toast("Цвет: " + tile.dataset.pick);
    });
  });

  /* ---------- Cart drawer ---------- */

  const drawer = document.getElementById("cart");
  const overlay = document.getElementById("overlay");
  const itemsEl = document.getElementById("cart-items");
  const emptyEl = document.getElementById("cart-empty");
  const totalEl = document.getElementById("cart-total");
  const countEl = document.getElementById("cart-count");
  const openBtn = document.getElementById("cart-open");
  const closeBtn = document.getElementById("cart-close");
  const checkoutBtn = document.getElementById("checkout");
  const checkoutNote = document.getElementById("checkout-note");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  function quantity() {
    let count = 0;
    cart.forEach((item) => { count += item.qty; });
    return count;
  }

  function renderCart() {
    if (!itemsEl) return;
    itemsEl.textContent = "";

    let total = 0;
    cart.forEach((item, key) => {
      total += item.price * item.qty;

      const row = document.createElement("div");
      row.className = "cart-item";
      row.dataset.key = key;

      const main = document.createElement("div");
      main.className = "cart-item-main";

      const name = document.createElement("p");
      name.className = "cart-item-name";
      name.textContent = item.name;
      main.appendChild(name);

      if (item.options && item.options.length) {
        const opts = document.createElement("p");
        opts.className = "cart-item-opts";
        opts.textContent = item.options.join(" · ");
        main.appendChild(opts);
      }

      const qty = document.createElement("div");
      qty.className = "qty";

      const dec = document.createElement("button");
      dec.type = "button";
      dec.dataset.act = "dec";
      dec.setAttribute("aria-label", "Уменьшить количество");
      dec.textContent = "−";

      const value = document.createElement("span");
      value.textContent = String(item.qty);

      const inc = document.createElement("button");
      inc.type = "button";
      inc.dataset.act = "inc";
      inc.setAttribute("aria-label", "Увеличить количество");
      inc.textContent = "+";

      qty.append(dec, value, inc);
      main.appendChild(qty);

      const side = document.createElement("div");
      side.className = "cart-item-side";

      const price = document.createElement("span");
      price.className = "cart-item-price";
      price.textContent = fmt(item.price * item.qty);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "cart-item-remove";
      remove.dataset.act = "remove";
      remove.textContent = "Удалить";

      side.append(price, remove);

      row.append(main, side);
      itemsEl.appendChild(row);
    });

    if (totalEl) totalEl.textContent = fmt(total);
    if (countEl) countEl.textContent = String(quantity());
    if (emptyEl) emptyEl.hidden = cart.size > 0;
    persist();
  }

  function openCart() {
    if (!drawer) return;
    if (overlay) {
      overlay.hidden = false;
      requestAnimationFrame(() => overlay.classList.add("is-visible"));
    }
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    if (openBtn) openBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeCart() {
    if (!drawer || !drawer.classList.contains("is-open")) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    if (openBtn) {
      openBtn.setAttribute("aria-expanded", "false");
      openBtn.focus({ preventScroll: true });
    }
    if (overlay) {
      overlay.classList.remove("is-visible");
      setTimeout(() => { overlay.hidden = true; }, 260);
    }
    document.body.style.overflow = "";
  }

  if (openBtn) openBtn.addEventListener("click", openCart);
  if (closeBtn) closeBtn.addEventListener("click", closeCart);
  if (overlay) overlay.addEventListener("click", closeCart);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeCart();
  });

  if (itemsEl) {
    itemsEl.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-act]");
      if (!button) return;
      const row = button.closest(".cart-item");
      if (!row) return;
      const key = row.dataset.key;
      const item = cart.get(key);
      if (!item) return;

      if (button.dataset.act === "inc") item.qty += 1;
      if (button.dataset.act === "dec") item.qty -= 1;
      if (button.dataset.act === "remove") item.qty = 0;

      if (item.qty <= 0) cart.delete(key);
      renderCart();
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      if (cart.size === 0) {
        toast("Корзина пуста");
        return;
      }
      checkoutNote.textContent = "Это демо-магазин: оплата отключена, заказ не отправлен.";
      checkoutNote.style.color = "#e0b47c";
      toast("Демо-режим: заказ не оформлен");
    });
  }

  renderCart();

  /* ---------- Motion: reveals, parallax, header ---------- */

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const docEl = document.documentElement;
  const headerEl = document.querySelector(".site-header");
  const heroArt = document.querySelector(".hero-art");
  const heroCopy = document.querySelector(".hero-copy");

  let scrollTicking = false;

  function onScroll() {
    const y = window.scrollY;

    if (headerEl) headerEl.classList.toggle("is-scrolled", y > 12);

    if (!reduceMotion.matches && y < window.innerHeight * 1.5) {
      if (heroArt) heroArt.style.transform = "translate3d(0," + (-y * 0.08).toFixed(1) + "px,0)";
      if (heroCopy) heroCopy.style.transform = "translate3d(0," + (y * 0.03).toFixed(1) + "px,0)";
    } else {
      if (heroArt) heroArt.style.transform = "";
      if (heroCopy) heroCopy.style.transform = "";
    }

    scrollTicking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    docEl.classList.add("js");

    const targets = Array.from(
      document.querySelectorAll(".section-head, .product-showcase, .card, .color-tile")
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    targets.forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((c) =>
        c.classList.contains("reveal")
      );
      const index = siblings.length;
      el.classList.add("reveal");
      el.style.setProperty("--reveal-delay", Math.min(index, 4) * 70 + "ms");

      el.addEventListener(
        "animationend",
        () => {
          el.classList.remove("reveal", "is-visible");
          el.style.removeProperty("--reveal-delay");
        },
        { once: true }
      );

      observer.observe(el);
    });
  }

  /* ---------- 3D tilt on product cards ---------- */

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll(".card.product").forEach((card) => {
      let pending = null;
      let frame = 0;

      function applyTilt() {
        frame = 0;
        if (!pending) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = Math.min(Math.max((pending.x - rect.left) / rect.width, 0), 1);
        const py = Math.min(Math.max((pending.y - rect.top) / rect.height, 0), 1);

        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");

        const rotateX = (0.5 - py) * 6;
        const rotateY = (px - 0.5) * 8;

        card.style.transform =
          "perspective(900px) rotateX(" + rotateX.toFixed(2) + "deg)" +
          " rotateY(" + rotateY.toFixed(2) + "deg) translateY(-4px)";
      }

      card.addEventListener("pointerenter", () => card.classList.add("is-tilting"));

      card.addEventListener(
        "pointermove",
        (event) => {
          pending = { x: event.clientX, y: event.clientY };
          if (!frame) frame = requestAnimationFrame(applyTilt);
        },
        { passive: true }
      );

      card.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        card.style.transform = "";
        pending = null;
      });
    });
  }
})();
