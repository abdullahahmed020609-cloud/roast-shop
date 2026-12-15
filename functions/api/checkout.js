// Cloudflare Pages Function: POST /api/checkout
// Erstellt eine Stripe-Checkout-Session. Preise kommen IMMER aus shared/products.js,
// nie aus dem Browser. Zahlungsarten (Karte, TWINT, Klarna, Apple/Google Pay)
// werden im Stripe-Dashboard unter Settings → Payment methods eingeschaltet.
//
// Benötigte Umgebungsvariable (Cloudflare → Settings → Variables and Secrets):
//   STRIPE_SECRET_KEY = sk_live_...  (zum Testen: sk_test_...)

import { findItem, MAX_QTY_PER_ITEM, shippingFor } from "../../shared/products.js";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

const clean = (s, max = 200) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: "Stripe ist noch nicht eingerichtet (STRIPE_SECRET_KEY fehlt)." }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Ungültige Anfrage" }, 400); }

  const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  const lines = [];
  for (const it of items) {
    const item = findItem(it?.sku);
    const qty = Number.parseInt(it?.qty, 10);
    if (!item || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) return json({ error: "Ungültiger Artikel" }, 400);
    lines.push({ item, qty });
  }
  if (!lines.length) return json({ error: "Warenkorb ist leer" }, 400);

  const delivery = body.delivery === "pickup" ? "pickup" : "ship";
  const lang = body.lang === "fr" ? "fr" : "de";
  const c = body.customer || {};
  const email = clean(c.email, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Ungültige E-Mail" }, 400);
  const name = clean(`${c.firstname || ""} ${c.lastname || ""}`, 120);
  const orderId = clean(body.orderId, 40).replace(/[^A-Z0-9-]/gi, "") || "R-" + Date.now();
  if (delivery === "ship" && (!clean(c.street) || !clean(c.zip) || !clean(c.city))) return json({ error: "Adresse fehlt" }, 400);

  const origin = new URL(request.url).origin;
  const typeName = { bohnen: { de: "Bohnen", fr: "Grains" }, gemahlen: { de: "Gemahlen", fr: "Moulu" }, kapseln: { de: "Kapseln", fr: "Capsules" } };

  const p = new URLSearchParams();
  p.set("mode", "payment");
  p.set("locale", lang);
  p.set("customer_email", email);
  p.set("client_reference_id", orderId);
  p.set("billing_address_collection", "auto");
  p.set("success_url", `${origin}/erfolg.html?session_id={CHECKOUT_SESSION_ID}`);
  p.set("cancel_url", `${origin}/?cancel=1`);
  p.set("metadata[order_id]", orderId);
  p.set("metadata[delivery]", delivery);
  p.set("metadata[phone]", clean(c.phone, 40));
  p.set("metadata[note]", clean(c.note, 450));
  if (c.gift) p.set("metadata[gift]", `ja${c.giftmsg ? ": " + clean(c.giftmsg, 300) : ""}`);
  // Gutscheincodes, die im Stripe-Dashboard erstellt wurden (Product catalog → Coupons)
  p.set("allow_promotion_codes", "true");
  p.set("payment_intent_data[description]", `ROAST Bestellung ${orderId}`);
  p.set("payment_intent_data[metadata][order_id]", orderId);
  p.set("payment_intent_data[receipt_email]", email);

  lines.forEach(({ item, qty }, i) => {
    const v = item.variant;
    const size = v.type === "kapseln" ? (lang === "fr" ? "20 capsules" : "20 Kapseln") : v.size;
    p.set(`line_items[${i}][quantity]`, String(qty));
    p.set(`line_items[${i}][price_data][currency]`, "chf");
    p.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(item.price * 100)));
    p.set(`line_items[${i}][price_data][product_data][name]`, v.type === "kapseln" ? `${item.coffee.name} – ${size}` : `${item.coffee.name} – ${typeName[v.type][lang]} ${size}`);
    p.set(`line_items[${i}][price_data][product_data][metadata][sku]`, item.sku);
  });

  const subtotal = lines.reduce((a, { item, qty }) => a + item.price * qty, 0);
  if (delivery === "ship") {
    const fee = shippingFor(subtotal, "ship");
    p.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
    p.set("shipping_options[0][shipping_rate_data][display_name]", fee === 0 ? (lang === "fr" ? "Livraison gratuite" : "Gratisversand") : (lang === "fr" ? "Envoi par la Poste" : "Versand per Post"));
    p.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(Math.round(fee * 100)));
    p.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "chf");
    p.set("payment_intent_data[shipping][name]", name);
    p.set("payment_intent_data[shipping][phone]", clean(c.phone, 40));
    p.set("payment_intent_data[shipping][address][line1]", clean(c.street));
    p.set("payment_intent_data[shipping][address][postal_code]", clean(c.zip, 12));
    p.set("payment_intent_data[shipping][address][city]", clean(c.city, 80));
    p.set("payment_intent_data[shipping][address][country]", "CH");
  }

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `roast-${orderId}`,
    },
    body: p,
  });
  const data = await res.json();
  if (!res.ok) {
    console.log("Stripe error", JSON.stringify(data.error || data));
    return json({ error: "Zahlung konnte nicht gestartet werden." }, 502);
  }
  return json({ url: data.url });
}

export const onRequest = () => json({ error: "Method not allowed" }, 405);
