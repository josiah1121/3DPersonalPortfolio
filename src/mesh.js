import * as THREE from "three";

function bandPoint(u, v, radius, height, twist, fold) {
  const bottomAngle = u;
  const topAngle = u + twist;
  const x0 = radius * Math.cos(bottomAngle);
  const z0 = radius * Math.sin(bottomAngle);
  const x1 = radius * Math.cos(topAngle);
  const z1 = radius * Math.sin(topAngle);

  const rim = fold * Math.sin(u * 2.0 + twist * 0.35);
  const y0 = -height * 0.5 + rim * 0.22;
  const y1 = height * 0.5 + rim * 0.35 + fold * 1.7 * Math.cos(u + 0.15);

  return new THREE.Vector3(
    x0 + (x1 - x0) * v,
    y0 + (y1 - y0) * v,
    z0 + (z1 - z0) * v,
  );
}

function buildHelixFamily(count, samples, radius, height, twist, wind, phase) {
  const positions = [];
  for (let i = 0; i < count; i += 1) {
    const offset = (i / count) * Math.PI * 2 + phase;
    for (let s = 0; s < samples; s += 1) {
      const t0 = s / samples;
      const t1 = (s + 1) / samples;
      const a = bandPoint(offset + wind * Math.PI * 2 * t0, t0, radius, height, twist, 0.2);
      const b = bandPoint(offset + wind * Math.PI * 2 * t1, t1, radius, height, twist, 0.2);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

export function startMesh(canvas) {
  if (!canvas) return () => {};

  const reduceMotion = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = typeof window.matchMedia === "function"
    && window.matchMedia("(pointer: coarse)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    return () => {};
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0.0, 0.04, 5.7);

  const group = new THREE.Group();
  scene.add(group);

  const radius = 1.08;
  const height = radius * 1.05;
  const lines = coarse ? 68 : 98;
  const samples = coarse ? 48 : 70;
  const wind = 0.3;
  const material = new THREE.LineBasicMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });

  let twist = 1.72;
  let familyA = new THREE.LineSegments(
    buildHelixFamily(lines, samples, radius, height, twist, wind, 0.08),
    material,
  );
  let familyB = new THREE.LineSegments(
    buildHelixFamily(lines, samples, radius, height, -twist, -wind, 0.08),
    material,
  );
  group.add(familyA, familyB);

  let frame = 0;
  let running = true;
  let spin = 0.22;
  let tilt = 1.05;
  let targetTilt = 1.05;

  function applyTheme() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    material.color.set(dark ? 0xf2f2f2 : 0x3a3a3a);
    material.opacity = dark ? 0.26 : 0.28;
    material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    material.needsUpdate = true;
  }

  function resize() {
    const size = Math.min(canvas.clientWidth || 280, 360);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }

  function rebuild(nextTwist) {
    group.remove(familyA, familyB);
    familyA.geometry.dispose();
    familyB.geometry.dispose();
    familyA = new THREE.LineSegments(
      buildHelixFamily(lines, samples, radius, height, nextTwist, wind, 0.08),
      material,
    );
    familyB = new THREE.LineSegments(
      buildHelixFamily(lines, samples, radius, height, -nextTwist, -wind, 0.08),
      material,
    );
    group.add(familyA, familyB);
  }

  function draw() {
    group.rotation.x = tilt;
    group.rotation.y = spin;
    group.rotation.z = -0.18;
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (!running) return;
    if (!reduceMotion) {
      const t = now * 0.001;
      spin += 0.0026;
      tilt += (targetTilt - tilt) * 0.04;
      const nextTwist = 1.72 + Math.sin(t * 0.26) * 0.12;
      if (Math.abs(nextTwist - twist) > 0.01) {
        twist = nextTwist;
        rebuild(twist);
      }
    }
    draw();
    frame = window.requestAnimationFrame(tick);
  }

  function onPointer(event) {
    if (reduceMotion) return;
    const rect = canvas.getBoundingClientRect();
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    targetTilt = 1.05 + ny * 0.07;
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

  applyTheme();
  resize();

  const observer = new MutationObserver(() => {
    applyTheme();
    draw();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("resize", () => {
    resize();
    draw();
  });
  canvas.addEventListener("pointermove", onPointer);
  document.addEventListener("visibilitychange", onVisibility);

  if (reduceMotion) draw();
  else frame = window.requestAnimationFrame(tick);

  return () => {
    running = false;
    window.cancelAnimationFrame(frame);
    observer.disconnect();
    familyA.geometry.dispose();
    familyB.geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
