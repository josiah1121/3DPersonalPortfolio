import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

const FOLD = 0.16;

function bandPoint(u, v, radius, height, twist) {
  const bottomAngle = u;
  const topAngle = u + twist;
  const x0 = radius * Math.cos(bottomAngle);
  const z0 = radius * Math.sin(bottomAngle);
  const x1 = radius * Math.cos(topAngle);
  const z1 = radius * Math.sin(topAngle);

  const rim = FOLD * Math.sin(u * 2.0 + twist * 0.35);
  const y0 = -height * 0.5 + rim * 0.18;
  const y1 = height * 0.5 + rim * 0.28 + FOLD * 1.15 * Math.cos(u + 0.15);

  return new THREE.Vector3(
    x0 + (x1 - x0) * v,
    y0 + (y1 - y0) * v,
    z0 + (z1 - z0) * v,
  );
}

function bandNormal(u, v, radius, height, twist) {
  const eps = 0.0015;
  const point = bandPoint(u, v, radius, height, twist);
  const along = bandPoint(u + eps, v, radius, height, twist).sub(point);
  const across = bandPoint(u, Math.min(1, v + eps), radius, height, twist).sub(point);
  const normal = new THREE.Vector3().crossVectors(along, across);
  if (normal.lengthSq() < 1e-10) normal.set(point.x, 0, point.z);
  normal.normalize();
  if (normal.x * point.x + normal.z * point.z < 0) normal.negate();
  return normal;
}

function helixVertexCount(count, samples) {
  return count * samples * 2;
}

