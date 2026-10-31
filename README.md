# Devansh Creative Arts — website

This is the rebranded website for **Devansh Entertainment → Devansh Creative Arts** (devanshcreativearts.com).
It was built from the earlier `devansh-website/` folder, which has not been changed.

Pages:

| Page | Address |
|---|---|
| Home (four service areas, selected shows and AI films, a note on the rename) | `/` |
| Live Shows, plus one page for each of the 5 shows | `/shows/`, `/shows/<show>/` |
| AI Film Making | `/ai-film-making/` |
| Production | `/production/` |
| Event Management | `/event-management/` |
| Work (portfolio with filters: Live Shows, AI Films, Production, Events) | `/work/` |
| About (story, founder, team) | `/about/` |
| Contact (two forms: Book a Show / Start a Project) | `/contact/` |
| Privacy policy | `/privacy-policy/` |

It is a plain static site: no database, no framework.
It has **not** been published, and devanshcreativearts.com is not connected to it.

---

## 1. Preview it

```bash
node build.mjs
```

```bash
python -m http.server 8899 --directory dist
```

Then open http://localhost:8899. In Claude Code the launch config is called `devansh-creative-arts`. On Windows you can also double-click `build.bat`.

## 2. Edit it

**Most edits happen in the dashboard (Pages CMS). See `EDITING-GUIDE.md`.** All text, photos, shows, services, portfolio items, blog posts and settings are JSON files in `content/`, described for the dashboard in `.pages.yml`:

| To change… | File (or dashboard menu) |
|---|---|
| Contact details, location, menu, SEO codes, review mode, logo | `content/settings/site.json` (Site settings) |
| A show | `content/shows/<show>.json` (Live shows) |
| AI Film Making, Production, Event Management | `content/services/<service>.json` (Services) |
| Portfolio tiles | `content/work.json` (Portfolio) |
| Blog articles | `content/blog/*.json` (Stories) |
| Words on each page | `content/pages/*.json` (Page: …) |
| Colours and typefaces | top of `src/assets/css/style.css` |

If you edit a JSON file by hand, keep the quotes and commas valid; `node build.mjs` stops with an error if a file is broken.

## Brand (from the DEVANSH Brand Identity System deck)

- **Colours:** Creative Orange `#F4511E`, Signature Black `#101010`, Warm Ivory `#F4F2EE` and Pure White, set at the top of `style.css`.
- **Fonts:** Montserrat ExtraBold/Bold for headings, Inter for body text (loaded from Google Fonts).
- **Logo files in `src/assets/img/brand/`:**
  - `logo-light` (on dark backgrounds; used in the header and footer)
  - `logo-dark` (on light backgrounds; used on About)
  - `logo-white`, `logo-black`, `logo-orange` (single-colour versions)
  - `icon-512.png`, `apple-touch-icon.png`, `favicon.ico`, `favicon-48.png` (made from the D mark)
  - `share.jpg` (the WhatsApp/social preview image)
- **Copy from the deck:**
  - "We create experiences." (home hero)
  - "Live experiences · Film · Music · Creative productions"
  - "The spark behind every creation." and the brand description (home)
  - The logo rationale and colour swatches (About › Brand identity)
- **Deck usage rules:** never retype, stretch or recolour the logo; keep it at least 180 px wide on screen. The header logo is 185–199 px wide.

Each service area has a small accent colour, used for numbers and tags only (`accent` in `content/services/*.json`). Buttons and calls to action always use Creative Orange.

## 3. Content still needed: placeholders to replace

Search the `content` folder for **REVIEW**. While `reviewMode: true` is set, yellow markers show the same items on the pages.

**Brand**
1. **Logo files.** The logo, icons and colours come from the brand deck (`DEVANSH BAND DECK.pdf`). The deck only contains PNG images of the logo; the largest is about 1,300 px wide. The deck itself says a clean vector master is still to come ("Vector rebuild from approved original artwork"). When the agency delivers SVG/PDF masters, replace the files in `src/assets/img/brand/` and keep the same file names.
2. **Email on the new domain.** The contact email is still `devanshentertainment.business@gmail.com`. Once a mailbox exists (for example hello@devanshcreativearts.com), update it in Site settings (`content/settings/site.json`).
3. **Phone, WhatsApp and Instagram.** These were copied from the current website. Confirm each one. Is there a new Instagram handle for the company?

