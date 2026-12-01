# Teetop Orb Tech Academy — Homepage refinement V2

This is a static HTML/CSS/JavaScript homepage package. It preserves the academy's navy, blue, orange and pale-blue direction, with shorter copy, more image-led sections and mobile-first refinements.

## Files

- `index.html` — 13 homepage sections and accessible navigation.
- `styles.css` — responsive layouts, smooth curved section joins, image treatments, four distinct marquees, 3D card depth and reduced-motion support.
- `script.js` — URL image loading, mobile navigation, scroll reveals, desktop-only 3D hover, FAQ behaviour and enquiry form handling.
- `image-urls.js` — the single place to paste public image URLs.
- `assets/hero-classroom.webp` — fallback hero/classroom image.
- `assets/founder-reference.webp` — fallback founder portrait.

## Add your images by URL

Open `image-urls.js` and paste each publicly accessible, direct image URL between the quotes. Example:

```js
hero: "https://your-domain.com/images/hero-classroom.webp",
founder: "https://your-domain.com/images/founder.webp",
```

Use direct image URLs ending in `.webp`, `.jpg`, `.jpeg` or `.png` where possible. A GitHub `blob` page, Google Drive preview page or ordinary webpage URL is not a direct image URL. Leave a value empty to keep the built-in fallback image or abstract artwork.

Image keys available:

- `hero`, `classroom`, `founder`
- `pathDigital`, `pathCreative`, `pathWeb`, `pathBusiness`
- `programmeComputer`, `programmeDesign`, `programmeWeb`
- `projectDesign`, `projectWebsite`, `projectSocial`, `projectDocument`

## Performance and responsive behaviour

- Hero image loads eagerly with high fetch priority; other images load lazily.
- Use compressed WebP images and suitable dimensions (hero 1600–2000px wide; cards around 800–1200px wide).
- Images use fixed containers and `object-fit: cover` to prevent layout shifts.
- Layouts adapt for desktop, tablet and mobile; card tilt is disabled on touch devices.
- Smooth section transitions, scroll reveals and marquees respect `prefers-reduced-motion`.
- Marquees pause on hover and keyboard focus.

## Before publishing

1. Add the final approved public image URLs in `image-urls.js`.
2. Confirm official programme names, programme details, schedules, fees and certificate wording.
3. Add the academy's verified WhatsApp number in `script.js` under `SITE_CONFIG.whatsappNumber` (digits only, including country code, without `+`).
4. Confirm links to the current application, tuition and portal pages before deployment.
5. Replace illustrative project concepts with real approved student work when available.

## Preview locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000` from this folder.

No student statistics, testimonials, prices, job guarantees or accreditation claims are invented in this package.
