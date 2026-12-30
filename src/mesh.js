import * as THREE from "three";

function torusPoint(u, v, major, minor) {
  const ring = major + minor * Math.cos(v);
  return new THREE.Vector3(
    ring * Math.cos(u),
    minor * Math.sin(v),
    ring * Math.sin(u),
  );
}

function buildHelixFamily(count, samples, major, minor, turns, phase) {
  const positions = [];
  for (let i = 0; i < count; i += 1) {
    const offset = (i / count) * Math.PI * 2;
    for (let s = 0; s < samples; s += 1) {
      const u0 = (s / samples) * Math.PI * 2;
      const u1 = ((s + 1) / samples) * Math.PI * 2;
      const a = torusPoint(u0, turns * u0 + offset + phase, major, minor);
      const b = torusPoint(u1, turns * u1 + offset + phase, major, minor);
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
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  camera.position.set(0.06, 0.3, 6.15);

  const group = new THREE.Group();
  scene.add(group);

  const major = 0.9;
  const minor = 0.64;
  const lines = coarse ? 48 : 78;
  const samples = coarse ? 88 : 128;
  const material = new THREE.LineBasicMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });

  let phase = 0.2;
  let familyA = new THREE.LineSegments(
    buildHelixFamily(lines, samples, major, minor, 2.15, phase),
    material,
  );
  let familyB = new THREE.LineSegments(
    buildHelixFamily(lines, samples, major, minor, -2.15, phase * 0.6),
    material,
  );
  group.add(familyA, familyB);
  group.scale.setScalar(0.9);

  let frame = 0;
  let running = true;
  let spin = 0.32;
  let tilt = 0.8;
  let targetTilt = 0.8;

  function applyTheme() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    material.color.set(dark ? 0xf2f2f2 : 0x3a3a3a);
    material.opacity = dark ? 0.18 : 0.16;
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

  function rebuild(nextPhase) {
    group.remove(familyA, familyB);
    familyA.geometry.dispose();
    familyB.geometry.dispose();
    familyA = new THREE.LineSegments(
      buildHelixFamily(lines, samples, major, minor, 2.15, nextPhase),
      material,
    );
    familyB = new THREE.LineSegments(
      buildHelixFamily(lines, samples, major, minor, -2.15, nextPhase * 0.6),
      material,
    );
    group.add(familyA, familyB);
  }

  function draw() {
    group.rotation.x = tilt;
    group.rotation.y = spin;
    group.rotation.z = -0.22;
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (!running) return;
    if (!reduceMotion) {
      const t = now * 0.001;
      spin += 0.0031;
      tilt += (targetTilt - tilt) * 0.04;
      const nextPhase = 0.2 + Math.sin(t * 0.28) * 0.35;
      if (Math.abs(nextPhase - phase) > 0.012) {
        phase = nextPhase;
        rebuild(phase);
      }
    }
    draw();
    frame = window.requestAnimationFrame(tick);
  }

  function onPointer(event) {
    if (reduceMotion) return;
    const rect = canvas.getBoundingClientRect();
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    targetTilt = 0.8 + ny * 0.08;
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
