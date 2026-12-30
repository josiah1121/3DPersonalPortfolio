function torusPoint(u, v, R, r) {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const cv = Math.cos(v);
  const sv = Math.sin(v);
  return {
    x: (R + r * cv) * cu,
    y: r * sv,
    z: (R + r * cv) * su,
  };
}

function rotate(point, ax, ay) {
  const cosy = Math.cos(ay);
  const siny = Math.sin(ay);
  const x1 = point.x * cosy - point.z * siny;
  const z1 = point.x * siny + point.z * cosy;
  const cosx = Math.cos(ax);
  const sinx = Math.sin(ax);
  return {
    x: x1,
    y: point.y * cosx - z1 * sinx,
    z: point.y * sinx + z1 * cosx,
  };
}

function project(point, scale, cx, cy) {
  const depth = 3.4;
  const f = depth / (depth + point.z);
  return {
    x: cx + point.x * scale * f,
    y: cy + point.y * scale * f,
    z: point.z,
  };
}

export function startMesh(canvas) {
  if (!canvas) return () => {};

  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const reduceMotion = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const R = 1.05;
  const r = 0.38;
  const rings = 32;
  const segments = 64;
  let frame = 0;
  let running = true;
  let angle = 0.4;

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.min(canvas.clientWidth || 280, 360);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return size;
  }

  function strokeColor() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return dark ? "rgba(236,236,236,0.72)" : "rgba(28,28,28,0.62)";
  }

  function draw() {
    const size = sizeCanvas();
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    const scale = size * 0.28;
    const ax = 1.05;
    const ay = angle;
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = strokeColor();
    ctx.lineJoin = "round";

    for (let i = 0; i < rings; i += 1) {
      const u = (i / rings) * Math.PI * 2;
      ctx.beginPath();
      for (let j = 0; j <= segments; j += 1) {
        const v = (j / segments) * Math.PI * 2;
        const p = project(rotate(torusPoint(u, v, R, r), ax, ay), scale, cx, cy);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    for (let j = 0; j < segments; j += 2) {
      const v = (j / segments) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= rings; i += 1) {
        const u = (i / rings) * Math.PI * 2;
        const p = project(rotate(torusPoint(u, v, R, r), ax, ay), scale, cx, cy);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  function tick() {
    if (!running) return;
    if (!reduceMotion) angle += 0.0032;
    draw();
    frame = window.requestAnimationFrame(tick);
  }

  function onVisibility() {
    if (document.hidden) {
      running = false;
      window.cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      tick();
    }
  }

  const observer = new MutationObserver(() => draw());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("resize", draw);
  document.addEventListener("visibilitychange", onVisibility);

  if (reduceMotion) draw();
  else tick();

  return () => {
    running = false;
    window.cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("resize", draw);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
