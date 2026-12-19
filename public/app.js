// Reusable inline SVG icons (Lucide-style 24x24)
const ICONS = {
  code: '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>',
  smartphone: '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line>',
  globe: '<circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  award: '<circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>',
};

function makeIcon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = ICONS[name] || ICONS.folder;
  return svg;
}

function getEl(id) {
  return document.getElementById(id);
}

// Scroll reveal observer
let revealObserver = null;

function setupRevealObserver() {
  if (!("IntersectionObserver" in window)) {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
  );

  observeReveals(document);
}

function observeReveals(root) {
  const nodes = root.querySelectorAll(".reveal");
  if (!revealObserver) {
    nodes.forEach((el) => el.classList.add("visible"));
    return;
  }
  nodes.forEach((el) => revealObserver.observe(el));
}

function setupThemeToggle() {
  const btn = getEl("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("portfolio-theme", next);
    } catch {}
  });
}

function setupMobileMenu() {
  const btn = getEl("menu-toggle");
  const nav = getEl("main-nav");
  if (!btn || !nav) return;

  btn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
}

function setupActiveNav() {
  const links = Array.from(document.querySelectorAll(".main-nav a[href^='#']"));
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if (!sections.length || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = `#${entry.target.id}`;
        links.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === id);
        });
      }
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );

  sections.forEach((sec) => observer.observe(sec));
}

function safeUrl(value) {
  if (!value) return "";
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function safeImageUrl(value) {
  if (!value) return "";
  if (value.startsWith("/uploads/") || value.startsWith("/media/")) {
    return value.includes("..") ? "" : value;
  }
  if (value.startsWith("uploads/")) {
    return value.includes("..") ? "" : `/${value}`;
  }
  return safeUrl(value);
}

function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "RR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function pickSkillIcon(category) {
  const lower = String(category || "").toLowerCase();
  if (lower.includes("language")) return "code";
  if (lower.includes("framework") || lower.includes("librar")) return "layers";
  return "wrench";
}

function pickProjectIcon(project) {
  const text = `${project.project_title} ${project.tools} ${project.role}`.toLowerCase();
  if (text.includes("android") || text.includes("kotlin")) return "smartphone";
  if (text.includes("eer") || text.includes("database design")) return "database";
  if (text.includes("ml") || text.includes("machine learning") || text.includes("prediction")) return "chart";
  if (text.includes("web") || text.includes("pokedex") || text.includes("laravel") || text.includes("php")) return "globe";
  return "folder";
}

function renderAboutParagraphs(text) {
  const container = getEl("about-text");
  container.replaceChildren();
  const paragraphs = String(text || "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  for (const paragraph of paragraphs) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    container.append(p);
  }
}

function renderSkills(skills) {
  const grid = getEl("skills-grid");
  grid.replaceChildren();
  getEl("skills-count").textContent = `${skills.length} ${skills.length === 1 ? "skill" : "skills"}`;

  const groups = new Map();
  for (const skill of skills) {
    const cat = skill.category || "General";
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(skill);
  }

  let index = 0;
  for (const [category, items] of groups.entries()) {
    const card = document.createElement("div");
    card.className = "skill-group reveal";
    card.style.setProperty("--delay", `${index * 60}ms`);
    index++;

    const header = document.createElement("div");
    header.className = "skill-group-header";

    const titleWrap = document.createElement("div");
    titleWrap.className = "skill-group-title";

    const iconWrap = document.createElement("span");
    iconWrap.className = "skill-group-icon";
    iconWrap.append(makeIcon(pickSkillIcon(category)));

    const heading = document.createElement("h3");
    heading.textContent = category;

    titleWrap.append(iconWrap, heading);

    const count = document.createElement("span");
    count.className = "skill-group-count";
    count.textContent = String(items.length).padStart(2, "0");

    header.append(titleWrap, count);

    const tags = document.createElement("div");
    tags.className = "skill-tags";
    for (const item of items) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = item.skill_name;
      tags.append(tag);
    }

    card.append(header, tags);
    grid.append(card);
  }

  observeReveals(grid);
}

