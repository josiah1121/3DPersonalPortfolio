import { startSphere } from "./sphere.js";
import { startMesh } from "./mesh.js";
import { startProjectPreviews } from "./previews.js";

const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");
const navToggle = document.querySelector(".nav-toggle");
const mobileNav = document.querySelector("#mobile-nav");

function currentTheme() {
  return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#111111" : "#f4f4f2");
  if (themeToggle) {
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

function setNavOpen(open) {
  if (!navToggle || !mobileNav) return;
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  mobileNav.classList.toggle("is-open", open);
}

applyTheme(currentTheme());

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    if (document.startViewTransition && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      const button = themeToggle.getBoundingClientRect();
      root.style.setProperty("--theme-x", (button.left + button.width / 2) + "px");
      root.style.setProperty("--theme-y", (button.top + button.height / 2) + "px");
      document.startViewTransition(() => applyTheme(next));
    } else {
      applyTheme(next);
    }
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* ignore private-mode storage errors */
    }
  });
}

if (navToggle && mobileNav) {
  navToggle.addEventListener("click", () => {
    setNavOpen(navToggle.getAttribute("aria-expanded") !== "true");
  });
  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setNavOpen(false));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setNavOpen(false);
  });
}


startSphere(document.querySelector(".brand-mark"));
startMesh(document.querySelector("#mesh"));
startProjectPreviews();

const skills = document.querySelector(".skills-board");
if (skills) {
  function showSkill() {
    const selected = skills.querySelector("input:checked");
    skills.querySelectorAll(".examples article").forEach(panel => {
      panel.hidden = panel.id !== selected.getAttribute("aria-controls");
    });
    skills.querySelectorAll(".symbol").forEach(icon => {
      icon.style.display = icon.classList.contains("symbol-" + selected.value) ? "" : "none";
    });
  }
  skills.addEventListener("change", showSkill);
  showSkill();
}

// Content stays visible even when observers or animations are unavailable.
if (window.IntersectionObserver && window.matchMedia) {
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const pulse = () => {
    if (!motion.matches || !skills) return;
    skills.classList.remove("pulse");
    requestAnimationFrame(() => requestAnimationFrame(() => skills.classList.add("pulse")));
  };
  skills?.addEventListener("change", pulse);
  const arrivals = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      arrivals.unobserve(target);
      if (!motion.matches) continue;
      target.classList.add("entering");
      if (target === skills) pulse();
    }
  }, { threshold: .08 });
  document.querySelectorAll(".skills-board, .credentials, .feature-card, .feature-visual, .project-card, .contact-list, .section > .wrap > h2")
    .forEach(element => arrivals.observe(element));
}

// The featured project belongs to Projects even though it precedes the gallery.
const nav = document.querySelector(".pill-nav");
if (nav && window.ResizeObserver) {
  const links = [...nav.querySelectorAll("a")];
  const sections = [...document.querySelectorAll("main > section")];
  const header = document.querySelector(".site-header");
  let current;
  let pending = false;

  function updatePosition() {
    pending = false;
    const remaining = root.scrollHeight - window.innerHeight;
    const progress = Math.max(0, Math.min(1, window.scrollY / Math.max(1, remaining)));
    const section = sections.filter(item => item.getBoundingClientRect().top <= window.innerHeight * .35).pop();
    let id = section?.id || "top";
    if (id === "strikezone") id = "projects";
    if (progress >= .999) id = "contact";
    header.style.setProperty("--progress", progress);
    if (current === id) return;
    current = id;
    header.querySelectorAll("nav a").forEach(link => {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    const active = links.find(link => link.hash === "#" + id);
    if (active) {
      nav.style.setProperty("--marker-x", active.offsetLeft + "px");
      nav.style.setProperty("--marker-width", active.offsetWidth + "px");
    }
  }

  function scheduleUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updatePosition);
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  const layout = new ResizeObserver(() => {
    current = null;
    scheduleUpdate();
  });
  layout.observe(document.body);
  layout.observe(nav);
  updatePosition();
}
