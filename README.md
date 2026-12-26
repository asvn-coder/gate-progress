# GATE 2027 Prep Hub

Offline-first, zero-backend Progressive Web App (PWA) for **all 30 official GATE 2027 test papers** (organizing institute: IIT Madras, `gate2027.iitm.ac.in`), featuring **CS/IT** as the flagship branch pre-loaded with the verified 2010–2026 PYQ frequency blueprint.

## Features
- **All 30 Official GATE 2027 Papers** with tentative shift-level countdowns, optional 2nd paper deduplication, and negative marking reminders.
- **Verified CS (2010–2026) Blueprint**: 60 subtopics across 11 subject areas (22 L1, 21 L2, 11 L3, 6 L4, 0 L5), 11 mandatory 8/8 recent-era hits, rising vs cooling momentum chart, CS 2027 syllabus revision alert banner, and Source Verification audit modal.
- **Time-Adaptive Study Scheduler**: Dynamically adjusts across 4 time buckets (`≤ 21d Emergency`, `22–60d Short-Term`, `61–120d Medium-Term`, `121+d Long-Term`) based on remaining days, daily hours (1–12h), target mode, and prep level. Includes PDF print support.
- **General Aptitude (15 Marks) & Free Hinglish YouTube Hub**: Official 4 GA sections + searchable 30 topics × 5 free YouTube teachers directory with one-click playlist search links.
- **Last 15 Years Papers Archive**: CS 17-PDF audit inventory (2010–2026) + offline local PDF file reader.
- **Career & Govt Jobs Hub**: 15 parallel Technical Central, Non-Technical Central, and State Govt (UP sample pack) exams + 4 Overlapping Preparation Tracks + privacy-safe client-side eligibility filters.
- **100% Local & Installable PWA**: Versioned `localStorage` persistence, Export/Import JSON backup, offline-first Service Worker caching, custom Install App button with iOS helper guide, and Light/Dark mode.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Free Deployment
```bash
npm run build
```
- **Vercel**: Push this repository to GitHub, import it in Vercel, and deploy (`vercel.json` is pre-configured with SPA rewrites, manifest MIME headers, and SW caching).
- **Netlify / GitHub Pages**: Publish the generated `dist/` folder directly (static hosting, zero backend required).

## Plugging in Any of the Remaining 29 Branches
1. Copy `public/data/papers/template.json` to `public/data/papers/<code>.json` (e.g., `da.json`, `ec.json`, `me.json`).
2. Populate official syllabus subtopics and audited PYQ appearance counts (`hits`, `totalSets`, `chancePct`, `level`).
3. Alternatively, switch to that branch inside the app, open **Syllabus & Blueprint**, and click **Upload Branch PYQ JSON** to load it locally without modifying code.
