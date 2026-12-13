import {
  CanvasTexture,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
} from "three";
import {
  applyTowerLighting,
  makeAerialTraffic,
  makeBillboardAnimation,
  makeTowerLightMask,
} from "./torontoCityLights.js";
import {
  aerialFade,
  aerialPath,
  atmospherePath,
  ontarioPath,
} from "./nightFlightRoutes.js";

const { clamp, lerp, smoothstep } = MathUtils;
const photoAspect = 16 / 9;
const radians = Math.PI / 180;
export const flightFov = 49;

const shot = (x, y, zoom, opacity) => ({ x, y, zoom, opacity });
const streetPath = [
  shot(0, 0, 1.012, 1),
  shot(-0.055, 0.148, 1.33, 1),
  shot(-0.075, 0.46, 1.47, 0),
];
const skylinePath = [
  shot(0, 0, 1.01, 0.78),
  shot(-0.028, 0.082, 1.07, 0.96),
  shot(-0.025, 0.026, 1.11, 1),
  shot(-0.014, 0.28, 1.14, 0.9),
  shot(0.008, 0.87, 1.18, 0.1),
  shot(0.015, 1.12, 1.2, 0),
];
export function samplePath(path, position) {
  const i = Math.min(Math.floor(position), path.length - 1);
  const to = path[i + 1] ?? path[i];
  const t = position - Math.floor(position);
  const from = path[i];
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    zoom: lerp(from.zoom, to.zoom, t),
    opacity: lerp(from.opacity, to.opacity, t),
  };
}

function paintedTexture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function streetRelief(u, v) {
  const lane = 1.67 / (1 + 3.9 * clamp((v - 0.635) / 0.41, 0, 1));
  const side = smoothstep(Math.abs(u - 0.673), 0.065, 0.45);
  const façades = lerp(1.28, 0.65, side);
  return lerp(façades, lane, smoothstep(v, 0.6, 0.69));
}

function skylineRelief(u, v) {
  return 1.1 - smoothstep(v, 0.4, 1) * 0.3 + Math.sin(u * Math.PI * 2) * 0.017;
}

function artworkGeometry(relief, extendBelow) {
  const columns = 42;
  const rows = 28;
  const geometry = new PlaneGeometry(1, 1, columns, rows);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let index = 0; index < positions.count; index++) {
    const u = uv.getX(index);
    const v = 1 - uv.getY(index);
    const y = v * (1 + extendBelow);
    const sample = Math.min(1, y);
    const distance = relief(u, sample);
    positions.setXYZ(
      index,
      (u - 0.5) * distance,
      (0.5 - y) * distance,
      1 - distance,
    );
    uv.setXY(index, u, 1 - sample);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function addLayer(
  scene,
  order,
  {
    url,
    map,
    relief = () => 1,
    extendBelow = 0,
    alphaMap,
    towerLight,
    anisotropy = 1,
  } = {},
) {
  const material = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0,
    alphaMap,
  });
  const offset = new Vector2();
  // Keep the panorama centered in projection while preserving each vertex's depth.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.artOffset = { value: offset };
    shader.vertexShader = "uniform vec2 artOffset;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed.xy += artOffset * (1.0 - position.z);",
    );
    if (towerLight) applyTowerLighting(shader, towerLight);
  };
  if (towerLight) {
    material.customProgramCacheKey = () =>
      towerLight.mask ? "tower-light-mask" : "tower-light-close";
    material.userData.towerLightMask = towerLight.mask;
  }
  const mesh = new Mesh(artworkGeometry(relief, extendBelow), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  const layer = {
    mesh,
    relief,
    offset,
    width: 1,
    height: 1,
    x: 0.5,
    y: 0.5,
    ready: !!map,
  };
  if (map) material.map = map;
  if (url) {
    material.map = new TextureLoader().load(url, () => {
      layer.ready = true;
    });
    material.map.colorSpace = SRGBColorSpace;
    material.map.anisotropy = anisotropy;
  }
  return layer;
}

