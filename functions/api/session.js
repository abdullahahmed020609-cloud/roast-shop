// Cloudflare Pages Function: GET /api/session?id=cs_...
// Prüft nach der Rückkehr von Stripe, ob die Zahlung wirklich eingegangen ist.
// Gibt nur das Nötigste zurück (keine Adressen o. ä.).

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({ error: "Ungültige Session" }, 400);
  if (!env.STRIPE_SECRET_KEY) return json({ error: "Stripe nicht eingerichtet" }, 500);

  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, {
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  });
  const s = await res.json();
  if (!res.ok) return json({ error: "Nicht gefunden" }, 404);

  return json({
    paid: s.payment_status === "paid",
    status: s.payment_status,
    orderId: s.client_reference_id,
    total: (s.amount_total || 0) / 100,
  });
}
