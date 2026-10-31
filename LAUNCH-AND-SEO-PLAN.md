# Devansh Creative Arts — launch, SEO and AI-search plan

Three parts:

1. Putting the site on **devanshcreativearts.com** (about an hour, once).
2. Getting found on **Google** (set up once, then a monthly routine).
3. Getting recommended by **AI assistants**: ChatGPT, Gemini, Google AI Overviews, Perplexity and Copilot.

Everything already built into the website is marked ✅. Everything that needs you (an account, a login, real-world information) is marked ☐.

---

## Part 1 — Putting the website on your domain

The website is a set of ready-made files in `dist/`. It needs a host and your domain pointed at that host.

**Recommended host: Netlify.** You already have a Netlify account: the older `devansh-entertainment` site is linked to it. Netlify is free at this size, gives free HTTPS, and receives the enquiry forms without extra setup.

### Step 1 — Create the site on Netlify ☐
Choose one way:

- **A. Easiest.** Log in at app.netlify.com → *Add new site* → *Deploy manually* → drag the `devansh-creative-arts/dist` folder onto the page.
- **B. I do it from here.** You log in to Netlify once on this computer, and I run the deploy command. Every later update is then one command.
- **C. Best long-term.** Put the project on GitHub and connect it to Netlify. Every change then publishes itself (build command `node build.mjs`, publish folder `dist`, already set in `netlify.toml`).

Netlify gives the site a temporary address like `devansh-creative-arts.netlify.app`. Check everything there first.

### Step 2 — Connect devanshcreativearts.com ☐
In Netlify: *Site configuration → Domain management → Add a domain* → `devanshcreativearts.com`. Then, at the company you bought the domain from (GoDaddy, Hostinger, Namecheap, BigRock…), do **one** of these:

| Option | What to change at the registrar |
|---|---|
| **Netlify DNS** (simplest) | Replace the domain's nameservers with the four Netlify shows you |
| **Keep the registrar's DNS** | `A` record for `@` → `75.2.60.5` and `CNAME` for `www` → `your-site.netlify.app` |

Use Netlify DNS only if no email is set up on that domain yet. If you choose it, recreate any existing email records (MX) in Netlify.

Changes take from a few minutes to a few hours. Netlify then issues the HTTPS certificate automatically. Set **devanshcreativearts.com** (without www) as the primary domain.

### Step 3 — Point the old domain at the new site ☐
**This keeps your Google ranking and every old link working.**

1. In the same Netlify site, add `devanshentertainment.com` as a **domain alias**.
2. Change devanshentertainment.com's DNS the same way as in Step 2. It currently points to Framer.
3. That's all: the website already contains the redirects (`dist/_redirects`). Each old page goes permanently (301) to its new page:

| Old page | New page |
|---|---|
| /about | /about/ |
| /our-shows | /shows/ |
| /founder | /about/#founder |
| /contact | /contact/ |
| /blog, /media-mentions | home page, About |
| anything else | same path on the new domain |

4. Then cancel the Framer plan. **Keep renewing devanshentertainment.com for at least 2 years.**

