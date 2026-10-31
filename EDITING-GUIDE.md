# Editing the Devansh Creative Arts website

You edit the site in a web dashboard called **Pages CMS**. You don't need to touch any code.

**How it works:** you change something in the dashboard and press **Save**. The change is stored in the site's GitHub repository, and Netlify rebuilds and publishes the website, usually within 1–2 minutes.

```
Pages CMS (you edit)  →  GitHub (stores every version)  →  Netlify (publishes devanshcreativearts.com)
```

---

## Signing in

1. Go to **https://app.pagescms.org**. Once the site is live you can also use **devanshcreativearts.com/admin**, which forwards there.
2. Click **Sign in with GitHub**.
3. Choose the repository **devansh-creative-arts**.

**The first time only:** Pages CMS asks to install its GitHub app. Allow it for the `devansh-creative-arts` repository only.

**Giving someone else access:** in Pages CMS, open *Settings → Collaborators* and invite them by email. They don't need a GitHub account.

---

## What you can edit

| In the left menu | What it controls |
|---|---|
| **Stories (blog)** | Articles at /blog/. The **Stories** menu item appears automatically once the first article is published |
| **Live shows** | One entry per show: text, photos, videos, figures, FAQs, Google title |
| **Services** | The AI Film Making, Production and Event Management pages |
| **Portfolio (Our Work)** | All portfolio tiles. Drag to reorder; tick *Show on the home page* to feature one |
| **Page: …** | The words on Home, About, Live Shows list, Work, Stories list, Contact, Privacy and 404 |
| **Site settings** | Phone, email, WhatsApp, Instagram, city/address, profile links, Google Analytics and Search Console codes, menu, logo, review markers |

---

## Common tasks

### Write a blog article (best for Google and AI search)
1. **Stories (blog) → Add an entry.**
2. Fill in the article:
   - **Title:** written the way people search, e.g. *"Janmashtami 2027: booking Krishnayan for your society"*.
   - **Publish date**, **category**, **cover image** and **cover image description**.
   - **Short summary:** 1–2 sentences. It shows in Google.
   - **Article:** use *Heading 2* for sections and link to the relevant show or service page.
3. Optional: add 2–4 **Questions & answers**. Google and AI assistants quote these.
4. Save. To work on it before it goes live, tick **Draft** first and untick it when it's ready.

### Add a new show
1. **Live shows → Add an entry.**
2. Fill in the name, tagline, summary, description paragraphs and main photo.
3. Set **Position in lists** (1 = first).
4. Leave **Web address** empty: it's made from the name. Its page appears at `/shows/<name>/` and in the booking form automatically.

### Replace a photo
Click the image field → **Upload** (or choose one already uploaded) → Save.
- Use JPG or WebP, at least 1200 px wide and **under 500 KB**. Large photos slow the site down, and Google measures speed.
- Always fill in the **description** field next to a photo. It's read aloud to blind visitors and used by Google Images.

### Add a portfolio project
**Portfolio → Portfolio items → Add.** Choose the category and add a thumbnail. Then either:
- add a YouTube or Google Drive video ID, which opens in a player, or
- add a link to a page.

Only add real projects. Delete placeholder tiles as real ones arrive, or untick *Show placeholder portfolio tiles* in Site settings.

### Before launch
In **Site settings**:
- untick **Show yellow review markers**;
- fill in **Location → City**;
- add the **Google Search Console code** and **GA4 measurement ID** once you have them (see `LAUNCH-AND-SEO-PLAN.md`).

---

## Rules that protect your Google ranking

- **Never change the *Web address* of an existing show, service or article.** Old links and Google results would break.
- **Google title** under ~40 characters (the site adds " | Devansh Creative Arts"); **Google description** 120–155 characters.
- **Same facts everywhere.** Phone, address, founding year and show count must match your Google Business Profile, Instagram and directories.
- **No invented facts.** Never add a client, award, review or figure that isn't true and confirmed.

## If something goes wrong
Every save is a version in GitHub. Open the repository on GitHub → **History**, find the last good version and ask your developer (or Claude) to restore it. Netlify also keeps every published version: *Deploys → pick one → Publish deploy* restores the site in one click.
