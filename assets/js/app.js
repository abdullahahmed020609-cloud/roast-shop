import { SHOP, VARIANTS, COFFEES, sku, findItem, MAX_QTY_PER_ITEM } from "../../shared/products.js";
import { T, getLang, setLang, applyI18n } from "./i18n.js";
import { WEB3FORMS_KEY, CHECKOUT_ENDPOINT } from "./config.js";

let lang = getLang();
const t = (k) => T[lang][k] ?? k;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const chf = (n) => "CHF " + n.toFixed(2);
const imgFor = (coffeeId, variant) => `assets/img/products/${coffeeId}-${variant.img}.webp`;
const variantLabel = (v) => (v.type === "kapseln" ? (lang === "fr" ? "20 capsules" : "20 Kapseln") : `${t("type." + v.type)} · ${v.size}`);

// ---------------- Cart (localStorage) ----------------
const CART_KEY = "roast_cart_v1";
let cart = {};
try { cart = JSON.parse(localStorage.getItem(CART_KEY) || "{}") || {}; } catch (e) { cart = {}; }
for (const k of Object.keys(cart)) if (!findItem(k)) delete cart[k];
const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} renderCart(); };
const cartLines = () => Object.entries(cart).map(([k, q]) => ({ ...findItem(k), qty: q })).filter((l) => l.sku && l.qty > 0);
const subtotal = () => cartLines().reduce((s, l) => s + l.price * l.qty, 0);
const count = () => cartLines().reduce((s, l) => s + l.qty, 0);
function addToCart(k, q) {
  cart[k] = Math.min(MAX_QTY_PER_ITEM, (cart[k] || 0) + q);
  saveCart();
}
function setQty(k, q) {
  if (q <= 0) delete cart[k]; else cart[k] = Math.min(MAX_QTY_PER_ITEM, q);
  saveCart();
}

// ---------------- Products ----------------
const state = {}; // coffeeId -> {type, size, qty}
let orderDone = false;
function renderProducts() {
  const box = $("#products");
  box.innerHTML = "";
  for (const c of COFFEES) {
    state[c.id] ||= { type: "bohnen", size: "250", qty: 1 };
    const minP = Math.min(...Object.values(c.prices));
    const el = document.createElement("article");
    el.className = "card";
    el.innerHTML = `
      <div class="pic"><span class="stripe" style="background:${c.color}"></span><img alt="" loading="lazy" width="380" height="410"></div>
      <div class="body">
        <h3>${c.name}</h3>
        <p class="desc">${t("coffee." + c.id)}</p>
        <div class="price"><span data-price></span><small>${t("shop.from")} ${chf(minP)}</small></div>
        <p class="opt-label">${t("shop.form")}</p>
        <div class="chips" data-types>
          ${["bohnen", "gemahlen", "kapseln"].map((ty) => `<button type="button" class="chip" data-type="${ty}">${t("type." + ty)}</button>`).join("")}
        </div>
        <div data-sizewrap>
          <p class="opt-label">${t("shop.size")}</p>
          <div class="chips" data-sizes>
            <button type="button" class="chip" data-size="250">250 g</button>
            <button type="button" class="chip" data-size="500">500 g</button>
          </div>
        </div>
        <p class="caps-note" data-capsnote></p>
        <div class="buy">
          <div class="qty"><button type="button" data-dec aria-label="−">−</button><input type="number" min="1" max="${MAX_QTY_PER_ITEM}" value="1" aria-label="${t("shop.qty")}"><button type="button" data-inc aria-label="+">+</button></div>
          <button type="button" class="btn btn-primary" data-add>${t("shop.add")}</button>
        </div>
      </div>`;
    const st = state[c.id];
    const variantId = () => (st.type === "kapseln" ? "kapseln-20" : `${st.type}-${st.size}`);
    const update = () => {
      const v = VARIANTS.find((x) => x.id === variantId());
      $$("[data-type]", el).forEach((b) => b.classList.toggle("on", b.dataset.type === st.type));
      $$("[data-size]", el).forEach((b) => b.classList.toggle("on", b.dataset.size === st.size));
      $("[data-sizewrap]", el).hidden = st.type === "kapseln";
      $("[data-capsnote]", el).textContent = st.type === "kapseln" ? t("shop.capsNote") : "";
      $("[data-price]", el).textContent = chf(c.prices[v.id]);
      const img = $(".pic img", el);
      img.src = imgFor(c.id, v);
      img.alt = `${c.name} – ${variantLabel(v)}`;
      $("input", el).value = st.qty;
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.type) st.type = b.dataset.type;
      if (b.dataset.size) st.size = b.dataset.size;
      if (b.hasAttribute("data-dec")) st.qty = Math.max(1, st.qty - 1);
      if (b.hasAttribute("data-inc")) st.qty = Math.min(MAX_QTY_PER_ITEM, st.qty + 1);
      if (b.hasAttribute("data-add")) {
        addToCart(sku(c.id, variantId()), st.qty);
        b.textContent = t("shop.added");
        setTimeout(() => (b.textContent = t("shop.add")), 1400);
        const v = VARIANTS.find((x) => x.id === variantId());
        toast(`${st.qty}× ${c.name} · ${variantLabel(v)}`);
        st.qty = 1;
      }
      update();
    });
    $("input", el).addEventListener("change", (e) => {
      st.qty = Math.max(1, Math.min(MAX_QTY_PER_ITEM, parseInt(e.target.value, 10) || 1));
      update();
    });
    box.appendChild(el);
    update();
  }
}

