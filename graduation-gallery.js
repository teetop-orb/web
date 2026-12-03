/*
  Graduation archive data.
  Add one entry per graduating year. Use local image paths in assets/graduation/
  and include only details approved for publication.
*/
window.TEETOP_GRADUATION_ARCHIVE = [
  // Example:
  // {
  //   year: "2023",
  //   images: [
  //     {
  //       src: "assets/graduation/2023-01.jpg",
  //       alt: "Graduates celebrating after the ceremony",
  //       caption: "A moment from the graduation ceremony",
  //       event: "Graduation ceremony"
  //     }
  //   ]
  // }
];

(() => {
  const archive = window.TEETOP_GRADUATION_ARCHIVE;
  const root = document.getElementById("graduation-gallery-archive");
  const empty = document.getElementById("graduation-gallery-empty");
  if (!root || !Array.isArray(archive)) return;

  const years = new Map();
  archive.forEach((entry) => {
    const year = String(entry?.year || "").trim();
    if (!/^(19|20)\d{2}$/.test(year) || !Array.isArray(entry.images)) return;
    if (!years.has(year)) years.set(year, []);
    entry.images.forEach((photo) => {
      if (photo && typeof photo.src === "string" && photo.src.trim()) {
        years.get(year).push(photo);
      }
    });
  });

  const orderedYears = [...years.keys()].sort((a, b) => Number(b) - Number(a));
  if (!orderedYears.length) return;
  if (empty) empty.hidden = true;

  orderedYears.forEach((year) => {
    const photos = years.get(year);
    if (!photos.length) return;
    const section = document.createElement("section");
    section.className = "graduation-year-section";
    section.setAttribute("aria-labelledby", "graduation-year-" + year);

    const heading = document.createElement("div");
    heading.className = "graduation-year-heading";
    const kicker = document.createElement("span");
    kicker.className = "eyebrow";
    kicker.textContent = "GRADUATION ARCHIVE";
    const title = document.createElement("h3");
    title.id = "graduation-year-" + year;
    title.textContent = year;
    const count = document.createElement("span");
    count.className = "graduation-year-count";
    count.textContent = photos.length + (photos.length === 1 ? " photograph" : " photographs");
    heading.append(kicker, title, count);

    const grid = document.createElement("div");
    grid.className = "graduation-photo-grid";
    photos.forEach((photo) => {
      const card = document.createElement("figure");
      card.className = "graduation-photo-card";
      const image = document.createElement("img");
      image.src = photo.src.trim();
      image.alt = typeof photo.alt === "string" && photo.alt.trim()
        ? photo.alt.trim()
        : "Graduation moment from " + year;
      image.loading = "lazy";
      image.decoding = "async";
      const caption = document.createElement("figcaption");
      if (typeof photo.event === "string" && photo.event.trim()) {
        const event = document.createElement("span");
        event.className = "graduation-photo-event";
        event.textContent = photo.event.trim();
        caption.appendChild(event);
      }
      if (typeof photo.caption === "string" && photo.caption.trim()) {
        const text = document.createElement("p");
        text.textContent = photo.caption.trim();
        caption.appendChild(text);
      }
      card.append(image, caption);
      grid.appendChild(card);
    });
    section.append(heading, grid);
    root.appendChild(section);
  });
})();