function renderProjects(projects) {
  const grid = getEl("projects-grid");
  grid.replaceChildren();
  getEl("projects-count").textContent = `${projects.length} ${projects.length === 1 ? "project" : "projects"}`;

  projects.forEach((project, idx) => {
    const card = document.createElement("article");
    card.className = "project-card reveal";
    card.style.setProperty("--delay", `${(idx % 2) * 70}ms`);

    const body = document.createElement("div");

    const top = document.createElement("div");
    top.className = "project-top";

    const leftMeta = document.createElement("div");
    leftMeta.className = "project-meta-left";

    const iconWrap = document.createElement("span");
    iconWrap.className = "project-icon";
    iconWrap.append(makeIcon(pickProjectIcon(project)));

    const role = document.createElement("span");
    role.className = "project-role";
    role.textContent = [project.role, project.period].filter(Boolean).join(" · ") || "Project";

    leftMeta.append(iconWrap, role);

    const badge = document.createElement("span");
    badge.className = "status-badge";
    badge.textContent = String(project.status || "completed").replace("_", " ");

    top.append(leftMeta, badge);

    const title = document.createElement("h3");
    title.textContent = project.project_title;

    const desc = document.createElement("p");
    desc.className = "project-desc";
    desc.textContent = project.description;

    body.append(top, title, desc);

    const footer = document.createElement("div");
    footer.className = "project-footer";

    const toolsWrap = document.createElement("div");
    toolsWrap.className = "project-tools";
    const tools = String(project.tools || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    for (const tool of tools) {
      const chip = document.createElement("span");
      chip.className = "tool-chip";
      chip.textContent = tool;
      toolsWrap.append(chip);
    }
    footer.append(toolsWrap);

    const liveUrl = safeUrl(project.project_link);
    const repoUrl = safeUrl(project.repo_link);
    if (liveUrl || repoUrl) {
      const links = document.createElement("div");
      links.className = "project-links";
      if (repoUrl) {
        const a = document.createElement("a");
        a.className = "project-link";
        a.href = repoUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.append(makeIcon("github"), document.createTextNode("GitHub"));
        links.append(a);
      }
      if (liveUrl) {
        const a = document.createElement("a");
        a.className = "project-link";
        a.href = liveUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.append(makeIcon("external"), document.createTextNode("Live Demo"));
        links.append(a);
      }
      footer.append(links);
    }

    card.append(body, footer);
    grid.append(card);
  });

  observeReveals(grid);
}

function renderTimeline(targetId, items, titleKey, orgKey) {
  const container = getEl(targetId);
  container.replaceChildren();

  items.forEach((item, idx) => {
    const card = document.createElement("article");
    card.className = "timeline-card reveal";
    card.style.setProperty("--delay", `${idx * 60}ms`);

    const meta = document.createElement("div");
    meta.className = "timeline-meta";

    const period = document.createElement("span");
    period.className = "timeline-period";
    period.append(makeIcon("calendar"), document.createTextNode(item.period || ""));
    meta.append(period);

    if (item.location) {
      const loc = document.createElement("span");
      loc.className = "timeline-location";
      loc.textContent = item.location;
      meta.append(loc);
    }

    const title = document.createElement("h3");
    title.textContent = item[titleKey] || "";

    const org = document.createElement("p");
    org.className = "timeline-org";
    org.textContent = item[orgKey] || "";

    card.append(meta, title, org);

    if (item.description) {
      const desc = document.createElement("p");
      desc.className = "timeline-desc";
      desc.textContent = item.description;
      card.append(desc);
    }

    container.append(card);
  });

  observeReveals(container);
}

function renderCertifications(certs) {
  const container = getEl("certifications-list");
  container.replaceChildren();

  certs.forEach((cert, idx) => {
    const card = document.createElement("article");
    card.className = "cert-card reveal";
    card.style.setProperty("--delay", `${idx * 60}ms`);

    const period = document.createElement("p");
    period.className = "cert-period";
    period.append(makeIcon("award"), document.createTextNode(cert.period || ""));

    const title = document.createElement("h3");
    title.textContent = cert.title || "";

    const issuer = document.createElement("p");
    issuer.className = "cert-issuer";
    issuer.textContent = cert.issuer || "";

    card.append(period, title, issuer);

    if (cert.details) {
      const details = document.createElement("p");
      details.className = "cert-details";
      details.textContent = cert.details;
      card.append(details);
    }

    const url = safeUrl(cert.credential_url);
    if (url) {
      const link = document.createElement("a");
      link.className = "project-link";
      link.style.marginTop = "10px";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(makeIcon("external"), document.createTextNode("View Credential"));
      card.append(link);
    }

    container.append(card);
  });

  observeReveals(container);
}

function renderProfile(profile) {
  if (!profile) return;
  document.title = `${profile.full_name} - Portfolio`;

  const initials = getInitials(profile.full_name);
  getEl("brand-initials").textContent = initials;
  const nameParts = String(profile.full_name || "").split(/\s+/);
  getEl("brand-name").textContent =
    nameParts.length >= 2 ? `${nameParts[0]} ${nameParts[nameParts.length - 1]}` : profile.full_name;
  getEl("profile-title").textContent = profile.title || "";
  getEl("profile-name").textContent = profile.full_name || "";
  getEl("profile-headline").textContent = profile.headline || "";
  getEl("profile-summary").textContent = profile.summary || "";
  getEl("about-title").textContent = profile.about_title || "";
  renderAboutParagraphs(profile.about_text);

  getEl("hero-location").textContent = profile.location || "";
  getEl("portrait-location").textContent = String(profile.location || "").split(",")[0] || "";
  getEl("contact-location").textContent = profile.location || "";
  getEl("footer-name").textContent = profile.full_name || "";
  getEl("copyright-year").textContent = String(new Date().getFullYear());

  const emailText = profile.email || "";
  getEl("hero-email").textContent = emailText;
  getEl("hero-email").href = `mailto:${emailText}`;
  getEl("contact-email").textContent = emailText;
  getEl("contact-email").href = `mailto:${emailText}`;

  if (profile.phone) {
    getEl("contact-phone-row").hidden = false;
    getEl("contact-phone").textContent = profile.phone;
    getEl("contact-phone").href = `tel:${profile.phone.replace(/\s+/g, "")}`;
  } else {
    getEl("contact-phone-row").hidden = true;
  }

  const githubUrl = safeUrl(profile.github);
  const linkedinUrl = safeUrl(profile.linkedin);
  const heroGithub = getEl("hero-github");
  if (githubUrl) {
    heroGithub.href = githubUrl;
    heroGithub.hidden = false;
  } else {
    heroGithub.hidden = true;
  }

  const socials = getEl("contact-socials");
  socials.replaceChildren();
  if (githubUrl) {
    const a = document.createElement("a");
    a.className = "project-link";
    a.href = githubUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.append(makeIcon("github"), document.createTextNode("GitHub"));
    socials.append(a);
  }
  if (linkedinUrl) {
    const a = document.createElement("a");
    a.className = "project-link";
    a.href = linkedinUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.append(makeIcon("external"), document.createTextNode("LinkedIn"));
    socials.append(a);
  }
  getEl("contact-socials-row").hidden = socials.childElementCount === 0;

  const img = getEl("profile-image");
  const fallback = getEl("profile-fallback");
  fallback.textContent = initials;
  const imgUrl = safeImageUrl(profile.profile_image);
  if (imgUrl) {
    img.src = imgUrl;
    img.alt = profile.full_name || "Profile photo";
    img.hidden = false;
    fallback.hidden = true;
    img.onerror = () => {
      img.hidden = true;
      fallback.hidden = false;
    };
  } else {
    img.hidden = true;
    fallback.hidden = false;
  }
}

async function loadPortfolio() {
  try {
    const res = await fetch("/api/portfolio");
    if (!res.ok) throw new Error("Could not load portfolio data.");
    const payload = await res.json();
    const data = payload.data;

    renderProfile(data.profile);
    renderSkills(data.skills || []);
    renderProjects(data.projects || []);
    renderTimeline("education-list", data.education || [], "degree", "school");
    renderTimeline("experience-list", data.experience || [], "job_title", "company");
    renderCertifications(data.certifications || []);
  } catch (error) {
    const box = getEl("site-error");
    box.textContent = `${error.message} Make sure the API server is running.`;
    box.hidden = false;
  }
}

function setupContactForm() {
  const form = getEl("contact-form");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const successBox = getEl("contact-success");
    const errorBox = getEl("contact-error");
    const submitBtn = getEl("contact-submit");

    const originalContent = submitBtn.innerHTML;
    successBox.hidden = true;
    errorBox.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";

    const formData = new FormData(form);
    const body = {
      sender_name: formData.get("sender_name"),
      sender_email: formData.get("sender_email"),
      subject: formData.get("subject"),
      message: formData.get("message"),
    };

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await res.json();
      if (!res.ok) {
        const detail = payload?.error?.fields
          ? Object.values(payload.error.fields).join(" ")
          : payload?.error?.message || "Could not send message.";
        throw new Error(detail);
      }
      form.reset();
      successBox.textContent = "Message sent. Thanks for reaching out!";
      successBox.hidden = false;
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalContent;
    }
  });
}

setupThemeToggle();
setupMobileMenu();
setupActiveNav();
setupRevealObserver();
setupContactForm();
loadPortfolio();
