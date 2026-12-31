function mediaMatches(query) {
  return typeof window.matchMedia === "function" && window.matchMedia(query).matches;
}

function prefersReducedMotion() {
  return mediaMatches("(prefers-reduced-motion: reduce)");
}

function isTouchPreview() {
  return mediaMatches("(hover: none), (pointer: coarse)");
}

function loadSources(video) {
  if (video.dataset.loaded === "true") return;
  video.querySelectorAll("source[data-src]").forEach((source) => {
    source.src = source.dataset.src;
  });
  video.load();
  video.dataset.loaded = "true";
}

function playPreview(card) {
  const video = card.querySelector("video");
  const art = card.querySelector(".art");
  if (!video || !art) return;
  loadSources(video);
  const play = video.play();
  if (play && typeof play.then === "function") {
    play.then(() => art.classList.add("is-playing")).catch(() => {});
  } else {
    art.classList.add("is-playing");
  }
}

function stopPreview(card) {
  const video = card.querySelector("video");
  const art = card.querySelector(".art");
  if (!video || !art) return;
  video.pause();
  try {
    video.currentTime = 0;
  } catch {
    /* ignore seek errors before metadata */
  }
  art.classList.remove("is-playing");
}

export function startProjectPreviews() {
  const cards = [...document.querySelectorAll(".project-card")].filter((card) => card.querySelector("video"));
  if (!cards.length || prefersReducedMotion()) return;

  let activeTouchCard = null;

  cards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      if (isTouchPreview()) return;
      playPreview(card);
    });
    card.addEventListener("mouseleave", () => {
      if (isTouchPreview()) return;
      stopPreview(card);
    });
    card.addEventListener("focusin", () => playPreview(card));
    card.addEventListener("focusout", (event) => {
      if (!card.contains(event.relatedTarget)) stopPreview(card);
    });
  });

  if (!window.IntersectionObserver) return;

  const ratios = new Map();
  const observer = new IntersectionObserver((entries) => {
    if (!isTouchPreview() || prefersReducedMotion()) return;
    entries.forEach((entry) => ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0));
    const next = [...ratios.entries()]
      .filter(([, ratio]) => ratio >= 0.6)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    if (activeTouchCard && activeTouchCard !== next) stopPreview(activeTouchCard);
    if (next && next !== activeTouchCard) playPreview(next);
    activeTouchCard = next;
  }, { threshold: [0, 0.6, 1] });

  cards.forEach((card) => observer.observe(card));
}