function renderPriceTable() {
  const head = `<thead><tr><th>${t("table.variant")}</th>${COFFEES.map((c) => `<th>${c.name}</th>`).join("")}</tr></thead>`;
  const rows = VARIANTS.map((v) => `<tr><td>${variantLabel(v)}</td>${COFFEES.map((c) => `<td>${c.prices[v.id].toFixed(2)}</td>`).join("")}</tr>`).join("");
  $("#priceTable").innerHTML = head + `<tbody>${rows}</tbody>`;
  $("#vatNote").textContent = SHOP.vatNote[lang];
  $("#shipNote").textContent = `${t("co.shipping")}: ${chf(SHOP.shippingFee)} / ${lang === "fr" ? "commande" : "Bestellung"} · ${t("co.pickup")}: ${t("co.free")}`;
}

// ---------------- Cart drawer ----------------
function lineHTML(l, editable) {
  return `<div class="line">
    <img src="${imgFor(l.coffee.id, l.variant)}" alt="">
    <div><div class="t">${l.coffee.name}</div><div class="v">${variantLabel(l.variant)}</div>
      ${editable
        ? `<div class="qty"><button type="button" data-q="${l.sku}" data-d="-1">−</button><input value="${l.qty}" readonly aria-label="${t("shop.qty")}"><button type="button" data-q="${l.sku}" data-d="1">+</button></div>
           <button class="rm" data-rm="${l.sku}">${t("cart.remove")}</button>`
        : `<div class="v">${l.qty} × ${chf(l.price)}</div>`}
    </div>
    <div class="p">${chf(l.price * l.qty)}</div></div>`;
}
function renderCart() {
  const n = count();
  $("#cartCount").textContent = n;
  $("#cartCount").dataset.n = n;
  const lines = cartLines();
  $("#cartItems").innerHTML = lines.length
    ? lines.map((l) => lineHTML(l, true)).join("")
    : `<div class="empty">${t("cart.empty")}<br><br><button class="btn btn-primary" data-close>${t("cart.continue")}</button></div>`;
  $("#cartFoot").hidden = !lines.length;
  $("#cartSubtotal").textContent = chf(subtotal());
  $("#cartShipHint").textContent = `+ ${t("co.shipping")} ${chf(SHOP.shippingFee)} · ${t("co.pickup")}: ${t("co.free")}`;
  if ($("#checkout").classList.contains("on") && !orderDone) renderCheckout();
}
$("#cartItems").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.q) setQty(b.dataset.q, (cart[b.dataset.q] || 0) + Number(b.dataset.d));
  if (b.dataset.rm) setQty(b.dataset.rm, 0);
});

