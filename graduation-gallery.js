/* Teetop Orb graduation gallery — stream photos into the page as they arrive.
   The archives contain uncompressed WebP entries, so each image can be displayed
   as soon as its bytes arrive instead of waiting for the full ZIP download. */
(() => {
  "use strict";

  const ARCHIVE_SOURCES = [
    { url: "assets/graduation/teetop-orb-graduation-archive-q65.zip", required: true },
    { url: "assets/graduation/teetop-orb-graduation-highlights-2025-q65.zip", required: false }
  ];
  const root = document.getElementById("graduation-gallery-archive");
  const empty = document.getElementById("graduation-gallery-empty");
  const objectUrls = [];
  const yearSections = new Map();
  let loadedPhotos = 0;

  if (!root || !empty) return;

  const updateStatus = (message) => {
    const status = document.getElementById("graduation-gallery-status");
    if (status) status.textContent = message;
  };

  const createYearSection = (year) => {
    if (yearSections.has(year)) return yearSections.get(year);
    const section = document.createElement("section");
    section.className = "graduation-year-section";
    section.dataset.year = year;
    section.setAttribute("aria-labelledby", "graduation-year-" + year);

    const heading = document.createElement("div");
    heading.className = "graduation-year-heading";
    const headingText = document.createElement("div");
    const kicker = document.createElement("span");
    kicker.className = "eyebrow";
    kicker.textContent = "GRADUATION ARCHIVE";
    const title = document.createElement("h3");
    title.id = "graduation-year-" + year;
    title.textContent = year;
    headingText.append(kicker, title);

    const count = document.createElement("span");
    count.className = "graduation-year-count";
    count.textContent = "0 photographs";
    heading.append(headingText, count);

    const grid = document.createElement("div");
    grid.className = "graduation-photo-grid";
    section.append(heading, grid);

    const nextSection = [...root.querySelectorAll(".graduation-year-section")]
      .find(item => Number(item.dataset.year) < Number(year));
    root.insertBefore(section, nextSection || null);

    const record = { section, grid, count, total: 0 };
    yearSections.set(year, record);
    return record;
  };

  const addLightbox = () => {
    const dialog = document.createElement("dialog");
    dialog.className = "graduation-lightbox";
    dialog.setAttribute("aria-label", "Graduation photograph viewer");
    const close = document.createElement("button");
    close.className = "graduation-lightbox-close";
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Close photograph");
    close.addEventListener("click", () => dialog.close());

    const image = document.createElement("img");
    image.alt = "";
    const caption = document.createElement("p");
    caption.className = "graduation-lightbox-caption";
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.append(close, image, caption);
    document.body.appendChild(dialog);
    return {
      open(src, alt, text) {
        image.src = src;
        image.alt = alt;
        caption.textContent = text;
        if (typeof dialog.showModal === "function") dialog.showModal();
        else window.open(src, "_blank", "noopener");
      }
    };
  };
  const lightbox = addLightbox();

  const addPhoto = (year, filename, bytes) => {
    const record = createYearSection(year);
    const photoNumber = String(record.total + 1).padStart(2, "0");
    const blob = new Blob([bytes], { type: "image/webp" });
    const src = URL.createObjectURL(blob);
    objectUrls.push(src);

    const card = document.createElement("figure");
    card.className = "graduation-photo-card";
    const open = document.createElement("button");
    open.className = "graduation-photo-open";
    open.type = "button";

    const image = document.createElement("img");
    const alt = "Graduation photograph " + photoNumber + " from Teetop Orb Tech Academy's " + year + " collection.";
    image.src = src;
    image.alt = alt;
    image.loading = record.total < 6 ? "eager" : "lazy";
    image.decoding = "async";
    image.width = 800;
    image.height = 600;
    image.classList.add("is-loaded");
    open.setAttribute("aria-label", "View " + alt);
    open.appendChild(image);
    open.addEventListener("click", () => {
      lightbox.open(src, alt, "Graduation photograph " + photoNumber + " · " + year);
    });

    const caption = document.createElement("figcaption");
    const event = document.createElement("span");
    event.className = "graduation-photo-event";
    event.textContent = "GRADUATION MOMENT";
    const description = document.createElement("p");
    description.textContent = "A moment from the Teetop Orb " + year + " graduation collection.";
    caption.append(event, description);
    card.append(open, caption);
    record.grid.appendChild(card);

    record.total += 1;
    record.count.textContent = record.total.toLocaleString() +
      (record.total === 1 ? " photograph" : " photographs");
    loadedPhotos += 1;
    empty.hidden = true;
    updateStatus("Loading graduation photographs · " + loadedPhotos.toLocaleString() + " ready…");
  };

  const readZipStream = async (response) => {
    if (!response.body || typeof response.body.getReader !== "function") {
      throw new Error("Your browser could not stream the graduation archive.");
    }
    const reader = response.body.getReader();
    const chunks = [];
    let available = 0;
    let finished = false;

    const readExact = async (length) => {
      while (available < length && !finished) {
        const result = await reader.read();
        if (result.done) {
          finished = true;
          break;
        }
        if (result.value && result.value.length) {
          chunks.push(result.value);
          available += result.value.length;
        }
      }
      if (available < length) return null;
      const output = new Uint8Array(length);
      let written = 0;
      while (written < length) {
        const first = chunks[0];
        const take = Math.min(first.length, length - written);
        output.set(first.subarray(0, take), written);
        written += take;
        available -= take;
        if (take === first.length) chunks.shift();
        else chunks[0] = first.subarray(take);
      }
      return output;
    };

    const decode = new TextDecoder("utf-8");
    let foundPhotos = 0;
    try {
      while (true) {
        const signature = await readExact(4);
        if (!signature) break;
        const signatureView = new DataView(signature.buffer, signature.byteOffset, signature.byteLength);
        const marker = signatureView.getUint32(0, true);

        // The central directory follows all local file entries. Every photo has
        // already been emitted by this point, so there is nothing more to wait for.
        if (marker === 0x02014b50 || marker === 0x06054b50) break;
        if (marker !== 0x04034b50) {
          throw new Error("The graduation archive contains an unsupported ZIP entry.");
        }

        const header = await readExact(26);
        if (!header) throw new Error("A graduation photo entry is incomplete.");
        const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
        const flags = view.getUint16(2, true);
        const compression = view.getUint16(4, true);
        const compressedSize = view.getUint32(14, true);
        const uncompressedSize = view.getUint32(18, true);
        const nameLength = view.getUint16(22, true);
        const extraLength = view.getUint16(24, true);

        if ((flags & 0x08) !== 0 || compression !== 0 || compressedSize !== uncompressedSize) {
          throw new Error("This graduation archive uses an unsupported photo format.");
        }

        const nameAndExtra = await readExact(nameLength + extraLength);
        if (!nameAndExtra) throw new Error("A graduation photo filename is incomplete.");
        const name = decode.decode(nameAndExtra.subarray(0, nameLength));
        const photoBytes = await readExact(compressedSize);
        if (!photoBytes) throw new Error("A graduation photograph is incomplete.");

        const match = name.match(/^(19\d{2}|20\d{2})\/(.+\.webp)$/i) ||
          name.match(/^year-to-confirm\/(.+\.webp)$/i);
        if (!match || name.endsWith("/")) continue;
        const year = name.startsWith("year-to-confirm/") ? "2022" : match[1];
        addPhoto(year, name.split("/").pop(), photoBytes);
        foundPhotos += 1;
      }
    } finally {
      try { await reader.cancel(); } catch (_) { /* The stream may already be complete. */ }
    }
    return foundPhotos;
  };

  const loadArchive = async (source) => {
    const response = await fetch(source.url, { cache: "force-cache" });
    if (!response.ok) {
      if (source.required) throw new Error("The main graduation archive could not be reached.");
      return 0;
    }
    return readZipStream(response);
  };

  const showArchiveNotice = (message) => {
    const heading = empty.querySelector("h3");
    const description = empty.querySelector("p");
    if (heading) heading.textContent = "The graduation archive is temporarily unavailable.";
    if (description) description.textContent = message || "Please refresh the page or contact the academy for assistance.";
  };

  const load = async () => {
    try {
      const results = await Promise.all(ARCHIVE_SOURCES.map(async source => {
        try {
          return await loadArchive(source);
        } catch (error) {
          if (source.required) throw error;
          return 0;
        }
      }));
      if (!results[0] && !results[1]) throw new Error("No graduation photographs were found in the archive.");
      updateStatus(
        "Showing " + loadedPhotos.toLocaleString() +
        " graduation photographs across 2022–2026."
      );
    } catch (error) {
      if (loadedPhotos) {
        updateStatus("Showing " + loadedPhotos.toLocaleString() + " photographs. Some archive files could not be loaded.");
      } else {
        showArchiveNotice(error && error.message ? error.message : "");
      }
    }
  };

  window.addEventListener("pagehide", () => {
    objectUrls.forEach(src => URL.revokeObjectURL(src));
  });
  load();
})();