**New service areas** (`content/services/*.json`)
4. **Scope.** The service lists on AI Film Making, Production and Event Management describe a typical scope. Remove anything you do not offer.
5. **Showreels.** Each of the three pages has a marked "Showreel to be added" slot. Add a YouTube or Google Drive video to `showreel`.
6. **Production work.** The two Bhajan Clubbing reels are real. The other two production tiles are placeholders: a brand film, and a branding or campaign project.
7. **Events work.** All three event tiles are placeholders. Add real events you have managed, with photographs, or set `showPlaceholders: false` in Site settings (`content/settings/site.json`) to hide every placeholder.

**About** (`content/pages/*.json`)
8. **Team.** Three "Name to be added" cards for the AI, Production and Events leads. Fill them in, or empty the `team` list to hide that section.
9. **Rename year.** The About intro says the new name was taken "in 2026". Correct it if needed.

**Location.** `location.city` (and address, if you want it public) in Site settings (`content/settings/site.json`). Local search results need it.

**Figures used.** Confirm each one is still accurate:
10. 1,000+ live shows; founded 2020; 5 touring productions; Krishnayan 25+ shows and a 23-member band; Journey of Sindhis 16 artists. The live site also shows an "International Shows" counter. It is not used here because no number was supplied.

**Carried over from the earlier site** (still open):
11. Gatha Shri Ram and Nation First have no photos or video yet.
12. Krishnayan uses show artwork, not stage photos.
13. Journey of Sindhis lists host names under previous performances. Confirm you are happy to list them.
14. AI films play from Google Drive. Keep those files shared as "Anyone with the link".

When everything is signed off, set **`reviewMode: false`** in Site settings (`content/settings/site.json`) and rebuild.

## 4. Enquiry forms

- **show-enquiry** asks for the show, event date, city, venue and contact details.
- **project-enquiry** asks for the service (AI Film Making / Production / Event Management / several), a brief, a timeline and contact details.

In local preview the forms validate and show their confirmation message, but they send nothing. On Netlify they work as soon as the site is deployed. On any other host, set `forms.provider` to `"endpoint"` in Site settings (`content/settings/site.json`) and paste in a Formspree (or similar) address.

## Search, AI assistants and launch

**`LAUNCH-AND-SEO-PLAN.md`** is the full guide: putting the site on devanshcreativearts.com, Google setup, and visibility in AI assistants. The build also writes these files into `dist/`:

- `sitemap.xml`
- `robots.txt`
- `llms.txt`
- `_redirects`, which sends old pages and the old domain to the new pages
- `_headers`

Add the city in `location`, plus the analytics and verification codes, in Site settings (`content/settings/site.json`).

## 5. Moving from devanshentertainment.com (when you are ready)

1. Deploy the `dist` folder (Netlify: build `node build.mjs`, publish `dist`, as set in `netlify.toml`) and connect **devanshcreativearts.com**.
2. Keep **devanshentertainment.com** registered. Point it at the new site with a **301 redirect** for every path, so existing links, Google results and WhatsApp shares keep working.
3. `dist/_redirects` already sends the old `/creative-services/` page to `/production/`. Show pages keep their old addresses (`/shows/<show>/`).
4. Update the domain on Instagram, Google Business Profile, YouTube and WhatsApp Business, and on printed material.
5. The home page already tells visitors "Devansh Entertainment is now Devansh Creative Arts". The footer and search data mention "formerly Devansh Entertainment". Remove `formerly` in Site settings (`content/settings/site.json`) after a year or so.

## Folder map

```
content/        all text and settings (edit these)
src/assets/     images, video, documents, styles, script
build.mjs       turns content + assets into the site
dist/           the generated site (do not edit; it is rebuilt each time)
tools/          media preparation script (prepare-media.py)
```
