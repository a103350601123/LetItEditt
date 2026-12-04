# The million-visitor plan

**Status:** working document  
**Last updated:** 2026-12-04  
**Owner:** LetitEdit

---

## 1. The honest target

One million visits per month is about **33,000 visits per day**. That is not a switch you flip; it is a publisher-level outcome. To see why, work backwards:

| If your average click-through rate is… | You need about… |
| --- | --- |
| 10% | 10 million search impressions per month |
| 5% | 20 million search impressions per month |
| 2% | 50 million search impressions per month |

A site with 16 tool pages and 10 guides will not generate 20 million impressions. Reaching that number requires **thousands of useful pages, strong links, a recognised brand, or a genuinely viral tool**. Most sites that reach it take years and a team.

That does not make the goal useless. It makes the sequence important:

| Milestone | Realistic timeline | What has to be true |
| --- | --- | --- |
| First 100 visits/month | 4–8 weeks | Measurement is live and you are distributing manually |
| 1,000 visits/month | 3–6 months | 30–60 ranking pages, first links, repeat visitors |
| 10,000 visits/month | 6–12 months | 150–300 pages, consistent links, a few strong rankings |
| 100,000 visits/month | 12–24 months | 1,000+ pages or a breakout tool, real brand demand |
| 1,000,000 visits/month | multi-year | Category authority, thousands of pages, or a viral product |

**The job now is to build the machine that makes each step possible — not to promise the last step.**

---

## 2. Why the site is at zero today

These are the actual blockers, in order:

1. **A new site has no distribution.** Being live is not a channel. Google has to discover, crawl, index and rank you; people have to find a reason to click.
2. **No backlinks and no brand demand.** “LetitEdit” is not yet a search people make, and `letitedit.app` is a different product competing for the same name.
3. **Thin category pages.** 25 of 28 categories had no tool. They are now `noindex,follow` and removed from the sitemap, so they no longer dilute quality signals. They can be re-enabled automatically when a tool ships.
4. **A small content footprint.** 17 tools and a handful of guides is not enough surface area for search demand.
5. **No measurement.** GTM is installed, but Search Console and Bing verification were missing, and GA4 was unconfirmed. You cannot improve what you cannot see.

The technical crawl foundation is fine: the site is live, HTTPS, canonicalised, `robots.txt` allows crawling, and every sitemap URL resolves.

---

## 3. The three engines

### Engine A — Search demand coverage

This is the long-term compounding engine. The rule is **one page per real intent**, with genuine utility:

- “compress a JPG to 100 KB” (not just “image compressor”)
- “trim an MP3 without uploading”
- “merge audio files with crossfade”
- “convert WAV to MP3 at 192 kbps”
- “resize a video for TikTok 1080×1920”
- “remove a background from a logo transparent PNG”

The first 10 are live at `/how-to/`. Add 5–10 per week, grouped by tool. Target **150–300 guides in the first year**, not 5,000 spun pages.

**Quality gate for every page:**

- It answers one specific task and links to the tool that performs it.
- It states real limits from the tool, not invented ones.
- It has a unique intro, steps, specs, tips and FAQ.
- It does not duplicate an existing page’s angle.
- It passes the unit and e2e tests.

### Engine B — Link-earning assets

Links are still the strongest ranking signal you can influence. Free tools are link magnets when they are genuinely useful and easy to cite:

- **Original tests:** “We compressed the same 20 photos at 5 quality levels — here are the file sizes and visual results.”
- **Data pages:** “How much space does one minute of audio take at every common bitrate?”
- **Open source:** publish the local RNNoise pipeline or a small WASM helper on GitHub with a README that links back.
- **Embeddable widgets:** a “compress to 100 KB” preset that other sites can link to.
- **Honest comparisons:** “Local-first vs cloud tools: what actually leaves your device.”

One good original asset can earn more links than 100 generic pages.

**Execution kit:** `docs/seo/backlink-kit.md` has 119 prioritised targets, the
submission copy, outreach templates and an eight-week cadence. It exists so you
can earn links honestly; it is deliberately not a bulk-link drop.

