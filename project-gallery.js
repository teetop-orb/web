/* Teetop Orb project showcase: images are served directly from the GitHub Pages project root. */
(() => {
  "use strict";

  const IMAGE_BASE = "/web/assets/projects/";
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
    image.addEventListener("error", () => {
      image.hidden = true;
      const notice = document.createElement("span");
      notice.className = "project-image-error";
      notice.textContent = "Image unavailable";
      card.insertBefore(notice, caption);
    }, { once: true });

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
      image.addEventListener("error", () => {
        image.hidden = true;
        const notice = document.createElement("p");
        notice.className = "project-image-error";
        notice.textContent = "Project image temporarily unavailable.";
        card.insertBefore(notice, info);
      }, { once: true });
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

  const load = () => {
    const projects = PROJECTS.map((project) => ({
      ...project,
      imageUrl: new URL(IMAGE_BASE + encodeURIComponent(project.file), window.location.origin).href
    }));
    renderHomepage(projects);
    renderPortfolio(projects);
    setStatus("");
  };

  load();
})();