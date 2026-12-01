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

## Add student video reviews

The homepage includes a student video review section. It stays hidden until at least one valid video URL is added, so visitors never see empty review cards.

Open `student-reviews.js` and add one object per approved student video:

```js
window.TEETOP_STUDENT_REVIEWS = [
  {
    videoUrl: "https://your-video-host.com/student-review-01.mp4",
    posterUrl: "https://your-image-host.com/student-review-01.webp",
    studentName: "Student name (optional)",
    programme: "Programme name (optional)",
    quote: "Exact student words (optional)"
  }
];
```

Supported links include direct HTTPS MP4/WebM links, YouTube watch/share URLs and Vimeo URLs. YouTube videos use the privacy-enhanced embed domain. Unlisted YouTube videos are suitable when you do not want a video to appear in public search.

For large files, use a video host such as YouTube (Unlisted), Vimeo or a video CDN rather than committing large raw video files to this GitHub repository. Add a poster image URL for a custom thumbnail on direct video files.

Only publish videos, names, programmes and quotes after receiving each student’s permission. Keep names and quotes blank if you prefer anonymous reviews. Any quote must be the student’s exact approved words.

## Content-page redesign and student testimonials

The older content pages now share a refreshed responsive visual system through `assets/style.css`. Existing programme descriptions, fees, schedules, admissions notes and application flows have been retained.

A dedicated `testimonials.html` page displays approved student video reviews from the shared `student-reviews.js` configuration. The page shows a holding message until at least one valid video URL is configured.

Add the Student Stories navigation/footer link when adding future pages so the testimonials page remains easy to find.

## Add team member profiles and portraits

The team page has four profile slots:
- 2 Board of Advisors
- 1 Administrator
- 1 Executive Council member

Edit `team-profiles.js`. For each person, add their approved name, position, short biography and direct public portrait URL:

```js
{
  name: "Full name",
  position: "Board Advisor",
  bio: "A short approved introduction.",
  imageUrl: "https://your-image-host.com/person-portrait.webp"
}
```

Use one portrait URL for each person. A direct HTTPS image URL is best; do not use a GitHub file-preview page or a cloud-drive preview. Recommended portrait shape is vertical (about 4:5), ideally 900 × 1125 pixels or larger, compressed as WebP or JPG. The page crops portraits consistently and adapts the cards for phones and desktop.

The current file intentionally has blank names, biographies and image URLs. The page displays clear placeholders until the real profiles are supplied. Do not publish a person's name, portrait or biography without their approval. Add further people by adding another object to the relevant array in `team-profiles.js`.
