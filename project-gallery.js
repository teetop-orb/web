/* Teetop Orb project showcase
   Reads the small, uncompressed WebP archive once and uses the same approved
   project collection on the homepage marquee and full portfolio page. */
(() => {
  "use strict";

  const ARCHIVE_URL = "assets/projects/teetop-orb-project-portfolio-optimized.zip";
  const PROJECTS = [
    {
      file: "amazing-yemi-clothing-business-card.webp",
      category: "BRAND COLLATERAL",
      title: "Amazing Yemi Clothing",
      description: "A two-sided business card presentation with a distinct colour palette, brand name and contact layout.",
      alt: "Purple and white Amazing Yemi Clothing business card mock-up."
    },
    {
      file: "branded-business-card-design.webp",
      category: "BRAND COLLATERAL",
      title: "Branded Business Card",
      description: "A coordinated business card design presented with a matching brand identity and contact details.",
      alt: "Branded business card design displayed on a light presentation background."
    },
    {
      file: "ngen-corporate-stationery.webp",
      category: "BRAND IDENTITY",
      title: "N'GEN Corporate Stationery",
      description: "A branded stationery presentation featuring coordinated office materials and accessories.",
      alt: "N'GEN International corporate stationery mock-up."
    },
    {
      file: "ngen-branded-cap-mockup.webp",
      category: "MERCHANDISE & IDENTITY",
      title: "N'GEN Branded Cap",
      description: "A branded cap mock-up featuring N'GEN International identity.",
      alt: "Light-coloured N'GEN International branded cap mock-up."
    },
    {
      file: "coolflow-product-promotion.webp",
      category: "PROMOTIONAL DESIGN",
      title: "CoolFlow Product Promotion",
      description: "A product-promotion poster concept with a technology-led visual presentation.",
      alt: "CoolFlow product-promotion poster featuring electronic devices."
    },
    {
      file: "celebration-invitation-design.webp",
      category: "EVENT DESIGN",
      title: "Celebration Invitation",
      description: "A personalised celebration invitation and event announcement design.",
      alt: "Pink celebration invitation design with photographs and event details."
    },
    {
      file: "branded-drinkware-mockup.webp",
      category: "MERCHANDISE & IDENTITY",
      title: "Branded Drinkware",
      description: "A reusable cup mock-up with coordinated colours and brand placement.",
      alt: "White and orange branded reusable drinkware mock-up."
    },
    {
      file: "event-awards-display.webp",
      category: "EVENT HIGHLIGHTS",
      title: "Awards & Celebration Display",
      description: "A photograph of the awards and presentation display prepared for an academy event.",
      alt: "Awards, presentation items and graduation materials arranged on a table."
    },
    {
      file: "event-recognition-medal.webp",
      category: "EVENT HIGHLIGHTS",
      title: "Recognition Moment",
      description: "An event photograph documenting a medal and recognition presentation.",
      alt: "Close-up photograph of a recognition medal."
    }
  ];

  const objectUrls = [];
  const homepageTrack = document.getElementById("project-showcase-track");
  const portfolioGrid = document.getElementById("projects-portfolio");
  const statusElements = document.querySelectorAll("[data-project-status]");
  if (!homepageTrack && !portfolioGrid) return;

  const setStatus = (message) => {
    statusElements.forEach((element) => {
      element.textContent = message;
      element.hidden = !message;
    });
  };

  const readArchive = (buffer) => {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const decoder = new TextDecoder("utf-8");
    const images = new Map();
    let offset = 0;

    while (offset + 30 <= bytes.length) {
      const signature = view.getUint32(offset, true);
      if (signature === 0x02014b50 || signature === 0x06054b50) break;
      if (signature !== 0x04034b50) {
        throw new Error("The project archive contains an unreadable entry.");
      }

      const flags = view.getUint16(offset + 6, true);
      const method = view.getUint16(offset + 8, true);
      const compressedSize = view.getUint32(offset + 18, true);
      const originalSize = view.getUint32(offset + 22, true);
      const nameLength = view.getUint16(offset + 26, true);
      const extraLength = view.getUint16(offset + 28, true);
      const nameStart = offset + 30;
      const dataStart = nameStart + nameLength + extraLength;
      const dataEnd = dataStart + compressedSize;

      if ((flags & 0x08) !== 0 || method !== 0 || compressedSize !== originalSize) {
        throw new Error("The project archive must contain uncompressed WebP images.");
      }
      if (dataEnd > bytes.length) {
        throw new Error("A project image in the archive is incomplete.");
      }

      const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
      if (name.startsWith("projects/") && name.toLowerCase().endsWith(".webp")) {
        const filename = name.split("/").pop();
        const blob = new Blob([bytes.slice(dataStart, dataEnd)], { type: "image/webp" });
        const url = URL.createObjectURL(blob);
        objectUrls.push(url);
        images.set(filename, url);
      }
      offset = dataEnd;
    }
    return images;
  };

  const createProjectCard = (project, index, duplicate) => {
    const card = document.createElement("article");
    card.className = duplicate ? "project-card project-card-real project-card-copy" : "project-card project-card-real";
    if (duplicate) card.setAttribute("aria-hidden", "true");

    const image = document.createElement("img");
    image.className = "project-real-image";
    image.alt = duplicate ? "" : project.alt;
    image.loading = index < 4 ? "eager" : "lazy";
    image.decoding = "async";
    image.src = project.imageUrl;

    const caption = document.createElement("div");
    caption.className = "project-caption";
    const category = document.createElement("span");
    category.textContent = String(index + 1).padStart(2, "0") + " / " + project.category;
    const title = document.createElement("b");
    title.textContent = project.title;
    const description = document.createElement("p");
    description.textContent = project.description;
    caption.append(category, title, description);
    card.append(image, caption);
    return card;
  };

  const renderHomepage = (projects) => {
    if (!homepageTrack) return;
    homepageTrack.replaceChildren();
    projects.forEach((project, index) => {
      homepageTrack.appendChild(createProjectCard(project, index, false));
    });
    projects.forEach((project, index) => {
      homepageTrack.appendChild(createProjectCard(project, index, true));
    });
  };

  const renderPortfolio = (projects) => {
    if (!portfolioGrid) return;
    portfolioGrid.replaceChildren();
    projects.forEach((project, index) => {
      const card = document.createElement("article");
      card.className = "portfolio-item project-portfolio-item";
      const image = document.createElement("img");
      image.className = "portfolio-project-image";
      image.src = project.imageUrl;
      image.alt = project.alt;
      image.loading = index < 3 ? "eager" : "lazy";
      image.decoding = "async";

      const info = document.createElement("div");
      const category = document.createElement("span");
      category.className = "portfolio-project-category";
      category.textContent = project.category;
      const title = document.createElement("h3");
      title.textContent = project.title;
      const description = document.createElement("p");
      description.textContent = project.description;
      info.append(category, title, description);
      card.append(image, info);
      portfolioGrid.appendChild(card);
    });
  };

  const load = async () => {
    setStatus("Loading the project collection…");
    try {
      const response = await fetch(ARCHIVE_URL, { cache: "force-cache" });
      if (!response.ok) {
        throw new Error("The project image package has not yet been uploaded to the website repository.");
      }
      const images = readArchive(await response.arrayBuffer());
      const projects = PROJECTS
        .filter((project) => images.has(project.file))
        .map((project) => ({ ...project, imageUrl: images.get(project.file) }));

      if (projects.length !== PROJECTS.length) {
        throw new Error("Some project images are missing from the uploaded archive.");
      }
      renderHomepage(projects);
      renderPortfolio(projects);
      setStatus("");
    } catch (error) {
      setStatus(error && error.message ? error.message : "The project collection could not be loaded.");
    }
  };

  window.addEventListener("pagehide", () => {
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
  });
  load();
})();