function createHelixGeometry(count, samples) {
  const vertices = helixVertexCount(count, samples);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute("aNormal", new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  return geometry;
}

function writeHelixFamily(geometry, count, samples, radius, height, twist, wind, phase) {
  const positions = geometry.getAttribute("position").array;
  const normals = geometry.getAttribute("aNormal").array;
  let cursor = 0;

  for (let i = 0; i < count; i += 1) {
    const offset = (i / count) * Math.PI * 2 + phase;
    for (let s = 0; s < samples; s += 1) {
      const t0 = s / samples;
      const t1 = (s + 1) / samples;
      const u0 = offset + wind * Math.PI * 2 * t0;
      const u1 = offset + wind * Math.PI * 2 * t1;
      const a = bandPoint(u0, t0, radius, height, twist);
      const b = bandPoint(u1, t1, radius, height, twist);
      const na = bandNormal(u0, t0, radius, height, twist);
      const nb = bandNormal(u1, t1, radius, height, twist);

      positions[cursor] = a.x;
      positions[cursor + 1] = a.y;
      positions[cursor + 2] = a.z;
      normals[cursor] = na.x;
      normals[cursor + 1] = na.y;
      normals[cursor + 2] = na.z;
      cursor += 3;

      positions[cursor] = b.x;
      positions[cursor + 1] = b.y;
      positions[cursor + 2] = b.z;
      normals[cursor] = nb.x;
      normals[cursor + 1] = nb.y;
      normals[cursor + 2] = nb.z;
      cursor += 3;
    }
  }

  geometry.getAttribute("position").needsUpdate = true;
  geometry.getAttribute("aNormal").needsUpdate = true;
}

function rimPositions(v, samples, radius, height, twist) {
  const positions = [];
  for (let i = 0; i <= samples; i += 1) {
    const u = (i / samples) * Math.PI * 2;
    const point = bandPoint(u, v, radius, height, twist);
    positions.push(point.x, point.y, point.z);
  }
  return positions;
}

function createLineMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x3a3a3a) },
      uOpacity: { value: 0.34 },
      uFace: { value: 0.16 },
      uEdge: { value: 0.95 },
      uBack: { value: 0.42 },
      uPower: { value: 1.85 },
    },
    vertexShader: `
      attribute vec3 aNormal;
      varying float vFresnel;
      varying float vSide;
      uniform float uBack;
      uniform float uPower;

      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vec3 viewNormal = normalize(normalMatrix * aNormal);
        vec3 viewDir = normalize(-viewPosition.xyz);
        float facing = dot(viewNormal, viewDir);
        vSide = facing >= 0.0 ? 1.0 : uBack;
        vFresnel = pow(1.0 - abs(facing), uPower);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uFace;
      uniform float uEdge;
      varying float vFresnel;
      varying float vSide;

      void main() {
        float alpha = mix(uFace, uEdge, vFresnel) * vSide * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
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
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
  camera.position.set(0.0, 0.0, 9.15);

  const group = new THREE.Group();
  scene.add(group);

  const radius = 1.12;
  const height = radius * 1.22;
  const lines = coarse ? 78 : 118;
  const samples = coarse ? 56 : 84;
  const rimSamples = coarse ? 140 : 220;
  const wind = 0.28;
  const meshMaterial = createLineMaterial();

  let twist = 1.68;
  const familyAGeometry = createHelixGeometry(lines, samples);
  const familyBGeometry = createHelixGeometry(lines, samples);
  writeHelixFamily(familyAGeometry, lines, samples, radius, height, twist, wind, 0.08);
  writeHelixFamily(familyBGeometry, lines, samples, radius, height, -twist, -wind, 0.08);

  const familyA = new THREE.LineSegments(familyAGeometry, meshMaterial);
  const familyB = new THREE.LineSegments(familyBGeometry, meshMaterial);

  const rimMaterial = new LineMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    linewidth: coarse ? 1.35 : 1.7,
    worldUnits: false,
  });

  const topRimGeometry = new LineGeometry();
  const bottomRimGeometry = new LineGeometry();
  topRimGeometry.setPositions(rimPositions(1, rimSamples, radius, height, twist));
  bottomRimGeometry.setPositions(rimPositions(0, rimSamples, radius, height, twist));
  const topRim = new Line2(topRimGeometry, rimMaterial);
  const bottomRim = new Line2(bottomRimGeometry, rimMaterial);
  topRim.computeLineDistances();
  bottomRim.computeLineDistances();

  group.add(familyA, familyB, topRim, bottomRim);
  group.scale.set(3.08, 1.2, 1.28);

  let frame = 0;
  let running = true;
  let spin = 0.32;
  let tilt = 1.04;
  let targetTilt = 1.04;

  function applyTheme() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    meshMaterial.uniforms.uColor.value.set(dark ? 0xf4f4f4 : 0x2c2c2c);
    meshMaterial.uniforms.uOpacity.value = dark ? 0.78 : 0.7;
    meshMaterial.uniforms.uFace.value = dark ? 0.34 : 0.38;
    meshMaterial.uniforms.uEdge.value = dark ? 1.0 : 0.96;
    meshMaterial.uniforms.uBack.value = dark ? 0.46 : 0.52;
    meshMaterial.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    meshMaterial.needsUpdate = true;

    rimMaterial.color.set(dark ? 0xffffff : 0x1c1c1c);
    rimMaterial.opacity = dark ? 0.96 : 0.86;
    rimMaterial.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    rimMaterial.needsUpdate = true;
  }

  function resize() {
    const width = Math.max(canvas.clientWidth || window.innerWidth, 1);
    const heightPx = Math.max(canvas.clientHeight || 420, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, heightPx, false);
    camera.aspect = width / heightPx;
    camera.updateProjectionMatrix();
    rimMaterial.resolution.set(width * dpr, heightPx * dpr);

    const narrow = width < 860;
    const fit = narrow ? Math.min(1, width / 760) : 1;
    group.scale.set(3.08 * fit, 1.2 * fit, 1.28 * fit);
    camera.position.z = narrow ? 8.2 : 9.15;
  }

  function rebuild(nextTwist) {
    writeHelixFamily(familyAGeometry, lines, samples, radius, height, nextTwist, wind, 0.08);
    writeHelixFamily(familyBGeometry, lines, samples, radius, height, -nextTwist, -wind, 0.08);
    topRimGeometry.setPositions(rimPositions(1, rimSamples, radius, height, nextTwist));
    bottomRimGeometry.setPositions(rimPositions(0, rimSamples, radius, height, nextTwist));
    topRim.computeLineDistances();
    bottomRim.computeLineDistances();
  }

  function draw() {
    group.rotation.x = tilt;
    group.rotation.y = spin;
    group.rotation.z = -0.12;
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (!running) return;
    if (!reduceMotion) {
      const t = now * 0.001;
      spin += 0.0022;
      tilt += (targetTilt - tilt) * 0.04;
      const nextTwist = 1.68 + Math.sin(t * 0.24) * 0.1;
      if (Math.abs(nextTwist - twist) > 0.012) {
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
    targetTilt = 1.04 + ny * 0.05;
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
    familyAGeometry.dispose();
    familyBGeometry.dispose();
    topRimGeometry.dispose();
    bottomRimGeometry.dispose();
    meshMaterial.dispose();
    rimMaterial.dispose();
    renderer.dispose();
  };
}
