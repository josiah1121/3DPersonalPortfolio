export function startSphere(canvas) {
  if (!canvas || !window.CanvasRenderingContext2D) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Distribute dots evenly on the globe using the golden angle.
  const count = 224;
  const dots = Array.from({ length: count }, (_, i) => {
    const y = (2 * i + 1) / count - 1;
    const radius = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return { x: radius * Math.cos(angle), y, z: radius * Math.sin(angle) };
  });
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame, last = 0, angle = 0;
  ctx.translate(45, 45);
  ctx.rotate(-0.38);

  function draw(now) {
    if (!motion.matches) frame = requestAnimationFrame(draw);
    if (now - last < 32 && last) return;
    angle += Math.min(now - last, 50) * .0008;
    last = now;
    ctx.clearRect(-64, -64, 128, 128);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    for (const dot of dots) {
      const x = dot.x * cos + dot.z * sin;
      const depth = (dot.z * cos - dot.x * sin + 1) / 2;
      ctx.globalAlpha = .23 + .77 * depth;
      ctx.beginPath();
      ctx.arc(40 * x, 40 * dot.y, .95 + 1.25 * depth, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    ctx.fillStyle = getComputedStyle(canvas).color;
    last = 0;
    draw(0);
  }

  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  new MutationObserver(refresh).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  refresh();
}