const overlay = $("#overlay"), drawer = $("#drawer"), modal = $("#checkout");
function openCart() { drawer.classList.add("on"); overlay.classList.add("on"); }
function closeAll() { if (orderDone) { location.href = location.pathname; return; } drawer.classList.remove("on"); modal.classList.remove("on"); overlay.classList.remove("on"); document.body.style.overflow = ""; }
$("#openCart").addEventListener("click", openCart);
overlay.addEventListener("click", closeAll);
document.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeAll(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });

// ---------------- Checkout ----------------
const form = $("#coForm");
const delivery = () => form.delivery.value;
const payment = () => form.payment.value;
const shippingCost = () => (delivery() === "ship" ? SHOP.shippingFee : 0);

function renderCheckout() {
  const lines = cartLines();
  if (!lines.length) { closeAll(); return; }
  $("#coItems").innerHTML = lines.map((l) => lineHTML(l, false)).join("");
  $("#coSub").textContent = chf(subtotal());
  $("#coShip").textContent = shippingCost() ? chf(shippingCost()) : t("co.free");
  $("#coTotal").textContent = chf(subtotal() + shippingCost());
  $("#shipAmt").textContent = chf(SHOP.shippingFee);
  $(".vat", form).textContent = SHOP.vatNote[lang];
  const pickup = delivery() === "pickup";
  $("#addr").hidden = pickup;
  ["street", "zip", "city"].forEach((n) => (form[n].required = !pickup));
  $("#payCash").classList.toggle("disabled", !pickup);
  if (!pickup && payment() === "cash") form.payment.value = "online";
  $("#coSubmit").textContent = payment() === "cash" ? t("co.submit.cash") : t("co.submit.online");
}
$("#toCheckout").addEventListener("click", () => {
  drawer.classList.remove("on");
  modal.classList.add("on");
  overlay.classList.add("on");
  document.body.style.overflow = "hidden";
  $("#coMsg").innerHTML = "";
  renderCheckout();
  modal.scrollTop = 0;
});
$("#coBack").addEventListener("click", () => { modal.classList.remove("on"); openCart(); });
form.addEventListener("change", renderCheckout);