### Step 4 — Forms and email ☐
- **Form alerts.** Netlify → *Forms* → turn on email notifications for `show-enquiry` and `project-enquiry`.
- **New mailbox.** Create one on the new domain, e.g. `hello@devanshcreativearts.com` (Google Workspace, Zoho Mail or the registrar's email).
- **Update the site.** Put the new address in Site settings (dashboard), rebuild and redeploy.

### Step 5 — Final switches before launch ☐
- Fill in the placeholders listed in `README.md` section 3. The most important is **`location.city`** in Site settings (dashboard): local search needs it.
- In Site settings (dashboard), untick "Show yellow review markers" and save; the site republishes itself.

---

## Part 2 — Google SEO

### Already built into the website ✅
- **Titles and descriptions.** Every page has its own title (under about 65 characters) and description (under 160), written for real search phrases: "AI film making", "event management", "live bhajan concert", "Sindhi live musical".
- **One H1 per page, clean addresses.** Plus a sitemap with dates, robots.txt, and the 404 page kept out of search results.
- **Structured data (schema.org)**, which Google reads directly:
  - Organization / EntertainmentBusiness: founder, founding year, contact, "formerly Devansh Entertainment", services
  - Person (Mohit Shewani)
  - Service, one per service page, with its full list of offerings
  - CreativeWork for each show, including other spellings: *Gatha Shree Ram Mandir Ki*, *Krishnaayan*, *Rashtra Sarvopari*
  - FAQPage on 5 pages
  - BreadcrumbList on all inner pages
- **Visible FAQ sections** on Shows, AI Film Making, Production, Event Management and About. These answers are the ones Google and AI assistants quote.
- **Speed.** Compressed WebP images, lazy loading, the first image preloaded, videos that only load when pressed, caching headers. These help Core Web Vitals, which is a ranking factor.
- **Mobile.** Mobile-friendly layout with no sideways scrolling; checked at phone width.
- **Social previews.** Share image and Open Graph tags, so WhatsApp, Facebook and LinkedIn previews show the logo.
- **Redirects** from the old domain (Part 1, Step 3).
- **Privacy policy page.** It's a trust signal, and needed before running Google Ads.

### Set up once (week 1) ☐
1. **Google Search Console** (search.google.com/search-console). Add a *Domain* property for devanshcreativearts.com and verify with the DNS TXT record it gives you. Then:
   - *Sitemaps* → submit `sitemap.xml`
   - *URL inspection* → request indexing for the home page and the four main service pages
   - Add devanshentertainment.com as a property too, then use **Settings → Change of address** to tell Google you moved
2. **Google Business Profile** (business.google.com). This is the single biggest factor for showing on Google Maps and the right-hand panel when people search your name.
   - Name: *Devansh Creative Arts*. Primary category: *Entertainment agency*. Add *Event management company* and *Video production service*.
   - Same address and phone as on the website, and the website link.
   - At least 15 photos: shows, crowd, team, logo. Plus a post for each show.
   - Add the profile link to `profiles` in Site settings (dashboard).
3. **Bing Webmaster Tools** (bing.com/webmasters). Use *Import from Google Search Console*. Bing results power ChatGPT search and Copilot.
4. **Google Analytics 4.** Create a property and paste the ID (`G-…`) into `analytics.ga4` in Site settings (dashboard). In GA4, mark "form submission" as a key event.

### Reputation and links ☐
Google ranks a small business mainly by how many trusted places mention and link to it.

- **Reviews.** After every show, film or event, send the organiser your Google review link. Aim for 2–4 new reviews a month, and reply to every one.
- **Same details everywhere.** Use the same name, phone and website on Instagram, YouTube, Facebook, LinkedIn, JustDial, Sulekha, IndiaMART and wedding/event directories. Change "Devansh Entertainment" to "Devansh Creative Arts" everywhere it appears.
- **Links from hosts.** Ask associations, temples, colleges and companies that booked a show to link to your show page from their event page or news post. These are the best links you can get.
- **Press.** Send a short "Devansh Entertainment becomes Devansh Creative Arts, launches AI film studio" note to local newspapers, Sindhi community media and event-industry sites. List real coverage on the About page.

### Monthly content routine ☐
Fresh, specific pages are how you rank for more searches. One or two a month is enough:

- **Show-and-occasion pages:** "Janmashtami show — Krishnayan", "Independence Day programme — Nation First", "Cheti Chand event — Journey of Sindhis". Publish them 6–8 weeks before the festival.
- **Case studies** of real projects: the brief, what you made, photos or video, the client's words (with permission). Start with *The Partition Chronicles*.
- **City pages,** only for cities where you have actually performed or worked, each with real photos from that city.
- **YouTube.** Upload every film and show highlight with full descriptions and a link back to the right page. YouTube videos appear in Google results and are heavily used by AI assistants.

---

## Part 3 — AI assistants

AI assistants such as ChatGPT, Gemini, AI Overviews, Perplexity and Copilot recommend a company when they can find clear, consistent facts about it on its own site and confirm them elsewhere.

### Already built into the website ✅
- **`llms.txt`** at devanshcreativearts.com/llms.txt: a plain summary of the company, every show (with other spellings), every service and all FAQ answers, in the format AI tools read.
- **`robots.txt` allows** Google, Bing, OpenAI (GPTBot, OAI-SearchBot), Anthropic (ClaudeBot), Perplexity, Google-Extended and Apple to read the site.
- **Question-and-answer content** in plain sentences ("Who founded Devansh Creative Arts?", "What is AI film making?"). Assistants lift these answers almost word for word.
- **Structured data** that links the company, founder, services, shows and old name together as one identity.
- **Facts written as facts:** founded 2020, 1,000+ shows, five productions, the founder's name. Assistants repeat what they can confirm, so keep these identical everywhere.

### Your part ☐
1. **One description, everywhere.** Use this line in every bio (Instagram, YouTube, LinkedIn, Google Business Profile, directories):
   > Devansh Creative Arts (formerly Devansh Entertainment) — live devotional & cultural shows, AI films, production and event management. Founded 2020 by Mohit Shewani. 1,000+ shows.
2. **LinkedIn company page and a YouTube channel**, both named Devansh Creative Arts and linking to the website. Add both links to `profiles` in Site settings (dashboard).
3. **Wikidata entry** for the company (and for Mohit Shewani), once there are two or three independent press mentions to cite. AI systems lean heavily on it.
4. **Be talked about in real places:** news coverage, event listings, partner websites, community forums. AI search mostly cites third-party pages, not only your own.
5. **Check every month.** Ask ChatGPT, Gemini and Perplexity these questions and note whether Devansh appears:
   - "Who can perform a live Krishna musical for a Janmashtami event in India?"
   - "Sindhi cultural show for a community event"
   - "AI film making company for a documentary in India"
   - "Event management with live devotional show"
   - "What is Devansh Creative Arts?"

   If an answer is wrong or missing, the fix is usually a clearer page or FAQ on the site plus one more outside mention.

---

## What to expect

| When | What usually happens |
|---|---|
| Week 1–2 | Site indexed; searching your name shows the new site; old-domain links redirect |
| Month 1–2 | Google Business Profile appears for name searches; first review stars |
| Month 3–6 | Rankings for show names and "AI film making / event management + city" phrases; first AI-assistant mentions |
| 6 months + | Steady enquiries from search, if the reviews, links and monthly content keep going |

No one can honestly guarantee a #1 position on Google or a mention by a particular AI. Consistent facts, real reviews, outside links and regular, specific content are what reliably move both.
