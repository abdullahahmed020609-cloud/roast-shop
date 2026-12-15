// Erzeugt Google-Produktdaten (JSON-LD) in index.html sowie sitemap.xml und robots.txt.
// Nach jeder Preisänderung ausführen:  node tools/seo.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { SHOP, VARIANTS, COFFEES } from "../shared/products.js";

const base = SHOP.siteUrl.replace(/\/?$/, "/");
const label = (v) => (v.type === "kapseln" ? "20 Kapseln" : `${{ bohnen: "Bohnen", gemahlen: "Gemahlen" }[v.type]} ${v.size}`);
const graph = [
  {
    "@type": "Organization", "@id": base + "#org", name: "ROAST", url: base,
    logo: base + "assets/img/logo.png", email: SHOP.orderEmail,
    sameAs: [`https://instagram.com/${SHOP.instagram}`],
  },
  ...COFFEES.map((c) => ({
    "@type": "ProductGroup",
    name: c.name, productGroupID: c.id,
    brand: { "@type": "Brand", name: "Café Choucas" },
    variesBy: ["https://schema.org/size"],
    hasVariant: VARIANTS.map((v) => ({
      "@type": "Product",
      sku: `${c.id}-${v.id}`,
      name: `${c.name} – ${label(v)}`,
      size: v.size,
      image: `${base}assets/img/products/${c.id}-${v.img}.webp`,
      offers: {
        "@type": "Offer", price: c.prices[v.id].toFixed(2), priceCurrency: "CHF",
        availability: "https://schema.org/InStock", url: base + "#shop", seller: { "@id": base + "#org" },
      },
    })),
  })),
];
const ld = `<script type="application/ld+json" id="ld">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>`;

let html = readFileSync("index.html", "utf8");
html = html.includes('id="ld"')
  ? html.replace(/<script type="application\/ld\+json" id="ld">[\s\S]*?<\/script>/, ld)
  : html.replace("</head>", `${ld}\n</head>`);
html = html.replace(/<link rel="canonical" href="[^"]*">\n?/, "").replace("</head>", `<link rel="canonical" href="${base}">\n</head>`);
html = html.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${base}assets/img/og.jpg">`);
writeFileSync("index.html", html);

const pages = ["", "impressum.html", "datenschutz.html", "agb.html"];
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${base}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("robots.txt", `User-agent: *\nAllow: /\nDisallow: /erfolg.html\nSitemap: ${base}sitemap.xml\n`);
console.log("SEO aktualisiert für", base, "–", graph.length - 1, "Produktgruppen");
