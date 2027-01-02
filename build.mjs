/* ============================================================================
 *  Devansh Creative Arts — static site builder (no dependencies)
 * ----------------------------------------------------------------------------
 *  Reads the text in /content, the files in /src/assets, and writes a complete
 *  website into /dist.          Run:  node build.mjs
 *
 *  You should not need to edit this file to change words, photos, videos,
 *  shows, services, portfolio items or blog posts — those all live as JSON in
 *  /content and are edited in the CMS dashboard (Pages CMS, see .pages.yml).
 * ========================================================================== */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

/* ------------------------------------------------------------- content */
/* All words, images and settings live as JSON in /content, so they can be
 * edited in the CMS (see .pages.yml) or in any text editor. */
const CONTENT = path.join(ROOT, "content");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(CONTENT, rel), "utf8"));
const readDir = (rel) =>
  fs.existsSync(path.join(CONTENT, rel))
    ? fs.readdirSync(path.join(CONTENT, rel)).filter((f) => f.endsWith(".json")).map((f) => ({ ...readJson(`${rel}/${f}`), _file: f }))
    : [];
const byOrder = (a, b) => (a.order ?? 99) - (b.order ?? 99) || String(a.name || a.title).localeCompare(String(b.name || b.title));
const slugify = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/* A missing slug (e.g. a new show added in the CMS) is made from the name. */
const withSlug = (x) => ({ ...x, slug: x.slug || slugify(x.name || x.title || x._file.replace(/\.json$/, "")) });

const site = readJson("settings/site.json");
const pages = Object.fromEntries(["home", "shows", "work", "about", "contact", "privacy", "blog"].map((k) => [k, readJson(`pages/${k}.json`)]));
pages.notFound = readJson("pages/not-found.json");
const arr = (v) => (Array.isArray(v) ? v : []);
/* Lists that may be left empty in the CMS default to [] so pages never break. */
const shows = readDir("shows").filter((s) => !s.hidden).map(withSlug).sort(byOrder).map((s) => ({
  ...s, description: arr(s.description), facts: arr(s.facts), highlights: arr(s.highlights), suitedTo: arr(s.suitedTo),
  gallery: arr(s.gallery), videos: arr(s.videos), performances: arr(s.performances), altNames: arr(s.altNames).length ? s.altNames : undefined,
}));
const divisions = readDir("services").map(withSlug).sort(byOrder).map((d) => ({
  ...d, offerings: arr(d.offerings), outcomes: arr(d.outcomes), deliverables: arr(d.deliverables), suitedTo: arr(d.suitedTo), process: arr(d.process), faqs: arr(d.faqs),
  showreel: d.showreel && (d.showreel.id || d.showreel.src) ? d.showreel : null,
}));
const { categories, items: work } = readJson("work.json");
const posts = readDir("blog").filter((p) => !p.draft && p.title).map(withSlug).sort((a, b) => String(b.date).localeCompare(String(a.date)));
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const YEAR = new Date().getFullYear();

/* Version stamp for the stylesheet and script, so browsers fetch the new
 * file after every change instead of showing a cached old one. */
import crypto from "node:crypto";
const stamp = (rel) => crypto.createHash("md5").update(fs.readFileSync(path.join(ROOT, "src", rel))).digest("hex").slice(0, 8);
const CSS_URL = `/assets/css/style.css?v=${stamp("assets/css/style.css")}`;
const JS_URL = `/assets/js/main.js?v=${stamp("assets/js/main.js")}`;

