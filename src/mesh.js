// Project a twisted ribbon of particles. Each point keeps its place as the surface turns.
export function startMesh(canvas) {
  if (!canvas || !window.CanvasRenderingContext2D) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, PI } = Math;
  let width, height, frame, last = 0, time = 0, visible = false;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  let rippleStart = -2, rippleX = 0, rippleY = 0;

  // Stable jitter breaks up the regular grid without flickering between frames.
  const scatter = Float32Array.from({ length: 24000 }, () => Math.random() - .5);
  function paint() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getComputedStyle(canvas).color;
    const phase = .65 + time * .36 + x;
    const tilt = .34 + .12 * sin(time * .57) + y * .32;
    const columns = width < 500 ? 176 : 300;
    const rows = width < 500 ? 25 : 40;
    const age = time - rippleStart;
    const assemble = motion.matches ? 0 : Math.max(0, 1 - time / 1.45) ** 3;
    const wave = !motion.matches && age < 1.15;
    const scale = width / 3.05;
    for (let i = 0; i < columns; i++) {
      const u = 2 * PI * i / columns;
      const roll = 2 * u + phase;
      const rise = .27 * sin(roll - .65) + .07 * cos(3 * u + phase);
      const radial = .38 * cos(roll);
      const cx = cos(u), dx = radial * cx;
      const cy = sin(u) * tilt + rise, dy = radial * sin(u) * tilt + .36 * sin(roll);
      const depth = .5 + .5 * sin(u);
      const size = (width < 500 ? .64 : .8) * (.9 + .4 * depth);
      ctx.globalAlpha = .63 + .31 * depth;
      ctx.beginPath();
      for (let j = 0; j < rows; j++) {
        const v = 2 * j / (rows - 1) - 1;
        const k = 2 * (i * rows + j);
        const loose = j % 9 === 1;
        const spread = assemble * 1.35 + (loose ? .10 + .07 * sin(time + 3 * u) : .009);
        let px = width / 2 + scale * (cx + v * dx + scatter[k] * spread);
        let py = height / 2 + scale * (.71 * (cy + v * dy) + scatter[k + 1] * spread);
        // A short radial pulse travels from the tap and settles back into the ribbon.
        if (wave) {
          const rx = px - rippleX, ry = py - rippleY;
          const distance = Math.sqrt(rx * rx + ry * ry);
          const offset = distance / width - age * .87;
          if (Math.abs(offset) < .14) {
            const push = (1 + cos(offset * PI / .14)) * .032 * width
              * (1 - age / 1.15) / Math.max(distance, 1);
            px += rx * push;
            py += ry * push;
          }
        }
        const radius = size * (loose ? .65 : 1 + scatter[k] * .6);
        ctx.moveTo(px + radius, py);
        ctx.arc(px, py, radius, 0, 2 * PI);
      }
      ctx.fill();
    }
  }

  function animate(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    time += dt;
    x += (targetX - x) * dt * 5;
    y += (targetY - y) * dt * 5;
    paint();
    frame = requestAnimationFrame(animate);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const ratio = Math.min(3, window.devicePixelRatio);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
    if (!motion.matches) frame = requestAnimationFrame(animate);
  }

  canvas.addEventListener("click", event => {
    if (motion.matches) return;
    rippleX = event.offsetX;
    rippleY = event.offsetY;
    rippleStart = time;
  });

  const hero = canvas.parentElement;
  hero.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const rect = hero.getBoundingClientRect();
    targetX = (event.clientX - rect.left) / rect.width - .5;
    targetY = (event.clientY - rect.top) / rect.height - .5;
  });
  hero.addEventListener("pointerleave", () => { targetX = targetY = 0; });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  new ResizeObserver(refresh).observe(canvas);
  new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
}