function transitionMask({
  towerLeft,
  towerRight,
  topShift = 0,
  featherGrowth = 0.34,
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ink = canvas.getContext("2d");
  const tex = new CanvasTexture(canvas);
  let previous = -1;

  function paint(value) {
    const step = Math.round(value * 20);
    if (step === previous) return;
    previous = step;
    const amount = step / 20;
    const gradient = ink.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(topShift * amount, "#000000");
    gradient.addColorStop(0.12 + amount * featherGrowth, "#ffffff");
    ink.fillStyle = gradient;
    ink.fillRect(0, 0, canvas.width, canvas.height);
    if (step) {
      const left = towerLeft * canvas.width;
      const right = towerRight * canvas.width;
      const cut = ink.createLinearGradient(left, 0, right, 0);
      cut.addColorStop(0, "#00000000");
      cut.addColorStop(0.34, `rgb(0 0 0 / ${amount})`);
      cut.addColorStop(0.66, `rgb(0 0 0 / ${amount})`);
      cut.addColorStop(1, "#00000000");
      ink.fillStyle = cut;
      ink.fillRect(left, 0, right - left, canvas.height * 0.82);
    }
    tex.needsUpdate = true;
  }

  paint(0);
  return { tex, paint };
}

function topFeather() {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 120;
  const ink = canvas.getContext("2d");
  const edge = ink.createLinearGradient(0, 0, 0, 15);
  edge.addColorStop(0, "#000000");
  edge.addColorStop(1, "#ffffff");
  ink.fillStyle = edge;
  ink.fillRect(0, 0, canvas.width, canvas.height);
  return new CanvasTexture(canvas);
}

function hazeTexture(kind) {
  return paintedTexture(480, 216, (ink, width, height) => {
    const lights =
      kind === "aurora"
        ? [
            [0.32, 0.55, 0.35, "#997af589"],
            [0.57, 0.42, 0.29, "#75ecce7c"],
            [0.72, 0.52, 0.25, "#54a6e582"],
          ]
        : [
            [0.23, 0.6, 0.26, "#736696b0"],
            [0.51, 0.46, 0.34, "#bcb5d794"],
            [0.76, 0.61, 0.31, "#7f77a495"],
          ];
    ink.scale(1, 0.48);
    for (const [x, y, radius, color] of lights) {
      const centerX = x * width;
      const centerY = (y * height) / 0.48;
      const gradient = ink.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        radius * width,
      );
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "#8273a000");
      ink.fillStyle = gradient;
      ink.fillRect(0, 0, width, height / 0.48);
    }
  });
}

function movingStars() {
  const canvas = document.createElement("canvas");
  canvas.width = 680;
  canvas.height = 383;
  const ink = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const stars = Array.from({ length: 37 }, (_, i) => ({
    x: ((i * 281 + 49) % 661) + 9,
    y: ((i * 91 + 71) % 367) + 8,
    phase: i * 1.93,
  }));
  let previous = -1;
  function paint(clock) {
    const frame = Math.floor(clock * 15);
    if (frame === previous) return;
    previous = frame;
    ink.clearRect(0, 0, canvas.width, canvas.height);
    for (const { x, y, phase } of stars) {
      const glow = Math.pow(0.5 + 0.5 * Math.sin(clock * 1.3 + phase), 3);
      ink.fillStyle = "#d4ebff";
      ink.globalAlpha = 0.16 + glow * 0.61;
      ink.beginPath();
      ink.arc(x, y, 0.56 + glow * 0.8, 0, Math.PI * 2);
      ink.fill();
    }
    texture.needsUpdate = true;
  }
  return { texture, paint };
}

function frameFor(aspect, imageAspect, bias, frame) {
  const originalWidth = Math.max(1, imageAspect / aspect);
  return {
    width: originalWidth * frame.zoom,
    height: Math.max(1, aspect / imageAspect) * frame.zoom,
    x: 0.5 - (bias - 0.5) * (originalWidth - 1) + frame.x,
    y: 0.5 + frame.y,
    opacity: frame.opacity,
  };
}

function drawLayer(layer, frame, depth, lens) {
  const screenHeight = 2 * Math.tan((flightFov * radians) / 2) * depth;
  Object.assign(layer, frame);
  layer.mesh.visible = layer.ready && frame.opacity > 0.004;
  layer.mesh.material.opacity = frame.opacity;
  layer.offset.set(
    (frame.x - 0.5) / frame.width,
    (0.5 - frame.y) / frame.height,
  );
  layer.mesh.position.set(0, 0, -depth);
  layer.mesh.rotation.z = frame.roll ?? 0;
  layer.mesh.scale.set(
    frame.width * screenHeight * lens,
    frame.height * screenHeight,
    depth,
  );
}

export function viewPoint(u, v, depth, aspect, target = new Vector3()) {
  const vertical = 2 * Math.tan((flightFov * radians) / 2) * depth;
  return target.set(
    (u - 0.5) * vertical * aspect,
    (0.5 - v) * vertical,
    -depth,
  );
}

export function pointOnArtwork(layer, u, v, target = new Vector3()) {
  const amount = layer.relief(u, v);
  const { position, scale } = layer.mesh;
  return target.set(
    position.x + (u - 0.5 + layer.offset.x) * amount * scale.x,
    position.y + (0.5 - v + layer.offset.y) * amount * scale.y,
    position.z + (1 - amount) * scale.z,
  );
}

