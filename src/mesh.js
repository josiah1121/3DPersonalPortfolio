function ribbonPoint(u, v, radius, width, twists, phase) {
  const half = twists * 0.5;
  const twist = u * half + phase;
  const radial = radius + width * v * Math.cos(twist);
  return {
    x: radial * Math.cos(u),
    y: width * v * Math.sin(twist),
    z: radial * Math.sin(u),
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
  const depth = 3.6;
  const f = depth / (depth + point.z);
  return {
    x: cx + point.x * scale * f,
    y: cy + point.y * scale * f,
  };
}

export function startMesh(canvas) {
  if (!canvas) return () => {};

  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const reduceMotion = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = typeof window.matchMedia === "function"
    && window.matchMedia("(pointer: coarse)").matches;
  const hairlines = coarse ? 48 : 72;
  const samples = coarse ? 150 : 220;
  const radius = 1.08;
  const width = 0.4;
  const twists = 2;

  let frame = 0;
  let running = true;
  let time = 0;
  let spin = 0.35;
  let tilt = 0.92;
  let targetTilt = 0.92;
  let targetSpin = 0.35;

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const size = Math.min(canvas.clientWidth || 280, 360);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return size;
  }

  function strokeStyle() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return dark ? "rgba(236,236,236,0.38)" : "rgba(28,28,28,0.4)";
  }

  function draw() {
    const size = sizeCanvas();
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    const scale = size * 0.255;
    const phase = reduceMotion ? 0.35 : Math.sin(time * 0.35) * 0.22;
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = strokeStyle();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    for (let i = 0; i < hairlines; i += 1) {
      const v = hairlines === 1 ? 0 : (i / (hairlines - 1)) * 2 - 1;
      ctx.beginPath();
      for (let j = 0; j <= samples; j += 1) {
        const u = (j / samples) * Math.PI * 2;
        const point = rotate(ribbonPoint(u, v, radius, width, twists, phase), tilt, spin);
        const p = project(point, scale, cx, cy);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  function tick(now) {
    if (!running) return;
    time = now * 0.001;
    if (!reduceMotion) {
      spin += (targetSpin - spin) * 0.04;
      tilt += (targetTilt - tilt) * 0.04;
      targetSpin += 0.0034;
    }
    draw();
    frame = window.requestAnimationFrame(tick);
  }

  function onPointer(event) {
    if (reduceMotion) return;
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    targetTilt = 0.92 + ny * 0.18;
    targetSpin += nx * 0.01;
  }

  function onScroll() {
    if (reduceMotion) return;
    const y = Math.min(window.scrollY / 480, 1);
    targetTilt = 0.92 + y * 0.16;
  }

  function onVisibility() {
    if (document.hidden) {
      running = false;
      window.cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      frame = window.requestAnimationFrame(tick);
    }
  }

  const observer = new MutationObserver(() => draw());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("resize", draw);
  window.addEventListener("scroll", onScroll, { passive: true });
  canvas.addEventListener("pointermove", onPointer);
  document.addEventListener("visibilitychange", onVisibility);

  if (reduceMotion) draw();
  else frame = window.requestAnimationFrame(tick);

  return () => {
    running = false;
    window.cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("resize", draw);
    window.removeEventListener("scroll", onScroll);
    canvas.removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
