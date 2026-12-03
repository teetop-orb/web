/*
  Teetop Orb Tech Academy graduation gallery
  The image archive is packaged as a ZIP containing year/*.webp files.
  The package is deliberately ZIP_STORED (not compressed) so browsers can
  read the optimised WebP images directly without an external ZIP library.
*/
(() => {
  "use strict";

  const ARCHIVE_SOURCES = [
    {
      url: "assets/graduation/teetop-orb-graduation-archive-q65.zip",
      required: true
    },
    {
      url: "assets/graduation/teetop-orb-graduation-highlights-2025-q65.zip",
      required: false
    }
  ];
  const root = document.getElementById("graduation-gallery-archive");
  const empty = document.getElementById("graduation-gallery-empty");
  const objectUrls = [];

  if (!root || !empty) return;

  const findEndRecord = (view, byteLength) => {
    const start = Math.max(0, byteLength - 65557);
    for (let offset = byteLength - 22; offset >= start; offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054b50) return offset;
    }
    throw new Error("The photo archive could not be read.");
  };

  const readStoredZip = (buffer) => {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const endOffset = findEndRecord(view, bytes.length);
    const diskNumber = view.getUint16(endOffset + 4, true);
    const centralDisk = view.getUint16(endOffset + 6, true);
    const entriesOnDisk = view.getUint16(endOffset + 8, true);
    const entryCount = view.getUint16(endOffset + 10, true);
    let cursor = view.getUint32(endOffset + 16, true);

    if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount) {
      throw new Error("This photo archive format is not supported.");
    }

    const files = [];
    const decoder = new TextDecoder("utf-8");

    for (let index = 0; index < entryCount; index += 1) {
      if (view.getUint32(cursor, true) !== 0x02014b50) {
        throw new Error("A photo archive entry is damaged.");
      }

      const compression = view.getUint16(cursor + 10, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const uncompressedSize = view.getUint32(cursor + 24, true);
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const nameStart = cursor + 46;
      const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));

      cursor += 46 + nameLength + extraLength + commentLength;

      if (!/^(?:19|20)\d{2}\/.+\.webp$|^year-to-confirm\/.+\.webp$/i.test(name) || name.endsWith("/")) continue;
      if (compression !== 0 || compressedSize !== uncompressedSize) {
        throw new Error("The photo archive must contain stored WebP images.");
      }

      if (view.getUint32(localOffset, true) !== 0x04034b50) {
        throw new Error("A photo in the archive could not be opened.");
      }

      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const imageStart = localOffset + 30 + localNameLength + localExtraLength;
      const imageEnd = imageStart + compressedSize;

      if (imageStart < 0 || imageEnd > bytes.length) {
        throw new Error("The photo archive contains an incomplete image.");
      }

      const archivedYear = name.split("/")[0];
      const year = archivedYear === "year-to-confirm" ? "2022" : archivedYear;
      const imageBlob = new Blob([bytes.slice(imageStart, imageEnd)], { type: "image/webp" });
      const src = URL.createObjectURL(imageBlob);
      objectUrls.push(src);
      files.push({
        year,
        src,
        filename: name.split("/").pop()
      });
    }

    return files;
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

    dialog.addEventListener("click", (event) => {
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

  const render = (files) => {
    const years = new Map();
    files.forEach((file) => {
      if (!years.has(file.year)) years.set(file.year, []);
      years.get(file.year).push(file);
    });

    const orderedYears = [...years.keys()].sort((a, b) => {
      if (a === "year-to-confirm") return 1;
      if (b === "year-to-confirm") return -1;
      return Number(b) - Number(a);
    });
    if (!orderedYears.length) throw new Error("No graduation photographs were found in the archive.");

    empty.hidden = true;
    orderedYears.forEach((year) => {
      const photos = years.get(year);
      const section = document.createElement("section");
      section.className = "graduation-year-section";
      section.setAttribute("aria-labelledby", "graduation-year-" + year);

      const heading = document.createElement("div");
      heading.className = "graduation-year-heading";

      const headingText = document.createElement("div");
      const kicker = document.createElement("span");
      kicker.className = "eyebrow";
      kicker.textContent = year === "year-to-confirm" ? "DATE TO BE CONFIRMED" : "GRADUATION ARCHIVE";
      const title = document.createElement("h3");
      title.id = "graduation-year-" + year;
      title.textContent = year === "year-to-confirm" ? "Year to be confirmed" : year;
      headingText.append(kicker, title);

      const count = document.createElement("span");
      count.className = "graduation-year-count";
      count.textContent = photos.length + (photos.length === 1 ? " photograph" : " photographs");
      heading.append(headingText, count);

      const grid = document.createElement("div");
      grid.className = "graduation-photo-grid";

      photos.forEach((photo, index) => {
        const card = document.createElement("figure");
        card.className = "graduation-photo-card";

        const open = document.createElement("button");
        open.className = "graduation-photo-open";
        open.type = "button";
        const photoNumber = String(index + 1).padStart(2, "0");
        const displayYear = year === "year-to-confirm" ? "an unconfirmed year" : year;
        const alt = "Graduation photograph " + photoNumber + " from Teetop Orb Tech Academy's " + displayYear + " collection.";

        const image = document.createElement("img");
        image.src = photo.src;
        image.alt = alt;
        image.loading = "lazy";
        image.decoding = "async";
        open.setAttribute("aria-label", "View " + alt);
        open.appendChild(image);
        open.addEventListener("click", () => {
          const captionText = year === "year-to-confirm" ? "Graduation photograph · Year to be confirmed" : "Graduation photograph " + photoNumber + " · " + year;
          lightbox.open(photo.src, alt, captionText);
        });

        const caption = document.createElement("figcaption");
        const event = document.createElement("span");
        event.className = "graduation-photo-event";
        event.textContent = year === "year-to-confirm" ? "DATE TO BE CONFIRMED" : "GRADUATION MOMENT";
        const text = document.createElement("p");
        text.textContent = year === "year-to-confirm"
          ? "The year of this photograph has not yet been confirmed."
          : "A moment from the Teetop Orb " + year + " graduation collection.";
        caption.append(event, text);

        card.append(open, caption);
        grid.appendChild(card);
      });

      section.append(heading, grid);
      root.appendChild(section);
    });
  };

  const showArchiveNotice = (message) => {
    const heading = empty.querySelector("h3");
    const description = empty.querySelector("p");
    if (heading) heading.textContent = "The graduation archive is ready to be connected.";
    if (description) {
      description.textContent = message ||
        "Upload the optimised archive ZIP to the GitHub assets/graduation folder. The photographs will then appear here, organised by year.";
    }
  };

  const load = async () => {
    try {
      const archives = await Promise.all(ARCHIVE_SOURCES.map(async (source) => {
        try {
          const response = await fetch(source.url, { cache: "no-cache" });
          if (!response.ok) {
            if (source.required) {
              throw new Error("The main graduation archive has not been published yet.");
            }
            return { files: [], available: false };
          }
          const buffer = await response.arrayBuffer();
          return { files: readStoredZip(buffer), available: true };
        } catch (error) {
          if (source.required) throw error;
          return { files: [], available: false };
        }
      }));

      const files = archives.flatMap((archive) => archive.files);
      render(files);

      const status = document.getElementById("graduation-gallery-status");
      if (status) {
        const total = files.length.toLocaleString();
        const addOnAvailable = archives[1] && archives[1].available;
        status.textContent = addOnAvailable
          ? "Showing " + total + " graduation photographs across 2022–2026."
          : "Showing " + total + " photographs. The additional 2025 Highlights collection will appear after its ZIP is uploaded.";
      }
    } catch (error) {
      showArchiveNotice(error && error.message ? error.message : "");
    }
  };

  window.addEventListener("pagehide", () => {
    objectUrls.forEach((src) => URL.revokeObjectURL(src));
  });

  load();
})();