export function makeFlightArt(scene) {
  const lightClock = { value: 0 };
  const distantTower = transitionMask({
    towerLeft: 0.65,
    towerRight: 0.747,
    featherGrowth: 0.17,
  });
  const streetTower = transitionMask({
    towerLeft: 0.665,
    towerRight: 0.743,
    topShift: 0.29,
    featherGrowth: 0.53,
  });
  const stars = addLayer(scene, -60, { url: "/starsandconstellations.png" });
  const starMotion = movingStars();
  const starLights = addLayer(scene, -59, { map: starMotion.texture });
  const globe = addLayer(scene, -55, { url: "/night-flight-globe.webp" });
  const earth = addLayer(scene, -50, {
    url: "/night-flight-earth.jpg",
    alphaMap: topFeather(),
  });
  const ontario = addLayer(scene, -45, { url: "/night-flight-ontario.jpg" });
  const aerial = addLayer(scene, -43, {
    url: "/night-flight-toronto-above.jpg",
    anisotropy: 8,
    towerLight: {
      clock: lightClock,
      mask: makeTowerLightMask({
        center: 0.482,
        tip: 0.315,
        pod: 0.376,
        foot: 0.473,
        footCenter: 0.475,
        baseWidth: 0.008,
        podWidth: 0.014,
        podHeight: 0.018,
      }),
    },
  });
  const trafficMotion = makeAerialTraffic();
  const traffic = addLayer(scene, -42, { map: trafficMotion.texture });
  const skyline = addLayer(scene, -40, {
    url: "/night-flight-toronto.jpg",
    relief: skylineRelief,
    alphaMap: distantTower.tex,
    towerLight: {
      clock: lightClock,
      mask: makeTowerLightMask({
        center: 0.69,
        tip: 0.106,
        pod: 0.344,
        foot: 0.79,
        baseWidth: 0.016,
        podWidth: 0.023,
      }),
    },
  });
  const street = addLayer(scene, -30, {
    url: "/night-flight-sankofa-square.jpg",
    relief: streetRelief,
    alphaMap: streetTower.tex,
    towerLight: {
      clock: lightClock,
      mask: makeTowerLightMask({
        center: 0.706,
        tip: 0.119,
        pod: 0.322,
        foot: 0.592,
        baseWidth: 0.011,
        podWidth: 0.0185,
      }),
    },
  });
  const displayAnimation = makeBillboardAnimation();
  const billboards = addLayer(scene, -29, {
    map: displayAnimation.texture,
    relief: streetRelief,
  });
  const aurora = addLayer(scene, -28, { map: hazeTexture("aurora") });
  const cloudTexture = hazeTexture("clouds");
  const clouds = addLayer(scene, -20, { map: cloudTexture });
  const closeClouds = addLayer(scene, -18, { map: cloudTexture });
  const regionalClouds = addLayer(scene, -44, { map: cloudTexture });
  const tower = addLayer(scene, -21, {
    url: "/night-flight-tower.webp",
    extendBelow: 0.62,
    towerLight: { clock: lightClock },
  });

  function draw(position, lookDown, clock, aspect, travel) {
    lightClock.value = clock;
    const narrow = aspect < 0.96;
    const streetFrame = samplePath(streetPath, position);
    streetFrame.y +=
      0.045 * smoothstep(position, 0.55, 1.57) * smoothstep(position, 0.2, 1.0);
    const cityFrame = frameFor(
      aspect,
      photoAspect,
      narrow ? 0.795 : 0.5,
      samplePath(skylinePath, position),
    );
    const high = smoothstep(position, 2.1, 6.7);
    const towerNear = smoothstep(position, 2.17, 3);
    const towerPassed = smoothstep(position, 3.12, 4);
    const roofDistance = smoothstep(position, 3, 3.72);
    const earthFrame = samplePath(atmospherePath, position);
    earthFrame.y -= lookDown * 0.055;
    earthFrame.opacity *= 1 - smoothstep(position, 8, 8.57);
    earthFrame.zoom +=
      lookDown * 0.11 + smoothstep(position, 6.15, 7) * travel * 0.065;
    const globeReveal = smoothstep(position, 7.16, 8.58);
    const globeHeight = lerp(1.52, Math.min(0.87, aspect * 1.03), globeReveal);
    const aerialFrame = samplePath(aerialPath, position);
    aerialFrame.opacity *= aerialFade(position);
    const ontarioFrame = samplePath(ontarioPath, position);
    aerialFrame.y -= lookDown * 0.025;
    if (narrow) {
      aerialFrame.y += 0.115;
      aerialFrame.zoom += 0.21;
    }
    ontarioFrame.y -= lookDown * 0.03;
    ontarioFrame.zoom += lookDown * 0.085;

    drawLayer(
      stars,
      frameFor(
        aspect,
        photoAspect,
        0.53,
        shot(
          Math.sin(clock * 0.045) * 0.009,
          0.045 - 0.058 * high,
          1.15,
          0.28 + 0.6 * high,
        ),
      ),
      153,
      aspect,
    );
    if (high > 0.015) starMotion.paint(clock);
    drawLayer(
      starLights,
      frameFor(aspect, photoAspect, 0.5, shot(0, 0, 1.05, high * 0.82)),
      137,
      aspect,
    );
    drawLayer(
      globe,
      {
        x: lerp(0.51, narrow ? 0.5 : 0.61, globeReveal),
        y: lerp(0.92, narrow ? 0.73 : 0.58, globeReveal) - lookDown * 0.046,
        width: globeHeight / aspect,
        height: globeHeight,
        opacity: smoothstep(position, 7.16, 8.24),
        roll: Math.sin(clock * 0.22) * 0.018 * globeReveal,
      },
      113,
      aspect,
    );
    drawLayer(
      earth,
      frameFor(aspect, photoAspect, narrow ? 0.55 : 0.5, earthFrame),
      102,
      aspect,
    );
    drawLayer(
      ontario,
      frameFor(aspect, photoAspect, narrow ? 0.47 : 0.5, ontarioFrame),
      88,
      aspect,
    );
    const aerialView = frameFor(
      aspect,
      photoAspect,
      narrow ? 0.515 : 0.5,
      aerialFrame,
    );
    drawLayer(aerial, aerialView, 75, aspect);
    if (aerialView.opacity > 0.05) trafficMotion.paint(clock);
    drawLayer(
      traffic,
      { ...aerialView, opacity: aerialView.opacity * 0.77 },
      74.99,
      aspect,
    );
    drawLayer(
      regionalClouds,
      {
        x: 0.35 + Math.sin(clock * 0.21) * 0.22,
        y: 0.79 + Math.sin(clock * 0.15) * 0.11,
        width: Math.max(1.25, 1.43 / aspect),
        height: 0.35,
        opacity: ontarioFrame.opacity * 0.39,
      },
      83,
      aspect,
    );
    distantTower.paint(towerNear);
    streetTower.paint(smoothstep(position, 1.1, 1.74));
    drawLayer(skyline, cityFrame, 65, aspect);
    const streetView = frameFor(
      aspect,
      photoAspect,
      narrow ? 0.787 : 0.5,
      streetFrame,
    );
    drawLayer(street, streetView, 21, aspect);
    if (streetView.opacity > 0.025) displayAnimation.paint(clock);
    drawLayer(
      billboards,
      {
        ...streetView,
        opacity: streetView.opacity * 0.94,
      },
      20.99,
      aspect,
    );

    const sourceX = cityFrame.x + (0.69 - 0.5) * cityFrame.width;
    const sourceY = cityFrame.y + (0.339 - 0.5) * cityFrame.height;
    const towerHeight = lerp(0.24, narrow ? 0.91 : 1.17, towerNear);
    drawLayer(
      tower,
      {
        x: lerp(sourceX, narrow ? 0.539 : 0.7, towerNear),
        y:
          lerp(sourceY, narrow ? 0.58 : 0.453, towerNear) +
          (0.32 * roofDistance + 1.12 * towerPassed),
        width: (towerHeight * (2 / 3)) / aspect,
        height: towerHeight,
        opacity: towerNear * (1 - towerPassed),
      },
      lerp(49, 8.1, towerNear),
      aspect,
    );

    const halo =
      smoothstep(position, 6.1, 7.05) * (1 - smoothstep(position, 7.2, 8.15));
    const cloudsInView =
      smoothstep(position, 3.15, 3.55) * (1 - smoothstep(position, 3.58, 3.98));
    drawLayer(
      aurora,
      {
        x: 0.5 + Math.sin(clock * 0.29) * 0.1,
        y: 0.32,
        width: Math.max(1.5, 1.65 / aspect),
        height: 0.73,
        opacity: halo * 0.42,
      },
      52,
      aspect,
    );
    drawLayer(
      clouds,
      {
        x: 0.46 + Math.sin(clock * 0.23) * 0.15,
        y: lerp(0.59, 0.905, smoothstep(position, 3.41, 5.1)),
        width: Math.max(1.75, 1.86 / aspect),
        height: 0.49,
        opacity: cloudsInView * 0.72,
      },
      13,
      aspect,
    );
    drawLayer(
      closeClouds,
      {
        x: 0.71 - travel * 0.27 + Math.sin(clock * 0.18) * 0.07,
        y: 0.4 + 0.47 * smoothstep(position, 3.12, 4.18),
        width: Math.max(1.35, 1.49 / aspect),
        height: 0.53,
        opacity: cloudsInView * travel * 0.49,
      },
      5.6,
      aspect,
    );
  }

  return { street, tower, draw };
}