/* ------------------------------------------------------------------ helpers */

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Does a site path such as "/assets/img/x.jpg" exist in /src? */
const assetExists = (p) => !!p && fs.existsSync(path.join(SRC, p.replace(/^\//, "")));

const warnings = [];
const warn = (msg) => warnings.push(msg);

const icons = {
  pin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5h17v11h-17zM4 7l8 6.5L20 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2C10.5 19.5 4.500 13.5 4.500 5.500a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  chat: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.500l1.300-4A8 8 0 1 1 8.500 18.700z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/** The logo from the brand deck, with its .webp copy when one exists. */
const logoImg = (src, cls = "brand-img", eager = true) => {
  if (!assetExists(src)) {
    warn(`Missing logo: ${src}`);
    return `<span class="brand-text">${esc(site.name)}</span>`;
  }
  const webp = src.replace(/\.png$/i, ".webp");
  return `<picture>${assetExists(webp) ? `<source srcset="${webp}" type="image/webp">` : ""}<img src="${src}" alt="${esc(site.name)}" class="${cls}" width="520" height="115"${eager ? "" : ' loading="lazy"'}></picture>`;
};
const brandMark = (footer = false) => logoImg(site.logo, footer ? "brand-img brand-img--footer" : "brand-img", !footer);

/* ------------------------------------------------- search & AI-engine data */

const abs = (p) => site.siteUrl + p;
const ORG_ID = abs("/#organization");
const AREA_SERVED = [{ "@type": "Country", name: "India" }, { "@type": "Place", name: "Worldwide" }];
const addressLine = () => { const l = site.location || {}; return [l.street, l.city, [l.region, l.postalCode].filter(Boolean).join(" ")].filter(Boolean).join(", "); };
const mapUrl = () => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(site.name + ", " + addressLine());
const sameAs = () => (site.profiles || []).filter(Boolean);

function postalAddress() {
  const l = site.location || {};
  if (!l.city) return undefined;
  return { "@type": "PostalAddress", streetAddress: l.street || undefined, addressLocality: l.city, addressRegion: l.region || undefined, postalCode: l.postalCode || undefined, addressCountry: l.country || "IN" };
}

function orgSchema() {
  const f = pages.about.founder;
  return {
    "@type": ["Organization", "EntertainmentBusiness"],
    "@id": ORG_ID,
    name: site.name,
    alternateName: ["Devansh Entertainment", "Devansh"],
    url: site.siteUrl + "/",
    logo: abs("/assets/img/brand/icon-512.png"),
    image: abs(site.shareImage),
    description: site.tagline,
    slogan: "We create experiences.",
    foundingDate: "2020",
    founder: { "@type": "Person", "@id": abs("/about/#founder"), name: f.name, jobTitle: f.jobTitle, url: (f.profiles || []).find((u) => /mohitshewani\.com/.test(u)) || undefined, sameAs: f.profiles && f.profiles.length ? f.profiles : undefined },
    email: site.contact.email,
    telephone: site.contact.phoneHref,
    address: postalAddress(),
    hasMap: site.location?.city ? mapUrl() : undefined,
    areaServed: AREA_SERVED,
    sameAs: sameAs().length ? sameAs() : undefined,
    knowsAbout: ["Live devotional shows", "Cultural stage productions", "AI film making", "Film and video production", "Event management", ...shows.map((s) => s.name)],
    makesOffer: divisions.map((d) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: d.name, url: abs(`/${d.slug}/`) } })),
  };
}

const faqSchema = (faqs) => ({
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

/** Visible FAQ list (Google only accepts FAQ data that is also on the page). */
const faqBlock = (faqs, { heading = "Frequently asked questions", cls = "on-light" } = {}) =>
  faqs && faqs.length
    ? `<section class="section section--tight ${cls} faq-section" id="faq">
  <div class="wrap faq-grid">
    <div class="reveal"><p class="eyebrow">FAQ</p><h2>${esc(heading)}</h2></div>
    <div class="faq-list reveal">${faqs.map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
  </div>
</section>`
    : "";

/** Breadcrumb trail for search results, derived from the page address. */
function breadcrumbSchema(url) {
  if (url === "/" || url.endsWith(".html")) return null;
  const names = { shows: "Live Shows", work: "Work", about: "About", contact: "Contact" };
  shows.forEach((s) => (names[s.slug] = s.name));
  divisions.forEach((d) => (names[d.slug] = d.name));
  const parts = url.split("/").filter(Boolean);
  const items = [{ name: "Home", url: "/" }, ...parts.map((p, i) => ({ name: names[p] || p, url: "/" + parts.slice(0, i + 1).join("/") + "/" }))];
  return { "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.url) })) };
}

const reviewFlag = (text = "Review before launch") =>
  site.reviewMode ? `<span class="review-flag" title="Shown only while review markers are on (Site settings)">${esc(text)}</span>` : "";

/** Pixel size of a JPEG, PNG or WebP in /src, read from its header, so every
 *  <img> can carry width and height (stops the layout jumping as images load). */
const sizeCache = new Map();
function imgSize(p) {
  if (!assetExists(p)) return null;
  if (sizeCache.has(p)) return sizeCache.get(p);
  let out = null;
  try {
    const b = fs.readFileSync(path.join(SRC, p.replace(/^\//, "")));
    if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") out = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    else if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") out = { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      else if (kind === "VP8 ") out = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      else if (kind === "VP8L") { const n = b.readUInt32LE(21); out = { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { out = { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }; break; }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { out = null; }
  sizeCache.set(p, out);
  return out;
}
const sizeAttrs = (p) => { const d = imgSize(p); return d ? ` width="${d.w}" height="${d.h}"` : ""; };

/** An image inside a fixed-ratio frame. Falls back to a designed title card
 *  when the file is missing, and serves .webp automatically when one exists. */
function media({ src, alt = "", ratio = "4/3", label = "", note = "Photograph to be added", cls = "", eager = false, sizes = "(min-width: 900px) 50vw, 100vw", focus = "" }) {
  if (!assetExists(src)) {
    if (src) warn(`Missing image: ${src}`);
    return `<div class="media media--empty ${cls}" style="--ratio:${ratio}" role="img" aria-label="${esc(label || alt || "Image to be added")}">
      <div class="media-card"><span class="media-card-title">${esc(label)}</span><span class="media-card-note">${esc(note)}</span></div>
    </div>`;
  }
  const webp = src.replace(/\.(jpe?g|png)$/i, ".webp");
  const attrs = `alt="${esc(alt)}" ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'}`;
  const source = assetExists(webp) && webp !== src ? `<source srcset="${webp}" type="image/webp" sizes="${sizes}">` : "";
  return `<div class="media ${cls}" style="--ratio:${ratio}" data-fallback="${esc(label || alt)}"><picture>${source}<img src="${src}" ${attrs}${sizeAttrs(src)}${focus ? ` style="object-position:${esc(focus)}"` : ""}></picture></div>`;
}

/** A click-to-load video. Nothing is downloaded until the visitor presses play. */
function videoFacade(v, { lightbox = false, cls = "" } = {}) {
  const ratio = v.ratio || "16/9";
  const data =
    v.type === "file" ? `data-video-type="file" data-video-src="${esc(v.src)}"` : `data-video-type="${esc(v.type)}" data-video-id="${esc(v.id)}"`;
  if (v.type === "file" && !assetExists(v.src)) warn(`Missing video file: ${v.src}`);
  const poster = assetExists(v.poster)
    ? media({ src: v.poster, alt: "", ratio, sizes: "(min-width: 900px) 40vw, 100vw" })
    : `<div class="media media--empty" style="--ratio:${ratio}"><div class="media-card"><span class="media-card-title">${esc(v.title || "Video")}</span></div></div>`;
  return `<button type="button" class="video ${cls}" ${data} data-video-ratio="${ratio}" data-video-title="${esc(v.title || "Video")}" ${lightbox ? "data-video-lightbox" : ""} aria-label="Play video: ${esc(v.title || "Video")}">
    ${poster}<span class="video-play">${icons.play}</span>${v.title ? `<span class="video-title">${esc(v.title)}</span>` : ""}
  </button>`;
}

const btn = (label, href, kind = "solid", extra = "") =>
  `<a class="btn btn--${kind}" href="${href}" ${extra}>${esc(label)}</a>`;
const arrowLink = (label, href, extra = "") => `<a class="arrow-link" href="${href}"${extra ? " " + extra : ""}>${esc(label)}${icons.arrow}</a>`;
const paras = (arr) => arr.map((p) => `<p>${esc(p)}</p>`).join("\n");
const showBySlug = (slug) => shows.find((s) => s.slug === slug);
const catLabel = (id) => categories.find((c) => c.id === id)?.label || id;
/* Portfolio items from the CMS: drop empty video/link fields so a half-filled
 * entry still renders as a normal image tile. */
const cleanWork = work.map((w) => ({
  ...w,
  video: w.video && w.video.type && (w.video.id || w.video.src) ? w.video : undefined,
  link: w.link || undefined,
  placeholder: !!w.placeholder || (!w.image && !w.video),
}));
const visibleWork = cleanWork.filter((w) => site.showPlaceholders || !w.placeholder);

/* ------------------------------------------------------------ markdown */
/* Small Markdown renderer for blog posts: headings, paragraphs, lists,
 * quotes, images, links, bold/italic. If the CMS saved HTML instead, the
 * HTML is used as it is (scripts and inline handlers removed). */
function inlineMd(t) {
  return esc(t)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img src="${src}" alt="${alt}"${sizeAttrs(src)} loading="lazy" decoding="async">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => `<a href="${href}"${/^https?:/.test(href) && !href.startsWith(site.siteUrl) ? ' target="_blank" rel="noopener"' : ""}>${txt}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
}
function renderBody(src = "") {
  const text = String(src).trim();
  if (text.startsWith("<")) return text.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+="[^"]*"/gi, "");
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return blocks
    .map((b) => {
      const lines = b.split("\n");
      const h = b.match(/^(#{2,4})\s+(.*)$/);
      if (h && lines.length === 1) return `<h${h[1].length}>${inlineMd(h[2])}</h${h[1].length}>`;
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inlineMd(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`;
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${lines.map((l) => `<li>${inlineMd(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
      if (lines.every((l) => /^>\s?/.test(l))) return `<blockquote><p>${inlineMd(lines.map((l) => l.replace(/^>\s?/, "")).join(" "))}</p></blockquote>`;
      if (/^!\[[^\]]*\]\([^)]+\)$/.test(b.trim())) return `<figure>${inlineMd(b.trim())}</figure>`;
      return `<p>${lines.map(inlineMd).join("<br>")}</p>`;
    })
    .join("\n");
}
const plain = (md = "") => String(md).replace(/<[^>]+>/g, " ").replace(/[#>*_\[\]()!-]/g, " ").replace(/\s+/g, " ").trim();
const fmtDate = (d) => (d ? new Date(d + (String(d).length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "");
const num = (i) => String(i + 1).padStart(2, "0");

/* --------------------------------------------------------------- page shell */

function layout({ url, title, description, theme = "dark", accent = "", image, body, jsonLd, noindex = false, preload = "" }) {
  const graph = [...(Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : []), breadcrumbSchema(url)].filter(Boolean).map((o) => {
    const { "@context": _ctx, ...rest } = o;
    return rest;
  });
  const shareIsDefault = !assetExists(image);
  const fullTitle = url === "/" ? title : `${title} | ${site.name}`;
  const canonical = site.siteUrl + url;
  const share = site.siteUrl + (assetExists(image) ? image : site.shareImage);
  const { email, phoneDisplay, phoneHref, whatsappNumber, instagram } = site.contact;
  const navLinks = [...site.nav, ...(posts.length ? [{ label: pages.blog.navLabel || "Stories", href: "/blog/" }] : [])]
    .map((n) => `<li><a href="${n.href}"${(n.href === "/" ? url === "/" : url.startsWith(n.href)) ? ' aria-current="page"' : ""}>${esc(n.label)}</a></li>`)
    .join("");

  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${share}">
${shareIsDefault ? `<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n` : ""}<meta property="og:image:alt" content="${esc(site.name)}">
<meta property="og:locale" content="en_IN">
${noindex ? '<meta name="robots" content="noindex">\n' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">\n'}${site.googleVerification ? `<meta name="google-site-verification" content="${esc(site.googleVerification)}">\n` : ""}${site.bingVerification ? `<meta name="msvalidate.01" content="${esc(site.bingVerification)}">\n` : ""}${preload ? `<link rel="preload" as="image" href="${preload}" fetchpriority="high">\n` : ""}<link rel="alternate" type="text/plain" title="About ${esc(site.name)} for AI assistants" href="/llms.txt">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#101010">
<link rel="icon" href="${site.favicon}" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/img/brand/favicon-48.png">
<link rel="apple-touch-icon" href="/assets/img/brand/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="${CSS_URL}">
<script>document.documentElement.classList.add("js")</script>
${site.analytics?.ga4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.analytics.ga4)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${esc(site.analytics.ga4)}");</script>` : ""}
${graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>` : ""}
</head>
<body class="theme-${theme}"${accent ? ` style="--accent:${accent}"` : ""} data-form-provider="${esc(process.env.GITHUB_ACTIONS && site.forms.provider !== "endpoint" ? "whatsapp" : site.forms.provider)}" data-whatsapp="${esc(JSON.stringify(site).match(/"whatsappNumber":"(\d+)"/)?.[1] || "")}" data-form-endpoint="${esc(site.forms.endpoint)}" data-contact-email="${esc(email)}">
<a class="skip-link" href="#main">Skip to content</a>
<div class="scroll-progress" aria-hidden="true"></div>

<header class="site-header" id="siteHeader">
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="${esc(site.name)} — home">${brandMark()}</a>
    <button class="nav-toggle" id="navToggle" type="button" aria-expanded="false" aria-controls="siteNav">
      <span class="nav-toggle-bars" aria-hidden="true"></span><span class="visually-hidden">Menu</span>
    </button>
    <nav class="site-nav" id="siteNav" aria-label="Main">
      <ul>${navLinks}</ul>
      <a class="btn btn--solid btn--small" href="/contact/">Contact</a>
    </nav>
  </div>
</header>

<main id="main">
${body}
</main>

<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <a class="brand brand--footer" href="/" aria-label="${esc(site.name)} — home">${brandMark(true)}</a>
      <p>${esc(site.tagline)}</p>
    </div>
    <nav aria-label="Live shows">
      <h2>Live Shows</h2>
      <ul>${shows.map((s) => `<li><a href="/shows/${s.slug}/">${esc(s.name)}</a></li>`).join("")}
      <li><a href="/contact/#book-a-show">Book a show</a></li></ul>
    </nav>
    <nav aria-label="Services">
      <h2>Services</h2>
      <ul>${divisions.map((d) => `<li><a href="/${d.slug}/">${esc(d.name)}</a></li>`).join("")}
      <li><a href="/work/">Our work</a></li>
      <li><a href="/contact/#start-a-project">Start a project</a></li></ul>
    </nav>
    <div>
      <h2>Contact ${reviewFlag()}</h2>
      <ul>
        <li><a href="mailto:${esc(email)}">${esc(email)}</a></li>
        <li><a href="tel:${esc(phoneHref)}">${esc(phoneDisplay)}</a></li>
        ${whatsappNumber ? `<li><a href="https://wa.me/${esc(whatsappNumber)}" target="_blank" rel="noopener">WhatsApp</a></li>` : ""}
        ${instagram?.url ? `<li><a href="${esc(instagram.url)}" target="_blank" rel="noopener">Instagram ${esc(instagram.label)}</a></li>` : ""}
        ${site.location?.city ? `<li><a href="${esc(mapUrl())}" target="_blank" rel="noopener">${esc(site.location.city)}, ${esc(site.location.region || "India")}</a></li>` : ""}${site.serviceArea ? `<li class="footer-area">${esc(site.serviceArea)}</li>` : ""}
      </ul>
      <ul class="footer-pages">
        <li><a href="/about/">About</a></li>${posts.length ? `<li><a href="/blog/">${esc(pages.blog.navLabel || "Stories")}</a></li>` : ""}<li><a href="/contact/">Contact</a></li><li><a href="/privacy-policy/">Privacy</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap footer-base"><span>&copy; ${YEAR} ${esc(site.name)}. All rights reserved.</span>${site.formerly ? `<span>${esc(site.formerly)}</span>` : ""}</div>
</footer>

${url.startsWith("/contact/") ? "" : `<div class="mobile-book" aria-label="Book a show">
  <a class="btn btn--solid" href="/contact/#book-a-show">Book a Show</a>${whatsappNumber ? `
  <a class="btn btn--whatsapp" href="https://wa.me/${esc(whatsappNumber)}" target="_blank" rel="noopener">${icons.chat}<span>WhatsApp</span></a>` : ""}
</div>`}

<dialog class="lightbox" id="lightbox" aria-label="Media viewer">
  <button class="lightbox-close" type="button" data-lightbox-close>Close</button>
  <div class="lightbox-stage" id="lightboxStage"></div>
</dialog>

<script src="${JS_URL}" defer></script>
</body>
</html>
`;
}

/* -------------------------------------------------------------------- forms */

const field = ({ id, label, type = "text", name, required = true, autocomplete = "", placeholder = "", hint = "", wide = false, attrs = "" }) => `
  <div class="field${wide ? " field--wide" : ""}">
    <label for="${id}">${esc(label)}${required ? "" : ' <span class="optional">optional</span>'}</label>
    ${
      type === "textarea"
        ? `<textarea id="${id}" name="${name}" rows="4" ${required ? "required" : ""} placeholder="${esc(placeholder)}" ${attrs}></textarea>`
        : `<input id="${id}" name="${name}" type="${type}" ${required ? "required" : ""} ${autocomplete ? `autocomplete="${autocomplete}"` : ""} placeholder="${esc(placeholder)}" ${attrs}>`
    }
    ${hint ? `<p class="hint">${esc(hint)}</p>` : ""}
    <p class="error" id="${id}-error" hidden></p>
  </div>`;

const select = ({ id, label, name, options, selected = "", prompt }) => `
  <div class="field field--wide">
    <label for="${id}">${esc(label)}</label>
    <select id="${id}" name="${name}" required>
      <option value=""${selected ? "" : " selected"} disabled>${esc(prompt)}</option>
      ${options.map((o) => `<option value="${esc(o.label)}" data-key="${esc(o.key || "")}"${o.key && o.key === selected ? " selected" : ""}>${esc(o.label)}</option>`).join("")}
    </select>
    <p class="error" id="${id}-error" hidden></p>
  </div>`;

const contactFields = (p) => `
    ${field({ id: `${p}-name`, label: "Your name", name: "name", autocomplete: "name" })}
    ${field({ id: `${p}-organisation`, label: "Organisation", name: "organisation", required: false, autocomplete: "organization" })}
    ${field({ id: `${p}-phone`, label: "Phone", name: "phone", type: "tel", autocomplete: "tel", attrs: 'inputmode="tel"' })}
    ${field({ id: `${p}-email`, label: "Email", name: "email", type: "email", autocomplete: "email" })}`;

const formShell = ({ name, success, submit, inner }) => `
  <form class="enquiry-form" name="${name}" method="POST" action="/contact/" data-netlify="true" netlify-honeypot="bot-field" novalidate data-success="${esc(success)}">
    <input type="hidden" name="form-name" value="${name}">
    <p class="visually-hidden"><label>Leave this field empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <div class="form-grid">${inner}</div>
    <div class="form-actions">
      <button class="btn btn--solid" type="submit">${esc(submit)}</button>
      <p class="form-note">We use these details only to reply to your enquiry.</p>
    </div>
    <div class="form-status" role="alert" hidden></div>
  </form>`;

function showForm({ p = "show", selected = "" } = {}) {
  const c = pages.contact.showForm;
  return formShell({
    name: "show-enquiry",
    success: c.success,
    submit: c.submit,
    inner: `
    ${select({ id: `${p}-show`, label: "Which show?", name: "show", prompt: "Choose a show", selected, options: [...shows.map((s) => ({ label: s.name, key: s.slug })), { label: "Not sure yet — please advise", key: "advise" }] })}
    ${field({ id: `${p}-date`, label: "Event date", name: "event-date", type: "date", hint: "An approximate date is fine." })}
    ${field({ id: `${p}-city`, label: "City", name: "city", autocomplete: "address-level2" })}
    ${field({ id: `${p}-venue`, label: "Venue", name: "venue", wide: true, placeholder: "Venue name, or “not finalised yet”" })}
    ${contactFields(p)}
    ${field({ id: `${p}-notes`, label: "Anything else we should know?", name: "notes", type: "textarea", required: false, wide: true, placeholder: "Do you also need us to manage the event around the show?" })}`,
  });
}

function projectForm({ p = "project", selected = "" } = {}) {
  const c = pages.contact.projectForm;
  return formShell({
    name: "project-enquiry",
    success: c.success,
    submit: c.submit,
    inner: `
    ${select({ id: `${p}-service`, label: "What do you need?", name: "service", prompt: "Choose a service", selected, options: [...divisions.map((d) => ({ label: d.name, key: d.slug })), { label: "More than one / not sure yet", key: "several" }] })}
    ${field({ id: `${p}-brief`, label: "Project brief", name: "brief", type: "textarea", wide: true, placeholder: "What do you need, who is it for, and what should it achieve? For events: date, city and audience size." })}
    <div class="field field--wide">
      <label for="${p}-timeline">Timeline</label>
      <select id="${p}-timeline" name="timeline" required>
        <option value="" selected disabled>When do you need it?</option>
        ${pages.contact.timelines.map((t) => `<option>${esc(t)}</option>`).join("")}
      </select>
      <p class="error" id="${p}-timeline-error" hidden></p>
    </div>
    ${contactFields(p)}`,
  });
}

function directContact() {
  const { email, phoneDisplay, phoneHref, whatsappNumber } = site.contact;
  return `<ul class="direct-contact">
    <li><a href="mailto:${esc(email)}">${icons.mail}<span><small>Email</small>${esc(email)}</span></a></li>
    <li><a href="tel:${esc(phoneHref)}">${icons.phone}<span><small>Phone</small>${esc(phoneDisplay)}</span></a></li>
    ${whatsappNumber ? `<li><a href="https://wa.me/${esc(whatsappNumber)}" target="_blank" rel="noopener">${icons.chat}<span><small>WhatsApp</small>Message us</span></a></li>` : ""}
    ${site.location?.city ? `<li><a href="${esc(mapUrl())}" target="_blank" rel="noopener">${icons.pin}<span><small>Office</small>${esc(addressLine())}${site.serviceArea ? `<em class="service-area">${esc(site.serviceArea)}</em>` : ""}</span></a></li>` : ""}
  </ul>`;
}

/* ------------------------------------------------------------ shared blocks */

/** The four ways to work with us: live shows + each service area. */
function areaList() {
  const s = pages.home.areas.showsCard;
  return [
    { href: "/shows/", name: "Live Shows", tag: s.tag, line: s.line, image: s.image, accent: "#f4511e", alt: "" },
    ...divisions.map((d) => ({ href: `/${d.slug}/`, name: d.name, tag: d.tag, line: d.line, image: d.image, accent: d.accent, alt: "" })),
  ];
}

const areaCards = () =>
  `<ul class="area-cards">${areaList()
    .map(
      (a, i) => `<li class="area-card" style="--accent:${a.accent}">
      <a href="${a.href}">
        <div class="area-card-bg">${media({ src: a.image, alt: a.alt, ratio: "auto", label: a.name, sizes: "(min-width: 900px) 50vw, 100vw" })}</div>
        <div class="area-card-body">
          <span class="area-num">${num(i)}</span>
          <p class="area-tag">${esc(a.tag)}</p>
          <h3>${esc(a.name)}</h3>
          <p>${esc(a.line)}</p>
          <span class="arrow-link">Explore ${esc(a.name)}${icons.arrow}</span>
        </div>
      </a>
    </li>`
    )
    .join("")}</ul>`;

function showCard(s) {
  return `<article class="show-card" style="--accent:${s.accent}">
    <a href="/shows/${s.slug}/" class="show-card-link">
      ${media({ src: s.poster, alt: s.posterAlt, ratio: "4/5", label: s.name, note: "Show photograph to be added", sizes: "(min-width: 900px) 30vw, 90vw", focus: s.posterFocus })}
      <div class="show-card-body">
        <p class="show-card-tag">${esc(s.tagline)}</p>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.summary)}</p>
        <span class="arrow-link">View show${icons.arrow}</span>
      </div>
    </a>
  </article>`;
}

function workCard(w, { compact = false } = {}) {
  const ratio = w.shape === "tall" ? "4/5" : "16/10";
  const tag = `<span class="work-tag">${esc(catLabel(w.category))}</span>`;
  const caption = `<div class="work-caption">${tag}<h3>${esc(w.title)}</h3>${compact ? "" : `<p>${esc(w.description)}</p>`}</div>`;
  const attrs = `class="work-card${w.placeholder ? " work-card--placeholder" : ""}" data-cat="${w.category}"`;
  if (w.placeholder) {
    return `<article ${attrs}>
      <div class="media media--empty media--slot" style="--ratio:${ratio}"><div class="media-card"><span class="media-card-title">${esc(catLabel(w.category))}</span><span class="media-card-note">Media to be added</span></div></div>
      <div class="work-caption">${tag}<h3>${esc(w.title)}</h3><p>${esc(w.description)}</p>${reviewFlag("Placeholder — replace or hide")}</div>
    </article>`;
  }
  const picture = media({ src: w.image, alt: w.alt, ratio, label: w.title, sizes: "(min-width: 1000px) 33vw, (min-width: 640px) 50vw, 100vw" });
  if (w.video) {
    const data = w.video.type === "file" ? `data-video-type="file" data-video-src="${esc(w.video.src)}"` : `data-video-type="${w.video.type}" data-video-id="${esc(w.video.id)}"`;
    return `<article ${attrs}>
      <button type="button" class="work-media video" ${data} data-video-ratio="${w.video.ratio || "16/9"}" data-video-title="${esc(w.title)}" data-video-lightbox aria-label="Play film: ${esc(w.title)}">${picture}<span class="video-play">${icons.play}</span></button>
      ${caption}
    </article>`;
  }
  if (w.link) {
    return `<article ${attrs}><a class="work-media" href="${w.link}" aria-label="${esc(w.title)} — view show">${picture}</a>${caption}</article>`;
  }
  return `<article ${attrs}><div class="work-media">${picture}</div>${caption}</article>`;
}

const steps = (list) =>
  `<ol class="steps">${list.map((s, i) => `<li><span class="step-num">${num(i)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("")}</ol>`;

const enquiryOptions = (withText = true) => `
    <div class="enquiry-options">
      <a class="enquiry-option" href="/contact/#book-a-show">
        <span class="eyebrow">${esc(pages.contact.showForm.tabNote)}</span>
        <strong>${esc(pages.contact.showForm.tab)}</strong>
        ${withText ? "<span>Show, event date, city and venue.</span>" : ""}${icons.arrow}
      </a>
      <a class="enquiry-option" href="/contact/#start-a-project">
        <span class="eyebrow">${esc(pages.contact.projectForm.tabNote)}</span>
        <strong>${esc(pages.contact.projectForm.tab)}</strong>
        ${withText ? "<span>Service, brief and timeline.</span>" : ""}${icons.arrow}
      </a>
    </div>`;

/* --------------------------------------------------------------------- HOME */

function homePage() {
  const h = pages.home;
  const featuredShows = h.showsSection.featured.map(showBySlug).filter(Boolean);
  const films = visibleWork.filter((w) => w.featured && w.category === "ai-films").slice(0, 3);

  const body = `
<section class="hero on-dark">
  <div class="hero-media">${media({ src: h.hero.image, alt: h.hero.imageAlt, ratio: "auto", eager: true, sizes: "100vw", label: site.name })}</div>
  <div class="wrap hero-inner">
    <p class="eyebrow">${esc(h.hero.eyebrow)}</p>
    <h1>${esc(h.hero.headline)} <em>${esc(h.hero.headlineSecond)}</em></h1>
    <p class="lede">${esc(h.hero.text)}</p>
    <div class="btn-row">${btn(h.hero.primary, "#what-we-do", "solid")}${btn(h.hero.secondary, "/contact/#start-a-project", "ivory")}</div>
    <ul class="hero-areas" aria-label="Our areas of work">${areaList().map((a) => `<li style="--accent:${a.accent}"><a href="${a.href}">${esc(a.name)}</a></li>`).join("")}</ul>
  </div>
</section>

<div class="marquee" aria-hidden="true">
  <div class="marquee-track">${[0, 1, 2].map(() => `<ul class="marquee-group">${[...shows.map((s) => s.name), ...areaList().map((a) => a.name)].map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`).join("")}</div>
</div>

<section class="section on-dark areas" id="what-we-do">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">${esc(h.areas.eyebrow)}</p><h2>${esc(h.areas.heading)}</h2><p>${esc(h.areas.text)}</p></div></div>
    <div class="reveal">${areaCards()}</div>
  </div>
</section>

<section class="credibility on-dark">
  <div class="wrap credibility-grid">
    <div class="credibility-number reveal"><strong data-count>${esc(h.credibility.number)}</strong><span>${esc(h.credibility.label)}</span></div>
    <div class="reveal">
      <p class="lede">${esc(h.credibility.text)}</p>
      <dl class="fact-row">${h.credibility.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd${/^\d{1,3}\+?$/.test(String(f.value).trim()) ? " data-count" : ""}>${esc(f.value)}</dd></div>`).join("")}</dl>
      ${h.credibility.press && pages.about.press?.items?.length ? `<p class="press-line">${esc(h.credibility.press)} ${arrowLink(h.credibility.pressLink || "See the coverage", "/about/#press")}</p>` : ""}
    </div>
  </div>
</section>

<section class="section on-dark section--shows">
  <div class="wrap">
    <div class="section-head reveal">
      <div><p class="eyebrow">${esc(h.showsSection.eyebrow)}</p><h2>${esc(h.showsSection.heading)}</h2><p>${esc(h.showsSection.text)}</p></div>
      ${arrowLink(h.showsSection.link, "/shows/")}
    </div>
    ${h.showsSection.showreel && h.showsSection.showreel.id ? `<div class="showreel reveal">${videoFacade({ type: "youtube", ratio: "16/9", ...h.showsSection.showreel }, { lightbox: true })}</div>` : ""}
    <div class="show-cards reveal">${featuredShows.map(showCard).join("")}</div>
  </div>
</section>

<section class="section on-dark section--films" style="--accent:${divisions[0].accent}">
  <div class="wrap">
    <div class="section-head reveal">
      <div><p class="eyebrow">${esc(h.filmsSection.eyebrow)}</p><h2>${esc(h.filmsSection.heading)}</h2><p>${esc(h.filmsSection.text)}</p></div>
      ${arrowLink(h.filmsSection.link, "/work/?filter=ai-films")}
    </div>
    <div class="work-row reveal">${films.map((w) => workCard({ ...w, shape: "" })).join("")}</div>
  </div>
</section>

<section class="section on-light rename">
  <div class="wrap rename-grid reveal">
    <div><p class="eyebrow">${esc(h.rename.eyebrow)}</p><h2>${esc(h.rename.heading)}</h2></div>
    <div class="prose">${paras(h.rename.text)}<p>${arrowLink("About us", "/about/")}</p></div>
  </div>
</section>

<section class="section on-dark contact-cta" id="contact">
  <div class="wrap">
    <div class="section-head section-head--center reveal"><div><h2>${esc(h.contactSection.heading)}</h2><p>${esc(h.contactSection.text)}</p></div></div>
    <div class="reveal">${enquiryOptions()}</div>
    <div class="direct-wrap reveal">${directContact()}${reviewFlag("Contact details — review before launch")}</div>
  </div>
</section>`;

  return layout({
    url: "/",
    title: h.seoTitle,
    description: h.seoDescription,
    theme: "home",
    image: h.hero.image,
    preload: h.hero.image.replace(/\.(jpe?g|png)$/i, ".webp"),
    body,
    jsonLd: [
      orgSchema(),
      { "@type": "WebSite", "@id": abs("/#website"), url: site.siteUrl + "/", name: site.name, alternateName: "Devansh Entertainment", publisher: { "@id": ORG_ID }, inLanguage: "en-IN" },
    ],
  });
}

/* -------------------------------------------------------------------- SHOWS */

function showsIndexPage() {
  const p = pages.shows;
  const body = `
<section class="page-hero on-dark">
  <div class="wrap">
    <p class="eyebrow">${esc(p.eyebrow)}</p>
    <h1>${esc(p.headline)}</h1>
    <p class="lede">${esc(p.text)}</p>
    <ul class="jump-list" aria-label="Jump to a show">${shows.map((s) => `<li><a href="#${s.slug}">${esc(s.name)}</a></li>`).join("")}</ul>
  </div>
</section>

<div class="show-rows on-dark">
${shows
  .map(
    (s, i) => `
  <article class="show-row${i % 2 ? " show-row--flip" : ""}" id="${s.slug}" style="--accent:${s.accent}">
    <div class="wrap show-row-grid">
      <a class="show-row-media reveal" href="/shows/${s.slug}/" tabindex="-1" aria-hidden="true">${media({ src: s.poster, alt: "", ratio: "5/4", label: s.name, note: "Show photograph to be added" })}</a>
      <div class="show-row-body reveal">
        <p class="show-num">${num(i)} / ${String(shows.length).padStart(2, "0")}</p>
        <h2><a href="/shows/${s.slug}/">${esc(s.name)}</a></h2>
        <p class="show-tagline">${esc(s.tagline)}</p>
        <p>${esc(s.summary)}</p>
        ${s.facts.length ? `<dl class="fact-row">${s.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join("")}</dl>` : ""}
        <div class="btn-row">${btn("Book This Show", `/contact/?show=${s.slug}#book-a-show`, "solid")}${btn("View show details", `/shows/${s.slug}/`, "ghost")}</div>
        ${s.website ? `<p class="show-site-link">${arrowLink(`Official ${s.name} website`, s.website, `target="_blank" rel="noopener"`)}</p>` : ""}
      </div>
    </div>
  </article>`
  )
  .join("")}
</div>

<section class="section on-light">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">Booking</p><h2>${esc(p.booking.heading)}</h2></div>${arrowLink("Book a show", "/contact/#book-a-show")}</div>
    <div class="reveal">${steps(p.booking.steps)}</div>
    <p class="cross-sell reveal">Need the whole event, not just the show? ${arrowLink("Event Management", "/event-management/")}</p>
  </div>
</section>
${faqBlock(p.faqs, { heading: "Booking a show: questions", cls: "on-dark" })}`;
  return layout({
    url: "/shows/",
    title: p.seoTitle,
    description: p.seoDescription,
    theme: "shows",
    body,
    jsonLd: [
      { "@type": "ItemList", name: "Live shows by " + site.name, itemListElement: shows.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: abs(`/shows/${s.slug}/`) })) },
      faqSchema(p.faqs),
    ],
  });
}

function showPage(s) {
  const others = shows.filter((o) => o.slug !== s.slug);
  const wideVideos = s.videos.filter((v) => (v.ratio || "16/9") !== "9/16");
  const tallVideos = s.videos.filter((v) => v.ratio === "9/16");
  const body = `
<section class="show-hero on-dark" style="--accent:${s.accent}">
  <div class="wrap show-hero-grid">
    <div class="show-hero-copy">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/shows/">Live Shows</a><span aria-hidden="true">/</span><span>${esc(s.name)}</span></nav>
      <h1>${esc(s.name)}</h1>
      <p class="show-tagline">${esc(s.tagline)}</p>
      <p class="lede">${esc(s.summary)}</p>
      <div class="btn-row">${btn("Book This Show", "#book", "solid")}${s.videos.length ? btn("Watch", "#watch", "ghost") : s.gallery.length ? btn("See photos", "#gallery", "ghost") : ""}</div>
      ${s.website ? `<p class="show-site-link">${arrowLink(`Visit the official ${s.name} website`, s.website, `target="_blank" rel="noopener"`)}</p>` : ""}
      ${s.presenterLink?.href ? `<p class="show-site-link">${arrowLink(s.presenterLink.label || "About the presenter", s.presenterLink.href, `target="_blank" rel="noopener"`)}</p>` : ""}
      ${s.credits ? `<p class="credits">${esc(s.credits)}</p>` : ""}
    </div>
    <div class="show-hero-poster">${media({ src: s.poster, alt: s.posterAlt, ratio: "4/5", label: s.name, note: "Show photograph to be added", eager: true, sizes: "(min-width: 900px) 40vw, 100vw", focus: s.posterFocus })}</div>
  </div>
</section>

${s.facts.length ? `<section class="facts on-dark" style="--accent:${s.accent}"><div class="wrap"><dl class="fact-strip">${s.facts.map((f) => `<div><dd>${esc(f.value)}</dd><dt>${esc(f.label)}</dt></div>`).join("")}</dl></div></section>` : ""}

<section class="section on-dark" style="--accent:${s.accent}">
  <div class="wrap about-show">
    <div class="reveal">
      <p class="eyebrow">The show</p>
      ${s.aboutHeading ? `<h2>${esc(s.aboutHeading)}</h2>` : ""}
      <div class="prose prose--large">${paras(s.description)}</div>
    </div>
    ${s.suitedTo.length ? `<aside class="suited reveal"><h2>Suited to</h2><ul>${s.suitedTo.map((x) => `<li>${icons.check}${esc(x)}</li>`).join("")}</ul></aside>` : ""}
  </div>
  ${
    s.highlights.length
      ? `<div class="wrap"><ul class="highlights reveal">${s.highlights.map((hl) => `<li><h3>${esc(hl.title)}</h3><p>${esc(hl.text)}</p></li>`).join("")}</ul></div>`
      : ""
  }
</section>

${
  s.website
    ? `<section class="section section--tight on-light show-site" style="--accent:${s.accent}"><div class="wrap show-site-grid reveal">
    <div><p class="eyebrow">Official website</p><h2>${esc(s.websiteHeading || `See the full ${s.name} experience`)}</h2>
    <p>${esc(s.websiteText || `${s.name} has its own website with the complete show experience, more videos, the presenter and the full technical requirements for venues.`)}</p></div>
    <div class="btn-row">${btn(`Visit ${s.name} website`, s.website, "ink", `target="_blank" rel="noopener"`)}</div>
  </div></section>`
    : ""
}

${
  s.gallery.length
    ? `<section class="section section--tight on-dark" id="gallery"><div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">Photographs</p><h2>From the stage</h2></div></div>
    <div class="gallery gallery--${s.gallery.length % 3 === 0 ? "three" : "two"} reveal">${s.gallery
      .map((g) => `<a class="gallery-item" href="${g.src}" data-lightbox-image data-alt="${esc(g.alt)}">${media({ src: g.src, alt: g.alt, ratio: s.galleryRatio || "4/3", sizes: "(min-width: 900px) 33vw, 50vw" })}</a>`)
      .join("")}</div>
  </div></section>`
    : ""
}

${
  s.videos.length
    ? `<section class="section section--tight on-dark" id="watch"><div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">Video</p><h2>Watch ${esc(s.name)}</h2></div></div>
    <div class="video-layout reveal">
      ${wideVideos.length ? `<div class="video-wide">${wideVideos.map((v) => videoFacade(v)).join("")}</div>` : ""}
      ${tallVideos.length ? `<div class="video-tall">${tallVideos.map((v) => videoFacade(v)).join("")}</div>` : ""}
    </div>
  </div></section>`
    : ""
}

${
  s.performances.length
    ? `<section class="section section--tight on-dark"><div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">On stage</p><h2>Previous performances</h2></div>${reviewFlag("Host names — confirm before launch")}</div>
    <ul class="performances reveal">${s.performances.map((pf) => `<li><span class="perf-date">${esc(pf.date)}</span><strong>${esc(pf.city)}</strong><span>${esc(pf.host)}</span></li>`).join("")}</ul>
  </div></section>`
    : ""
}

${faqBlock(arr(s.faqs), { heading: `${s.name}: questions`, cls: "on-dark" })}

<section class="section on-light book-section" id="book">
  <div class="wrap book-grid">
    <div class="reveal">
      <p class="eyebrow">Book this show</p>
      <h2>Bring ${esc(s.name)} to your event</h2>
      <p>Send us your date, city and venue. We will reply with availability and the technical requirements for the show. We can also plan and run the event around it.</p>
      ${s.riderPdf && assetExists(s.riderPdf) ? `<p>${arrowLink("View the technical rider (PDF)", s.riderPdf)}</p>` : ""}
      <div class="direct-wrap">${directContact()}${reviewFlag()}</div>
    </div>
    <div class="form-card reveal">${showForm({ p: "book", selected: s.slug })}</div>
  </div>
</section>

<section class="section section--tight on-dark">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">More productions</p><h2>Other shows</h2></div>${arrowLink("All shows", "/shows/")}</div>
    <ul class="other-shows reveal">${others.map((o) => `<li style="--accent:${o.accent}"><a href="/shows/${o.slug}/"><strong>${esc(o.name)}</strong><span>${esc(o.tagline)}</span>${icons.arrow}</a></li>`).join("")}</ul>
  </div>
</section>`;

  return layout({
    url: `/shows/${s.slug}/`,
    title: s.seoTitle,
    description: s.seoDescription,
    theme: "shows",
    image: s.poster,
    body,
    jsonLd: [{
      "@type": "CreativeWork",
      name: s.name,
      alternateName: s.altNames,
      genre: s.tagline,
      description: s.summary,
      url: abs(`/shows/${s.slug}/`),
      sameAs: s.website ? [s.website] : undefined,
      image: assetExists(s.poster) ? abs(s.poster) : undefined,
      producer: { "@type": "Organization", "@id": ORG_ID, name: site.name, url: site.siteUrl + "/" },
    }, ...(arr(s.faqs).length ? [faqSchema(arr(s.faqs))] : [])],
  });
}

/* ------------------------------------------------- SERVICE AREAS (3 pages) */

function divisionPage(d) {
  const examples = visibleWork.filter((w) => w.category === d.workFilter);
  const real = examples.filter((w) => !w.placeholder);
  const hasWork = !!d.showreel || examples.length > 0;
  const others = areaList().filter((a) => a.href !== `/${d.slug}/`);
  const body = `
<section class="division-hero on-dark">
  <div class="wrap division-hero-grid">
    <div>
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>${esc(d.name)}</span></nav>
      <p class="eyebrow">${esc(d.tag)}</p>
      <h1>${esc(d.name)}</h1>
      <p class="division-line">${esc(d.line)}</p>
      <p class="lede">${esc(d.intro)}</p>
      <div class="btn-row">${btn("Start a project", "#enquire", "solid", `data-preselect-service="${d.slug}"`)}${hasWork ? btn("See the work", `/work/?filter=${d.workFilter}`, "ghost") : ""}</div>
    </div>
    <div class="division-hero-media">${media({ src: d.image, alt: d.imageAlt, ratio: "4/5", label: d.name, eager: true, sizes: "(min-width: 900px) 40vw, 100vw" })}</div>
  </div>
</section>

<section class="section on-dark">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">What we do</p><h2>${esc(d.name)} services</h2></div></div>
    <ul class="offerings reveal">${d.offerings.map((o, i) => `<li><span class="offering-num">${num(i)}</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></li>`).join("")}</ul>
    ${reviewFlag("Service list — confirm scope")}
  </div>
</section>

<section class="section on-light">
  <div class="wrap division-detail">
    <div class="reveal"><h2 class="detail-h">What it helps you achieve</h2><ul class="outcomes">${d.outcomes.map((o) => `<li>${icons.check}<span>${esc(o)}</span></li>`).join("")}</ul></div>
    <div class="reveal"><h2 class="detail-h">What you get</h2><ul class="deliverables">${d.deliverables.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="reveal"><h2 class="detail-h">Suited to</h2><ul class="deliverables">${d.suitedTo.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
  </div>
</section>

${hasWork ? `<section class="section on-dark" id="work">
  <div class="wrap">
    <div class="section-head reveal">
      <div><p class="eyebrow">Work</p><h2>${real.length ? "Selected work" : "Work in progress"}</h2>${real.length ? "" : `<p>We are preparing projects to show here.</p>`}</div>
      ${arrowLink("All work", `/work/?filter=${d.workFilter}`)}
    </div>
    ${
      d.showreel
        ? `<div class="showreel reveal">${videoFacade({ ratio: "16/9", ...d.showreel }, { lightbox: true })}</div>`
        : ""
    }
    <div class="work-row work-row--dark reveal">${examples.slice(0, 6).map((w) => workCard({ ...w, shape: "" })).join("")}</div>
  </div>
</section>` : ""}

<section class="section on-ink">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">Process</p><h2>How a project runs</h2></div></div>
    <div class="reveal">${steps(d.process)}</div>
  </div>
</section>

<section class="section on-light book-section" id="enquire">
  <div class="wrap book-grid">
    <div class="reveal">
      <p class="eyebrow">Enquiry</p>
      <h2>Start your ${esc(d.short === "Events" ? "event" : "project")}</h2>
      <p class="division-line">${esc(d.name)}</p>
      <p>Share a short brief and we will reply with next steps, usually with a few questions and a call.</p>
      <div class="direct-wrap">${directContact()}${reviewFlag()}</div>
    </div>
    <div class="form-card reveal">${projectForm({ p: "page", selected: d.slug })}</div>
  </div>
</section>

${faqBlock(d.faqs, { heading: `${d.name}: questions` })}

<section class="section section--tight on-dark">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">Also from Devansh</p><h2>Other ways to work with us</h2></div></div>
    <ul class="other-shows reveal">${others.map((o) => `<li style="--accent:${o.accent}"><a href="${o.href}"><strong>${esc(o.name)}</strong><span>${esc(o.tag)}</span>${icons.arrow}</a></li>`).join("")}</ul>
  </div>
</section>`;

  return layout({
    url: `/${d.slug}/`,
    title: d.seoTitle,
    description: d.seoDescription,
    theme: "division",
    accent: d.accent,
    image: d.image,
    body,
    jsonLd: [
      {
        "@type": "Service",
        "@id": abs(`/${d.slug}/#service`),
        name: d.name,
        serviceType: d.name,
        description: d.intro,
        url: abs(`/${d.slug}/`),
        image: abs(d.image),
        areaServed: AREA_SERVED,
        audience: { "@type": "Audience", audienceType: d.suitedTo.join(", ") },
        provider: { "@type": "Organization", "@id": ORG_ID, name: site.name, url: site.siteUrl + "/" },
        hasOfferCatalog: { "@type": "OfferCatalog", name: `${d.name} services`, itemListElement: d.offerings.map((o) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: o.title, description: o.text } })) },
      },
      ...(d.faqs?.length ? [faqSchema(d.faqs)] : []),
    ],
  });
}

/* --------------------------------------------------------------------- WORK */

function workPage() {
  const p = pages.work;
  const hasPlaceholders = visibleWork.some((w) => w.placeholder);
  const body = `
<section class="page-hero on-dark">
  <div class="wrap">
    <p class="eyebrow">${esc(p.eyebrow)}</p>
    <h1>${esc(p.headline)}</h1>
    <p class="lede">${esc(p.text)}</p>
  </div>
</section>

<section class="section on-light work-section">
  <div class="wrap">
    <div class="filters" role="group" aria-label="Filter work by type">
      <button type="button" class="filter" data-filter="all" aria-pressed="true">All</button>
      ${categories.filter((c) => visibleWork.some((w) => w.category === c.id)).map((c) => `<button type="button" class="filter" data-filter="${c.id}" aria-pressed="false">${esc(c.label)}</button>`).join("")}
    </div>
    <p class="visually-hidden" id="filterStatus" role="status" aria-live="polite"></p>
    <div class="work-grid" id="workGrid">${visibleWork.map((w) => workCard(w)).join("")}</div>
    ${hasPlaceholders ? `<p class="work-note">${esc(p.placeholderNote)}</p>` : ""}
  </div>
</section>

<section class="section on-dark contact-cta">
  <div class="wrap">
    <div class="section-head section-head--center"><div><h2>Have something similar in mind?</h2></div></div>
    ${enquiryOptions(false)}
  </div>
</section>`;
  return layout({ url: "/work/", title: p.seoTitle, description: p.seoDescription, theme: "work", body });
}

/* -------------------------------------------------------------------- ABOUT */

/** A tap-to-enlarge photo wall (About: press clippings, recognition). */
function photoWall(block, id, cls, tall = false) {
  const items = arr(block?.items).filter((x) => assetExists(x.image));
  if (!items.length) return "";
  return `<section class="section ${cls}" id="${id}">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">${esc(block.eyebrow)}</p><h2>${esc(block.heading)}</h2>${block.text ? `<p>${esc(block.text)}</p>` : ""}</div></div>
    <ul class="photo-wall${tall ? " photo-wall--tall" : ""} reveal">${items
      .map((x) => `<li><a class="gallery-item" href="${x.image}" data-lightbox-image data-alt="${esc(x.alt)}">${media({ src: x.image, alt: x.alt, ratio: tall ? "4/5" : "16/9", sizes: "(min-width: 900px) 25vw, 50vw" })}</a>${x.caption ? `<p class="photo-caption">${esc(x.caption)}</p>` : ""}</li>`)
      .join("")}</ul>
  </div>
</section>`;
}

function aboutPage() {
  const p = pages.about;
  /* Team cards still saying "to be added" stay off the page until real names are in. */
  const team = arr(p.team).filter((t) => t.name && !/to be added/i.test(t.name));
  const f = p.founder;
  const body = `
<section class="page-hero on-dark">
  <div class="wrap about-hero">
    <div>
      <p class="eyebrow">${esc(p.eyebrow)}</p>
      <h1>${esc(p.headline)}</h1>
      <p class="lede">${esc(p.intro)}</p>
    </div>
    ${media({ src: p.image, alt: p.imageAlt, ratio: "4/3", label: site.name, eager: true })}
  </div>
</section>

<section class="section on-light">
  <div class="wrap story">
    ${p.story.map((b) => `<div class="story-block reveal"><h2>${esc(b.heading)}</h2><div class="prose">${paras(b.text)}</div></div>`).join("")}
  </div>
</section>

<section class="section on-dark areas">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">What we do</p><h2>${esc(p.areasHeading)}</h2></div></div>
    <div class="reveal">${areaCards()}</div>
  </div>
</section>

<section class="section on-light identity">
  <div class="wrap identity-grid">
    <div class="reveal">
      <p class="eyebrow">${esc(p.identity.eyebrow)}</p>
      <h2>${esc(p.identity.heading)}</h2>
      <p class="lede">${esc(p.identity.text)}</p>
      <div class="identity-logo">${logoImg(site.logoDark, "identity-logo-img", false)}</div>
    </div>
    <div class="reveal">
      <ol class="cues">${p.identity.cues.map((c, i) => `<li><span class="step-num">${num(i)}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></li>`).join("")}</ol>
      <ul class="swatches" aria-label="Brand colours">${p.identity.colours.map((c) => `<li><span class="swatch" style="background:${c.hex}"></span><strong>${esc(c.name)}</strong><span>${esc(c.hex)} · ${esc(c.note)}</span></li>`).join("")}</ul>
    </div>
  </div>
</section>

<section class="section on-dark founder" id="founder">
  <div class="wrap founder-grid">
    <div class="founder-photo reveal">${media({ src: f.image, alt: f.imageAlt, ratio: "4/5", label: f.name, note: "Portrait to be added" })}</div>
    <div class="reveal">
      <p class="eyebrow">${esc(f.eyebrow)}</p>
      <h2>${esc(f.name)}</h2>
      <p class="founder-role">${esc(f.role)}</p>
      <div class="prose">${paras(f.text)}</div>
      <ul class="role-chips">${f.roles.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    </div>
  </div>
</section>

${photoWall(p.press, "press", "on-light", true)}
${photoWall(p.recognition, "recognition", "on-dark")}

${
  team.length
    ? `<section class="section section--tight on-dark team-section">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">Team</p><h2>Who leads each area</h2></div>${reviewFlag("Team names to be added")}</div>
    <ul class="team reveal">${team.map((t) => `<li><span class="team-avatar" aria-hidden="true"></span><strong>${esc(t.name)}</strong><span>${esc(t.role)}</span></li>`).join("")}</ul>
  </div>
</section>`
    : ""
}

<section class="section on-light">
  <div class="wrap">
    <div class="section-head reveal"><div><p class="eyebrow">How we work</p><h2>What clients and organisers can expect</h2></div></div>
    <ul class="principles reveal">${p.principles.map((x) => `<li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join("")}</ul>
    <div class="btn-row btn-row--spaced reveal">${btn("Start a project", "/contact/#start-a-project", "ink")}${btn("Book a show", "/contact/#book-a-show", "ghost")}</div>
  </div>
</section>
${faqBlock(p.faqs, { heading: "About Devansh: questions", cls: "on-dark" })}`;
  return layout({
    url: "/about/",
    title: p.seoTitle,
    description: p.seoDescription,
    theme: "about",
    image: f.image,
    body,
    jsonLd: [
      { "@type": "AboutPage", name: p.seoTitle, url: abs("/about/"), about: { "@id": ORG_ID } },
      orgSchema(),
      { "@type": "Person", "@id": abs("/about/#founder"), name: f.name, jobTitle: f.jobTitle, image: abs(f.image), worksFor: { "@id": ORG_ID }, sameAs: (f.profiles && f.profiles.length ? f.profiles : site.contact.instagram?.url ? [site.contact.instagram.url] : undefined), description: f.text[0] },
      faqSchema(p.faqs),
    ],
  });
}

/* ------------------------------------------------------------------ CONTACT */

function contactPage() {
  const p = pages.contact;
  const body = `
<section class="page-hero page-hero--compact on-dark">
  <div class="wrap">
    <p class="eyebrow">${esc(p.eyebrow)}</p>
    <h1>${esc(p.headline)}</h1>
    <p class="lede">${esc(p.text)}</p>
  </div>
</section>

<section class="section section--flush on-light contact-section">
  <div class="wrap">
    <div class="enquiry-tabs" role="tablist" aria-label="Type of enquiry">
      <button type="button" role="tab" id="tab-show" aria-controls="book-a-show" aria-selected="true" class="enquiry-tab"><small>${esc(p.showForm.tabNote)}</small>${esc(p.showForm.tab)}</button>
      <button type="button" role="tab" id="tab-project" aria-controls="start-a-project" aria-selected="false" class="enquiry-tab"><small>${esc(p.projectForm.tabNote)}</small>${esc(p.projectForm.tab)}</button>
    </div>

    <div class="contact-grid">
      <div class="contact-panels">
        <section class="form-card enquiry-panel" id="book-a-show" role="tabpanel" aria-labelledby="tab-show" tabindex="-1">
          <h2>${esc(p.showForm.heading)}</h2><p>${esc(p.showForm.text)}</p>
          ${showForm({ p: "show" })}
        </section>
        <section class="form-card enquiry-panel" id="start-a-project" role="tabpanel" aria-labelledby="tab-project" tabindex="-1">
          <h2>${esc(p.projectForm.heading)}</h2><p>${esc(p.projectForm.text)}</p>
          ${projectForm({ p: "project" })}
        </section>
      </div>
      <aside class="contact-aside">
        <h2>${esc(p.direct.heading)}</h2>
        <p>${esc(p.direct.text)}</p>
        ${directContact()}
        ${reviewFlag("Email, phone and WhatsApp — review before launch")}
      </aside>
    </div>
  </div>
</section>`;
  return layout({ url: "/contact/", title: p.seoTitle, description: p.seoDescription, theme: "contact", body });
}

function privacyPage() {
  const p = pages.privacy;
  const { email } = site.contact;
  const body = `
<section class="page-hero page-hero--compact on-dark">
  <div class="wrap"><p class="eyebrow">${esc(p.updated)}</p><h1>${esc(p.headline)}</h1></div>
</section>
<section class="section on-light">
  <div class="wrap legal">
    ${p.sections.map((x) => `<h2>${esc(x.heading)}</h2><div class="prose">${paras(x.text)}</div>`).join("")}
    <h2>Contact</h2><div class="prose"><p>${esc(site.name)} · <a href="mailto:${esc(email)}">${esc(email)}</a> · ${esc(site.contact.phoneDisplay)}</p></div>
    ${reviewFlag("Privacy text — review before launch")}
  </div>
</section>`;
  return layout({ url: "/privacy-policy/", title: p.seoTitle, description: p.seoDescription, theme: "contact", body });
}

/* --------------------------------------------------------------------- BLOG */

function postCard(p) {
  return `<article class="post-card">
    <a href="/blog/${p.slug}/">
      ${media({ src: p.image, alt: p.imageAlt || "", ratio: "16/10", label: p.title, note: p.category || "Story", sizes: "(min-width: 900px) 33vw, 100vw" })}
      <div class="post-card-body">
        <p class="post-meta">${esc(p.category || "")}${p.category && p.date ? " · " : ""}<time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time></p>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary || "")}</p>
      </div>
    </a>
  </article>`;
}

function blogIndexPage() {
  const p = pages.blog;
  const body = `
<section class="page-hero on-dark">
  <div class="wrap">
    <p class="eyebrow">${esc(p.eyebrow)}</p>
    <h1>${esc(p.headline)}</h1>
    <p class="lede">${esc(p.text)}</p>
  </div>
</section>
<section class="section on-light">
  <div class="wrap"><div class="post-grid">${posts.map(postCard).join("")}</div></div>
</section>`;
  return layout({
    url: "/blog/", title: p.seoTitle, description: p.seoDescription, theme: "work", body,
    jsonLd: [{ "@type": "Blog", name: `${site.name} — ${p.headline}`, url: abs("/blog/"), publisher: { "@id": ORG_ID }, blogPost: posts.map((x) => ({ "@type": "BlogPosting", headline: x.title, url: abs(`/blog/${x.slug}/`), datePublished: x.date })) }],
  });
}

function postPage(post) {
  const faqs = arr(post.faqs).filter((f) => f.q && f.a);
  const related = posts.filter((x) => x.slug !== post.slug).slice(0, 3);
  const author = post.author || pages.about.founder.name;
  const body = `
<article>
<section class="page-hero on-dark post-hero">
  <div class="wrap post-wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/blog/">${esc(pages.blog.navLabel || "Stories")}</a><span aria-hidden="true">/</span><span>${esc(post.category || "Story")}</span></nav>
    <h1>${esc(post.title)}</h1>
    ${post.summary ? `<p class="lede">${esc(post.summary)}</p>` : ""}
    <p class="post-meta">By ${esc(author)} · <time datetime="${esc(post.date)}">${esc(fmtDate(post.date))}</time></p>
  </div>
</section>
<section class="section on-light">
  <div class="wrap post-wrap">
    ${assetExists(post.image) ? `<div class="post-cover">${media({ src: post.image, alt: post.imageAlt || "", ratio: "16/9", eager: true, sizes: "(min-width: 900px) 760px, 100vw" })}</div>` : ""}
    <div class="prose post-body">${renderBody(post.body)}</div>
  </div>
</section>
</article>
${faqBlock(faqs, { heading: "Questions" })}
${related.length ? `<section class="section section--tight on-dark"><div class="wrap"><div class="section-head"><div><p class="eyebrow">More stories</p><h2>Keep reading</h2></div>${arrowLink("All stories", "/blog/")}</div><div class="post-grid post-grid--dark">${related.map(postCard).join("")}</div></div></section>` : ""}`;
  return layout({
    url: `/blog/${post.slug}/`,
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.summary || plain(post.body).slice(0, 155),
    theme: "work",
    image: post.image,
    body,
    jsonLd: [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.summary || undefined,
        datePublished: post.date,
        dateModified: post.updated || post.date,
        image: assetExists(post.image) ? abs(post.image) : abs(site.shareImage),
        author: author === site.name ? { "@type": "Organization", "@id": ORG_ID, name: site.name } : { "@type": "Person", name: author, ...(author === pages.about.founder.name ? { "@id": abs("/about/#founder") } : {}) },
        publisher: { "@id": ORG_ID },
        mainEntityOfPage: abs(`/blog/${post.slug}/`),
        articleSection: post.category || undefined,
      },
      ...(faqs.length ? [faqSchema(faqs)] : []),
    ],
  });
}

function notFoundPage() {
  const p = pages.notFound;
  const body = `
<section class="page-hero on-dark not-found">
  <div class="wrap">
    <p class="eyebrow">404</p>
    <h1>${esc(p.headline)}</h1>
    <p class="lede">${esc(p.text)}</p>
    <div class="btn-row">${btn("Home", "/", "solid")}${btn("Live Shows", "/shows/", "ivory")}${btn("Contact", "/contact/", "ghost")}</div>
  </div>
</section>`;
  return layout({ url: "/404.html", title: p.seoTitle, description: p.seoDescription, theme: "shows", body, noindex: true });
}

/* -------------------------------------------------------------------- build */

function write(rel, html) {
  const out = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

/* Empty dist/ rather than deleting it, so a preview server or open folder
 * window holding it does not make the build fail on Windows. */
fs.mkdirSync(DIST, { recursive: true });
for (const f of fs.readdirSync(DIST)) fs.rmSync(path.join(DIST, f), { recursive: true, force: true });
fs.cpSync(path.join(SRC, "assets"), path.join(DIST, "assets"), { recursive: true });

const routes = ["/", "/shows/", ...shows.map((s) => `/shows/${s.slug}/`), ...divisions.map((d) => `/${d.slug}/`), "/work/", "/about/", "/contact/", "/privacy-policy/", ...(posts.length ? ["/blog/", ...posts.map((p) => `/blog/${p.slug}/`)] : [])];

write("index.html", homePage());
write("shows/index.html", showsIndexPage());
shows.forEach((s) => write(`shows/${s.slug}/index.html`, showPage(s)));
divisions.forEach((d) => write(`${d.slug}/index.html`, divisionPage(d)));
write("work/index.html", workPage());
write("about/index.html", aboutPage());
write("contact/index.html", contactPage());
write("privacy-policy/index.html", privacyPage());
if (posts.length) {
  write("blog/index.html", blogIndexPage());
  posts.forEach((p) => write(`blog/${p.slug}/index.html`, postPage(p)));
}
write("404.html", notFoundPage());
const TODAY = new Date().toISOString().slice(0, 10);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((r) => `  <url><loc>${site.siteUrl}${r}</loc><lastmod>${TODAY}</lastmod></url>`).join("\n")}\n</urlset>\n`);

/* Search engines and AI assistants are welcome to read the whole site. */
const aiBots = ["Googlebot", "Bingbot", "Google-Extended", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Applebot-Extended"];
write("robots.txt", `User-agent: *\nAllow: /\n\n${aiBots.map((b) => `User-agent: ${b}\nAllow: /`).join("\n\n")}\n\nSitemap: ${site.siteUrl}/sitemap.xml\n`);

/* llms.txt — a plain-text summary AI assistants can read in one go (llmstxt.org). */
const allFaqs = [...pages.about.faqs, ...pages.shows.faqs, ...divisions.flatMap((d) => d.faqs || [])];
const loc = site.location?.city ? `${site.location.city}${site.location.region ? ", " + site.location.region : ""}, India` : "India";
write("llms.txt", `# ${site.name}

> ${site.name} (formerly Devansh Entertainment) is a creative company based in ${loc}, serving clients across India and internationally, founded in 2020 by Mohit Shewani. It creates live devotional, cultural and patriotic stage shows (more than 1,000 performed), AI films, film/video/stage production, and manages events. Tagline: "We create experiences."

Website: ${site.siteUrl}/
Contact: ${site.contact.email} · ${site.contact.phoneDisplay}${site.contact.whatsappNumber ? " (also WhatsApp)" : ""}
Bookings and project enquiries: ${site.siteUrl}/contact/

## Live shows
${shows.map((s) => `- [${s.name}](${site.siteUrl}/shows/${s.slug}/)${s.altNames ? ` (also known as ${s.altNames.join(", ")})` : ""}: ${s.summary}`).join("\n")}

## Services
${divisions.map((d) => `- [${d.name}](${site.siteUrl}/${d.slug}/): ${d.line} Includes ${d.offerings.map((o) => o.title.toLowerCase()).join("; ")}.`).join("\n")}

${posts.length ? `## Stories\n${posts.map((p) => `- [${p.title}](${site.siteUrl}/blog/${p.slug}/)${p.summary ? `: ${p.summary}` : ""}`).join("\n")}\n\n` : ""}## Company
- [About ${site.name} and founder Mohit Shewani](${site.siteUrl}/about/)
- [Portfolio: shows, AI films, production and events](${site.siteUrl}/work/)

## Questions and answers
${allFaqs.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}
`);

/* Netlify headers: long caching for images/video, short for pages, basic security. */
write("_headers", `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN

/assets/img/*
  Cache-Control: public, max-age=2592000

/assets/video/*
  Cache-Control: public, max-age=2592000

/assets/css/*
  Cache-Control: public, max-age=86400, must-revalidate

/assets/js/*
  Cache-Control: public, max-age=86400, must-revalidate
`);
/* Redirects (Netlify reads this file).
 * 1. Pages of the old devanshentertainment.com site → their closest new page.
 * 2. Anything else on the old domain → the same path on the new domain.
 * The old-domain rules only take effect once that domain is added to this
 * Netlify site as a domain alias. */
const oldPaths = [
  ["/about", "/about/"], ["/our-shows", "/shows/"], ["/founder", "/about/#founder"], ["/blog", posts.length ? "/blog/" : "/"],
  ["/media-mentions", "/about/"], ["/contact", "/contact/"], ["/privacy-policy", "/privacy-policy/"], ["/page", "/"],
  ["/creative-services/*", "/production/"],
];
const oldHosts = site.oldDomain ? [`https://${site.oldDomain}`, `https://www.${site.oldDomain}`, `http://${site.oldDomain}`, `http://www.${site.oldDomain}`] : [];
write("_redirects", [
  "# Editing dashboard (Pages CMS)",
  "/admin  https://app.pagescms.org  302",
  "",
  "# Renamed show: Nation First is now Rashtra Sarvopari",
  "/shows/nation-first  /shows/rashtra-sarvopari/  301",
  "/shows/nation-first/  /shows/rashtra-sarvopari/  301",
  "",
  "# Old page addresses on this domain",
  ...oldPaths.filter(([from]) => !["/about", "/contact", "/privacy-policy", ...(posts.length ? ["/blog"] : [])].includes(from)).map(([from, to]) => `${from}  ${to}  301`),
  "",
  "# Old domain → new domain (page by page, then everything else)",
  ...oldHosts.flatMap((h) => [...oldPaths.map(([from, to]) => `${h}${from}  ${site.siteUrl}${to}  301!`), `${h}/*  ${site.siteUrl}/:splat  301!`]),
  "",
].join("\n"));

/* GitHub Pages ignores _redirects and _headers: write small forwarding pages for old addresses. */
if (process.env.GITHUB_ACTIONS) {
  const stubs = [["admin", "https://app.pagescms.org"], ["shows/nation-first", "/shows/rashtra-sarvopari/"], ["our-shows", "/shows/"], ["founder", "/about/#founder"], ["media-mentions", "/about/"], ["page", "/"], ["creative-services", "/production/"]];
  for (const [from, to] of stubs) write(`${from}/index.html`, `<!DOCTYPE html><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><a href="${to}">This page has moved.</a>`);
  write("CNAME", new URL(site.siteUrl).hostname + "\n");
}

console.log(`Built ${routes.length + 1} pages into dist/`);
if (site.reviewMode) console.log("Review mode is ON — review markers are visible. Turn off 'Show yellow review markers' in Site settings (content/settings/site.json) before launch.");
[...new Set(warnings)].forEach((w) => console.warn("  ! " + w));

/* Event registration pages (plain files, copied as they are). */
fs.cpSync(path.join(ROOT, "events"), path.join(DIST, "events"), { recursive: true });
