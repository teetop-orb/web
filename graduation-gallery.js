/* Teetop Orb graduation gallery — indexed ZIP loading for faster first paint.
   The ZIP files are stored without compression. Read only the ZIP directory first,
   then request individual WebP images as they approach the viewport. */
(() => {
  "use strict";

  const ARCHIVE_SOURCES = [
    { url: "assets/graduation/teetop-orb-graduation-archive-q65.zip", required: true },
    { url: "assets/graduation/teetop-orb-graduation-highlights-2025-q65.zip", required: false }
  ];
  const root = document.getElementById("graduation-gallery-archive");
  const empty = document.getElementById("graduation-gallery-empty");
  const objectUrls = [];
  const queue = [];
  let activeLoads = 0;
  const MAX_CONCURRENT_IMAGES = 8;

  if (!root || !empty) return;

  const findEndRecord = (view, length) => {
    for (let offset = length - 22; offset >= Math.max(0, length - 65557); offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054b50) return offset;
    }
    throw new Error("The photo archive could not be read.");
  };

  const parseCentralDirectory = (bytes, entryCount) => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const decoder = new TextDecoder("utf-8");
    const files = [];
    let cursor = 0;
    for (let i = 0; i < entryCount; i += 1) {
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
      const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
      cursor += 46 + nameLength + extraLength + commentLength;
      if (!/^(?:19|20)\\d{2}\\/.+\\.webp$|^year-to-confirm\\/.+\\.webp$/i.test(name) || name.endsWith("/")) continue;
      if (compression !== 0 || compressedSize !== uncompressedSize) {
        throw new Error("The photo archive must contain stored WebP images.");
      }
      const archivedYear = name.split("/")[0];
      files.push({
        year: archivedYear === "year-to-confirm" ? "2022" : archivedYear,
        filename: name.split("/").pop(),
        localOffset,
        compressedSize,
        archiveLength: 0
      });
    }
    return files;
  };

  const parseFullZip = bytes => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const endOffset = findEndRecord(view, bytes.length);
    const disk = view.getUint16(endOffset + 4, true);
    const centralDisk = view.getUint16(endOffset + 6, true);
    const entriesOnDisk = view.getUint16(endOffset + 8, true);
    const entryCount = view.getUint16(endOffset + 10, true);
    const centralSize = view.getUint32(endOffset + 12, true);
    const centralOffset = view.getUint32(endOffset + 16, true);
    if (disk !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount ||
        centralOffset + centralSize > bytes.length) {
      throw new Error("This photo archive format is not supported.");
    }
    return parseCentralDirectory(bytes.subarray(centralOffset, centralOffset + centralSize), entryCount);
  };

  const requestRange = async (url, start, end) => {
    const response = await fetch(url, {
      headers: { Range: "bytes=" + start + "-" + end },
      cache: "force-cache"
    });
    if (!response.ok) throw new Error("A graduation photo could not be loaded.");
    const buffer = await response.arrayBuffer();
    return { response, bytes: new Uint8Array(buffer) };
  };

  const loadArchiveIndex = async (source) => {
    const tailStart = Math.max(0, source.size - 65557);
    const first = await requestRange(source.url, tailStart, source.size - 1);

    // If the host ignores Range, it returns the complete archive (HTTP 200).
    // Keep that copy and use it for all image reads rather than downloading again.
    if (first.response.status !== 206) {
      source.fullBytes = first.bytes;
      source.size = first.bytes.length;
      return parseFullZip(source.fullBytes);
    }

    const contentRange = first.response.headers.get("Content-Range") || "";
    const match = contentRange.match(/bytes\s+(\d+)-(\d+)\/(\d+)/i);
    if (!match) throw new Error("The photo archive does not support indexed loading.");
    source.size = Number(match[3]);
    const endView = new DataView(first.bytes.buffer, first.bytes.byteOffset, first.bytes.byteLength);
    const endOffset = findEndRecord(endView, first.bytes.length);
    const entryCount = endView.getUint16(endOffset + 10, true);
    const centralSize = endView.getUint32(endOffset + 12, true);
    const centralOffset = endView.getUint32(endOffset + 16, true);
    const central = await requestRange(source.url, centralOffset, centralOffset + centralSize - 1);

    if (central.response.status !== 206) {
      source.fullBytes = central.bytes;
      source.size = central.bytes.length;
      return parseFullZip(source.fullBytes);
    }
    const files = parseCentralDirectory(central.bytes, entryCount);
    files.forEach(file => { file.archiveLength = source.size; });
    return files;
  };

  const getPhotoBlob = async (source, file) => {
    if (source.fullBytes) {
      const fullView = new DataView(source.fullBytes.buffer, source.fullBytes.byteOffset, source.fullBytes.byteLength);
      const offset = file.localOffset;
      const nameLength = fullView.getUint16(offset + 26, true);
      const extraLength = fullView.getUint16(offset + 28, true);
      const start = offset + 30 + nameLength + extraLength;
      return new Blob([source.fullBytes.slice(start, start + file.compressedSize)], { type: "image/webp" });
    }

    const header = await requestRange(source.url, file.localOffset, file.localOffset + 29);
    if (header.response.status !== 206) {
      source.fullBytes = header.bytes;
      source.size = header.bytes.length;
      // A server that stops honouring ranges must return the entire file.
      if (source.fullBytes.length < file.archiveLength) throw new Error("The photo archive could not be read.");
      return getPhotoBlob(source, file);
    }
    const headerView = new DataView(header.bytes.buffer, header.bytes.byteOffset, header.bytes.byteLength);
    if (headerView.getUint32(0, true) !== 0x04034b50) throw new Error("A photo in the archive could not be opened.");
    const nameLength = headerView.getUint16(26, true);
    const extraLength = headerView.getUint16(28, true);
    const imageStart = file.localOffset + 30 + nameLength + extraLength;
    const image = await requestRange(source.url, imageStart, imageStart + file.compressedSize - 1);
    if (image.response.status !== 206) {
      source.fullBytes = image.bytes;
      source.size = image.bytes.length;
      if (source.fullBytes.length < file.archiveLength) throw new Error("A graduation photo could not be loaded.");
      return getPhotoBlob(source, file);
    }
    return new Blob([image.bytes], { type: "image/webp" });
  };

  const pumpQueue = () => {
    while (activeLoads < MAX_CONCURRENT_IMAGES && queue.length) {
      const task = queue.shift();
      activeLoads += 1;
      task().finally(() => {
        activeLoads -= 1;
        pumpQueue();
      });
    }
  };

  const scheduleImage = (img, source, file) => {
    if (img.dataset.requested === "true") return;
    img.dataset.requested = "true";
    queue.push(async () => {
      try {
        const blob = await getPhotoBlob(source, file);
        const src = URL.createObjectURL(blob);
        objectUrls.push(src);
        img.src = src;
        img.classList.add("is-loaded");
      } catch (_) {
        img.classList.add("is-unavailable");
        img.alt = "This graduation photograph is temporarily unavailable.";
      }
    });
    pumpQueue();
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

  const render = (collections) => {
    const files = collections.flatMap(({ source, files }) => files.map(file => ({ source, ...file })));
    const years = new Map();
    files.forEach(file => {
      if (!years.has(file.year)) years.set(file.year, []);
      years.get(file.year).push(file);
    });
    const orderedYears = [...years.keys()].sort((a, b) => Number(b) - Number(a));
    if (!orderedYears.length) throw new Error("No graduation photographs were found in the archive.");
    empty.hidden = true;

    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              const img = entry.target;
              observer.unobserve(img);
              scheduleImage(img, img._archiveSource, img._archiveFile);
            }
          });
        }, { rootMargin: "700px 0px" })
      : null;

    orderedYears.forEach(year => {
      const photos = years.get(year);
      const section = document.createElement("section");
      section.className = "graduation-year-section";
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
        const alt = "Graduation photograph " + photoNumber + " from Teetop Orb Tech Academy's " + year + " collection.";
        const image = document.createElement("img");
        image.alt = alt;
        image.loading = index < 6 && year === orderedYears[0] ? "eager" : "lazy";
        image.decoding = "async";
        image.width = 800;
        image.height = 600;
        image._archiveSource = photo.source;
        image._archiveFile = photo;
        open.setAttribute("aria-label", "View " + alt);
        open.appendChild(image);
        open.addEventListener("click", () => {
          if (image.src && image.classList.contains("is-loaded")) {
            lightbox.open(image.src, alt, "Graduation photograph " + photoNumber + " · " + year);
          } else {
            scheduleImage(image, photo.source, photo);
            image.addEventListener("load", () => {
              lightbox.open(image.src, alt, "Graduation photograph " + photoNumber + " · " + year);
            }, { once: true });
          }
        });
        const caption = document.createElement("figcaption");
        const event = document.createElement("span");
        event.className = "graduation-photo-event";
        event.textContent = "GRADUATION MOMENT";
        const text = document.createElement("p");
        text.textContent = "A moment from the Teetop Orb " + year + " graduation collection.";
        caption.append(event, text);
        card.append(open, caption);
        grid.appendChild(card);
        if (observer) observer.observe(image);
        else scheduleImage(image, photo.source, photo);
      });
      section.append(heading, grid);
      root.appendChild(section);
    });
    // Start the first visible group immediately while the observer handles the rest.
    root.querySelectorAll(".graduation-photo-card img").forEach((img, index) => {
      if (index < 8) scheduleImage(img, img._archiveSource, img._archiveFile);
    });
  };

  const showArchiveNotice = message => {
    const heading = empty.querySelector("h3");
    const description = empty.querySelector("p");
    if (heading) heading.textContent = "The graduation archive is temporarily unavailable.";
    if (description) description.textContent = message || "Please refresh the page or contact the academy for assistance.";
  };

  const load = async () => {
    try {
      const collections = await Promise.all(ARCHIVE_SOURCES.map(async config => {
        const source = { ...config, size: 0, fullBytes: null };
        try {
          const head = await fetch(source.url, { method: "HEAD", cache: "force-cache" });
          const size = Number(head.headers.get("Content-Length"));
          if (head.ok && Number.isFinite(size) && size > 0) source.size = size;
          else throw new Error("The photo archive size could not be determined.");
          const files = await loadArchiveIndex(source);
          return { source, files, available: true };
        } catch (error) {
          if (source.required) throw error;
          return { source, files: [], available: false };
        }
      }));
      const available = collections.filter(collection => collection.available);
      const files = available.reduce((total, collection) => total + collection.files.length, 0);
      if (!files) throw new Error("No graduation photographs were found in the archive.");
      render(available);
      const status = document.getElementById("graduation-gallery-status");
      if (status) {
        status.textContent = collections[1] && collections[1].available
          ? "Showing " + files.toLocaleString() + " graduation photographs across 2022–2026. Photos load progressively as you browse."
          : "Showing " + files.toLocaleString() + " photographs. Photos load progressively as you browse.";
      }
    } catch (error) {
      showArchiveNotice(error && error.message ? error.message : "");
    }
  };

  window.addEventListener("pagehide", () => objectUrls.forEach(URL.revokeObjectURL));
  load();
})();