function orderId() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `R${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function orderText(o) {
  const L = o.lines.map((l) => `${l.qty} × ${l.coffee.name} – ${variantLabel(l.variant)} à ${chf(l.price)} = ${chf(l.price * l.qty)}`).join("\n");
  return [
    `Bestellnummer: ${o.id}`,
    `Status: ${o.payment === "online" ? "Online-Zahlung gestartet (Stripe) – Zahlungseingang im Stripe-Dashboard prüfen" : "Bezahlung bei Abholung (bar/TWINT)"}`,
    `Lieferung: ${o.delivery === "ship" ? "Versand per Post" : "Abholung ESC La Neuveville"}`,
    "",
    L,
    "",
    `Zwischensumme: ${chf(o.subtotal)}`,
    `Versand: ${chf(o.shipping)}`,
    `TOTAL: ${chf(o.total)}`,
    "",
    `Kunde: ${o.customer.firstname} ${o.customer.lastname}`,
    `E-Mail: ${o.customer.email}`,
    `Telefon: ${o.customer.phone}`,
    o.delivery === "ship" ? `Adresse: ${o.customer.street}, ${o.customer.zip} ${o.customer.city}` : "",
    o.customer.note ? `Bemerkung: ${o.customer.note}` : "",
    `Sprache: ${o.lang.toUpperCase()}`,
  ].filter((x) => x !== "").join("\n");
}

async function sendMail(subject, fields, replyTo) {
  if (!WEB3FORMS_KEY) return { fallback: true };
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject, from_name: "ROAST Website", replyto: replyTo, ...fields }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.success) throw new Error(j.message || "mail failed");
  return { ok: true };
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#coMsg");
  msg.innerHTML = "";
  if (form.botcheck.checked) return;
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const lines = cartLines();
  if (!lines.length) return;

  const fd = Object.fromEntries(new FormData(form));
  const o = {
    id: orderId(), lang, delivery: delivery(), payment: payment(), lines,
    subtotal: subtotal(), shipping: shippingCost(), total: subtotal() + shippingCost(),
    customer: { firstname: fd.firstname.trim(), lastname: fd.lastname.trim(), email: fd.email.trim(), phone: fd.phone.trim(), street: (fd.street || "").trim(), zip: (fd.zip || "").trim(), city: (fd.city || "").trim(), note: (fd.note || "").trim() },
  };
  const btn = $("#coSubmit");
  btn.disabled = true;
  btn.textContent = t("co.wait");

  try {
    const subject = `Neue Bestellung ${o.id} – ${chf(o.total)} – ${o.payment === "online" ? "ONLINE" : "ABHOLUNG/BAR"}`;
    const mail = await sendMail(subject, { Bestellung: orderText(o) }, o.customer.email);

    if (o.payment === "online") {
      const res = await fetch(CHECKOUT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: o.id, lang, delivery: o.delivery,
          items: lines.map((l) => ({ sku: l.sku, qty: l.qty })),
          customer: o.customer,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.url) throw new Error(j.error || "checkout failed");
      try { localStorage.setItem("roast_last_order", JSON.stringify({ id: o.id, text: orderText(o), email: o.customer.email, total: o.total })); } catch (err) {}
      window.location.href = j.url;
      return;
    }

    // Abholung / Barzahlung
    if (mail.fallback) {
      window.location.href = `mailto:${SHOP.orderEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(orderText(o))}`;
    }
    orderDone = true;
    cart = {}; saveCart();
    $(".right", form).innerHTML = `<div class="center" style="padding:30px 0"><div class="status-ic">✓</div><h3>${t("co.done.title")}</h3><p>${t("co.done.text")}</p><p><b>${t("co.order")}:</b> ${o.id}</p><button type="button" class="btn btn-primary" data-close>${t("ok.home")}</button></div>`;
  } catch (err) {
    console.error(err);
    msg.innerHTML = `<div class="msg err">${t("co.err")} <a href="mailto:${SHOP.orderEmail}">${SHOP.orderEmail}</a>.</div>`;
    btn.disabled = false;
    renderCheckout();
  }
});

// ---------------- Contact ----------------
$("#contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.botcheck.checked) return;
  const box = $("#contactMsg");
  const data = Object.fromEntries(new FormData(f));
  const btn = $("button[type=submit]", f);
  btn.disabled = true;
  try {
    const r = await sendMail(`Kontaktanfrage von ${data.name}`, { Name: data.name, "E-Mail": data.email, Nachricht: data.message }, data.email);
    if (r.fallback) {
      window.location.href = `mailto:${SHOP.orderEmail}?subject=${encodeURIComponent("Anfrage ROAST")}&body=${encodeURIComponent(data.message + "\n\n" + data.name)}`;
    } else {
      box.innerHTML = `<div class="msg ok">${t("contact.ok")}</div>`;
      f.reset();
    }
  } catch (err) {
    box.innerHTML = `<div class="msg err">${t("co.err")} <a href="mailto:${SHOP.orderEmail}">${SHOP.orderEmail}</a>.</div>`;
  }
  btn.disabled = false;
});

// ---------------- UI helpers ----------------
let toastTimer;
function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 2200);
}
$("#burger").addEventListener("click", () => $("#menu").classList.toggle("open"));
$$("#menu a").forEach((a) => a.addEventListener("click", () => $("#menu").classList.remove("open")));
$$("[data-lang-btn]").forEach((b) => b.addEventListener("click", () => { lang = b.dataset.langBtn; setLang(lang); renderAll(); }));
$("#year").textContent = new Date().getFullYear();

function renderAll() {
  applyI18n(lang);
  renderProducts();
  renderPriceTable();
  renderCart();
}
renderAll();
if (new URLSearchParams(location.search).get("cancel") === "1") {
  toast(t("cancel.text"));
  openCart();
}