### Engine C — Distribution

SEO is slow. Distribution is immediate, spiky and repeatable. Every launch should have a distribution plan before the page is published.

**Launch channels, in priority order:**

1. **Hacker News — Show HN.** The local-first angle is the story: “Show HN: Free AI voice enhancer that runs entirely in your browser.” Post on a weekday morning, US time, and stay in the thread.
2. **Product Hunt.** Launch the voice enhancer or the toolkit. Prepare a short demo GIF and a clear one-line pitch.
3. **Reddit.** Answer real questions in r/podcasting, r/VideoEditing, r/audioengineering, r/webdev, r/privacy, r/editing and r/SideProject. Link only when it genuinely helps; drive-by spam gets removed.
4. **Directories.** AlternativeTo, SaaSHub, Toolfinder, PrivacyTools, free-tool directories and relevant “awesome” lists.
5. **Newsletters and creators.** Pitch privacy, creator-economy and podcasting newsletters with a 30-second demo, not a press release.
6. **Short video.** 15–30 second before/after clips on TikTok, YouTube Shorts and X. The voice enhancer is the most visual tool you have.
7. **GitHub.** A public repo for the local processing code is both a link source and a credibility signal.

**Cadence:** one launch per week for the first eight weeks, then two community contributions per week. Track which channel produces tool opens, not just visits.

---

## 4. The first 90 days

### Weeks 1–2 — Measurement and hygiene

- [ ] Create a **Google Search Console** domain property and verify it with a Cloudflare DNS TXT record.
- [ ] Submit `https://letitedit.com/sitemap.xml`.
- [ ] Use **URL Inspection** on `/`, `/how-to/` and 3 tool pages. Record indexed / not indexed.
- [ ] Check **Security & Manual Actions** for any legacy domain issue.
- [ ] Add the site to **Bing Webmaster Tools** (import from GSC is fastest).
- [ ] Create a **GA4** property and add the GA4 tag inside GTM container `GTM-TRTFBNML`; publish the container and confirm Realtime.
- [ ] Enable **Cloudflare Web Analytics** as a cookie-free backup.
- [ ] Confirm the 25 roadmap categories are `noindex,follow` and absent from the sitemap.
- [ ] Record a baseline: indexed pages, impressions, clicks, average position.

**Exit criteria:** you can answer “how many pages are indexed?” and “how many impressions did we get yesterday?” without guessing.

### Weeks 3–4 — Content depth and first links

- [ ] Publish 10 more how-to pages around the strongest tools.
- [ ] Publish 3 comparison or “how to choose” pages.
- [ ] Publish 1 original data asset (JPEG quality-vs-size test). Draft and raw data are ready in `docs/seo/data/`; rerun `npm run benchmark:images` and decide synthetic-vs-photo before publishing.
- [ ] Add internal links from each tool page to its matching guide and back.
- [ ] Submit to 10 directories.
- [ ] Answer 10 real questions in 3 communities.

**Exit criteria:** 25+ substantive pages, 10+ referring domains, first non-brand impressions in GSC.

### Month 2 — Launch and distribution

- [ ] Show HN launch for the voice enhancer.
- [ ] Product Hunt launch with a demo GIF.
- [ ] 5 newsletter pitches and 2 YouTube creator pitches.
- [ ] 20 more guides; 5 more comparison pages.
- [ ] Publish 4 short demo videos.
- [ ] Review GSC queries weekly; rewrite titles for pages with impressions but low CTR.

**Exit criteria:** first 1,000-visit month or a clear channel that produces repeat traffic.

### Month 3 — Double down

- [ ] Identify the 20 pages with the most impressions and improve them first.
- [ ] Add tool presets that match the guide (e.g. a 100 KB target mode).
- [ ] Publish 20 more guides in the clusters that are already getting impressions.
- [ ] Earn 10–20 links through original assets and creator outreach.
- [ ] Remove or merge pages that get no impressions after 60 days.
- [ ] Set the next quarter’s target from data, not hope.

---

## 5. How to add a new guide

1. Open `scripts/growth-content.js`.
2. Add one object with: `slug`, `eyebrow`, `title`, `description`, `h1`, `lede`, `points`, `tool`, `category`, `intro`, `steps`, `specs`, `tips`, `faq`, `related`.
3. Keep the description between 120 and 170 characters.
4. Make sure every claim about formats and limits matches the tool page.
5. Run:

```bash
npm run build:growth
npm run build
npm test
npx playwright test tests/e2e/how-to.spec.js
```

The generator writes the page, updates the sitemap and refreshes `llms.txt`. The tests check canonical URLs, unique titles, schema, sitemap coverage and noindex rules.

**Do not** add a page that only swaps a keyword into the same text. That is a doorway page and it will hurt more than it helps.

---

## 6. The math to one million

There are only a few honest routes:

| Route | Pages | Visits per page/month | Total |
| --- | --- | --- | --- |
| Deep niche library | 500 | 200 | 100,000 |
| Broad tool library | 2,000 | 200 | 400,000 |
| Category authority | 5,000 | 200 | 1,000,000 |
| Breakout tool | 100 | 10,000 | 1,000,000 |

The last row is the dream: one tool that becomes the default answer and gets shared. The third row is the grind: thousands of useful pages with strong links. Most successful tool sites do both.

At 10 new guides per week, you add ~500 pages in a year. To reach the 5,000-page route you need a programmatic layer with real data and real utility — not AI-spun filler.

---

## 7. What not to do

- **Do not buy traffic.** It produces visitors who do not use the tools and leaves no lasting asset.
- **Do not buy links or use PBNs.** The risk is a manual action that erases months of work.
- **Do not mass-generate spun pages.** Google’s scaled-content-abuse policy targets exactly this.
- **Do not invent limits, reviews or usage numbers.** The site’s differentiator is honesty.
- **Do not promise rankings or traffic.** Publish, measure, improve, repeat.

---

## 8. Metrics that matter

**Weekly**

- Indexed pages (GSC → Pages)
- Impressions and clicks (GSC → Performance)
- Queries per page: which pages are close to ranking?
- Tool opens and downloads (GA4 events)
- Referring domains (any backlink tool)

**Monthly**

- Organic visits
- Non-brand vs brand clicks
- Top 10 pages by impressions and by tool opens
- Pages with zero impressions after 60 days (merge or remove)
- Conversion rate from guide → tool → download

**Decision rules**

- A page with impressions but CTR under 2% → rewrite the title and description.
- A page with traffic but few tool opens → fix the CTA and the first screen.
- A page with no impressions after 60 days → merge it into a stronger page or remove it.
- A channel that produces tool opens → do more of it next week.

---

## 9. Brand and domain note

`letitedit.app` is a separate product with a similar name, and `letitedit.com` has legacy history as a small Dutch videography site. That means branded search is contested and the domain does not carry relevant authority.

Practical response:

- Always pair the name with a descriptor: “LetitEdit — free browser tools”.
- Keep the Organization schema, logo, contact and social profiles consistent.
- Build non-brand demand through the how-to pages, so traffic does not depend on the name.
- Revisit a distinct product name only after research; a rebrand has a real cost and should not be done on impulse.

---

## 10. This week

1. Verify Search Console and Bing, submit the sitemap, record the baseline.
2. Confirm GA4 Realtime is receiving data.
3. Publish the first 3 additional guides from the next cluster.
4. Submit to 5 directories.
5. Post one genuinely helpful answer in a community where the tool fits.
6. Put the Show HN draft and demo GIF on the calendar for next week.

The goal this week is not a million visits. It is **ten indexed pages, one working measurement loop and one distribution action**. Repeat that, and the curve starts to move.

**Ready-made execution:** the Show HN post, Product Hunt listing, top-20 submission copy and a 44-step weekly checklist are in `docs/seo/launch/`. The 119-target tracker is `docs/seo/backlink-targets.csv`.
