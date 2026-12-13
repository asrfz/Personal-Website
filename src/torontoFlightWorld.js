import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import {
  flightFov,
  makeFlightArt,
  pointOnArtwork,
  samplePath,
  viewPoint,
} from "./torontoFlightArt.js";
import { makeFirefly, makeStreetProps } from "./torontoFlightModels.js";

const { clamp, lerp, smoothstep } = MathUtils;
const fireflyShot = (x, y, zoom) => ({ x, y, zoom, opacity: 1 });
const widePath = [
  fireflyShot(0.75, 0.49, 1.12),
  fireflyShot(0.74, 0.36, 1.11),
  fireflyShot(0.73, 0.44, 1.08),
  fireflyShot(0.846, 0.349, 1.08),
  fireflyShot(0.74, 0.34, 1.025),
  fireflyShot(0.7, 0.38, 0.99),
  fireflyShot(0.73, 0.34, 0.97),
  fireflyShot(0.69, 0.32, 0.94),
  fireflyShot(0.62, 0.36, 0.92),
  fireflyShot(0.73, 0.32, 0.91),
];
const narrowPath = [
  fireflyShot(0.65, 0.48, 0.85),
  fireflyShot(0.65, 0.31, 0.83),
  fireflyShot(0.63, 0.249, 0.83),
  fireflyShot(0.707, 0.251, 0.86),
  fireflyShot(0.63, 0.241, 0.81),
  fireflyShot(0.61, 0.252, 0.8),
  fireflyShot(0.62, 0.267, 0.78),
  fireflyShot(0.61, 0.29, 0.77),
  fireflyShot(0.53, 0.33, 0.75),
  fireflyShot(0.63, 0.29, 0.74),
];

export function mountTorontoFlight(host, motion) {
  let renderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.55));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);

  const scene = new Scene();
  const dusk = new Color("#17152e");
  const outerSky = new Color("#050914");
  scene.background = dusk.clone();

  const camera = new PerspectiveCamera(flightFov, 1, 0.1, 240);
  const fill = new HemisphereLight("#d0d9ff", "#907ba9", 2.18);
  const key = new DirectionalLight("#ffe0d0", 2.75);
  const coolLight = new DirectionalLight("#8ad1ff", 1.85);
  key.position.set(-11, 13, 12);
  coolLight.position.set(12, 5, 2);
  scene.add(fill, key, coolLight);

  const art = makeFlightArt(scene);
  const street = makeStreetProps(scene);
  const { body, wings, eyes, lantern, halo } = makeFirefly(scene);
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const startPoint = new Vector3();
  const flightPoint = new Vector3();

  let horizontal = 0;
  let vertical = 0;
  let targetHorizontal = 0;
  let targetVertical = 0;
  let drag = null;
  let elapsed = 0;
  let lookDown = 0;
  let flutterStarted = -Infinity;
  let lastTime = null;
  let frame;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function moveView(x, y) {
    targetHorizontal = clamp(targetHorizontal - x, -0.43, 0.43);
    targetVertical = clamp(targetVertical + y, -0.24, 0.21);
  }

  function pointerDown(event) {
    if (event.button !== 0) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      distance: 0,
    };
    host.setPointerCapture(event.pointerId);
    host.dataset.dragging = "true";
  }

  function pointerMove(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.distance += Math.hypot(dx, dy);
    moveView(dx / 510, dy / 620);
    drag.x = event.clientX;
    drag.y = event.clientY;
  }

  function pointerEnd(event) {
    if (
      event.type === "pointerup" &&
      drag?.distance < 5 &&
      !reducedMotion.matches
    ) {
      const bounds = host.getBoundingClientRect();
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        1 - ((event.clientY - bounds.top) / bounds.height) * 2,
      );
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObject(body, true).length)
        flutterStarted = elapsed;
    }
    drag = null;
    host.dataset.dragging = "false";
  }

  function keyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!reducedMotion.matches) flutterStarted = elapsed;
      return;
    }
    const shifts = {
      ArrowLeft: [0.15, 0],
      ArrowRight: [-0.15, 0],
      ArrowUp: [0, 0.1],
      ArrowDown: [0, -0.1],
    };
    if (!shifts[event.key]) return;
    event.preventDefault();
    moveView(...shifts[event.key]);
  }

  function drawStreetProps(position) {
    street.props.visible =
      art.street.mesh.visible && art.street.opacity > 0.085;
    if (!street.props.visible) return;

    const roadside = art.street;
    pointOnArtwork(roadside, 0.754, 0.79, street.perch.position);
    street.perch.position.z += 0.38;
    street.perch.position.y -= groundOffset();
    street.perch.visible = position < 0.55;
  }

  function groundOffset() {
    return camera.aspect < 0.96 ? 0.78 : 0;
  }

  function drawFirefly(position, control, travel, bank, lift) {
    const narrow = camera.aspect < 0.96;
    const easing = smoothstep(position, 0, 0.96);
    const passage =
      smoothstep(position, 2.32, 2.68) * (1 - smoothstep(position, 2.81, 3.01));
    const flying = position > 0;
    const hover = Math.sin(elapsed * (flying ? 3.2 : 2.0));
    const flutter = Math.sin(
      Math.PI * clamp((elapsed - flutterStarted) / 0.95, 0, 1),
    );
    const base = samplePath(narrow ? narrowPath : widePath, position);
    const defaultDepth = lerp(7.15, 6.9, smoothstep(position, 4.0, 7));
    const depth = lerp(defaultDepth, -art.tower.mesh.position.z + 1.7, passage);
    const pitch = smoothstep(position, 5.9, 7);
    const climb = lift * Math.min(0.37, base.y * 0.65);
    const y = Math.max(
      0.115,
      base.y - climb + hover * 0.009 - flutter * 0.037 - control * 0.037,
    );
    const x = base.x - passage * (narrow ? 0.14 : 0.12) + bank * 0.76;
    viewPoint(x, y, depth, camera.aspect, flightPoint);
    pointOnArtwork(art.street, 0.754, 0.79, startPoint);
    startPoint.z += 0.9;
    startPoint.y +=
      2.29 + hover * 0.018 + flutter * 0.86 + lift * 2.9 - groundOffset();
    body.position.copy(startPoint).lerp(flightPoint, easing);
    body.scale.setScalar(lerp(1.16, (base.zoom * depth) / 8.1, easing));
    body.rotation.set(
      lerp(0.05, -0.09 + pitch * 0.18, easing) + hover * 0.039 - lift * 0.26,
      lerp(-0.28, -0.39 + passage * 0.82, easing) +
        horizontal * 0.57 +
        bank * 2.1,
      hover * (flying ? 0.11 : 0.018) + control * 0.08 + bank * 1.19,
    );
    const flap =
      flying || lift > 0.02 || flutter > 0.025
        ? Math.sin(elapsed * 21.6 + lift * 4) * 0.68
        : 0.55;
    wings[0].rotation.z = flap;
    wings[1].rotation.z = -flap;
    const blink = Math.max(0, 1 - Math.abs((elapsed % 4.9) - 3.94) / 0.12);
    for (const eye of eyes) eye.scale.y = 1 - blink * 0.87;
    const glow = 0.5 + 0.5 * Math.sin(elapsed * 2.2);
    lantern.emissiveIntensity = 0.9 + glow * 0.54;
    halo.material.opacity = 0.43 + glow * 0.2;
  }

  function render(now) {
    const dt = lastTime === null ? 0 : Math.min(0.14, (now - lastTime) / 1000);
    lastTime = now;
    if (!reducedMotion.matches) elapsed += dt;

    const { position, lookingDown, travel, from, lift } = motion.current;
    const follow = reducedMotion.matches ? 1 : 0.13;
    horizontal = lerp(horizontal, targetHorizontal, follow);
    vertical = lerp(vertical, targetVertical, follow);
    lookDown = lerp(
      lookDown,
      lookingDown
        ? 1
        : smoothstep(position, 3.4, 4.24) * 0.15 +
            smoothstep(position, 5.85, 7.08) * 0.55,
      reducedMotion.matches ? 1 : 0.056,
    );
    const atmosphere = smoothstep(position, 2.8, 7);
    scene.background.copy(dusk).lerp(outerSky, atmosphere);
    key.intensity = lerp(2.72, 1.76, atmosphere);
    coolLight.intensity = lerp(1.72, 2.25, atmosphere);
    const bank =
      travel *
      (from < 2 ? -0.085 : from < 3 ? 0.103 : from < 6 ? -0.061 : 0.051);
    const zoom = 1 + travel * lerp(0.13, 0.08, atmosphere);
    if (Math.abs(camera.zoom - zoom) > 0.0008) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    camera.position.set(
      horizontal * 1.65 + bank * 4.2,
      vertical * 1.15 + travel * 0.47,
      -0.12 * atmosphere - travel * 0.27,
    );
    camera.rotation.set(
      vertical * 0.085 -
        lookDown * 0.065 +
        travel * (from < 6 ? 0.039 : -0.026),
      -horizontal * 0.064 + bank * 0.41,
      -horizontal * 0.036 + bank * 0.54,
    );

    art.draw(position, lookDown, elapsed, camera.aspect, travel);
    drawStreetProps(position);
    drawFirefly(position, lookDown, travel, bank, lift);
    renderer.render(scene, camera);

    if (art.street.ready && !host.dataset.ready) {
      host.dataset.ready = "true";
      host.dataset.interactive = "true";
      host.tabIndex = 0;
    }
    frame = requestAnimationFrame(render);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  frame = requestAnimationFrame(render);
  host.addEventListener("pointerdown", pointerDown);
  host.addEventListener("pointermove", pointerMove);
  host.addEventListener("pointerup", pointerEnd);
  host.addEventListener("lostpointercapture", pointerEnd);
  host.addEventListener("keydown", keyDown);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    host.removeEventListener("pointerdown", pointerDown);
    host.removeEventListener("pointermove", pointerMove);
    host.removeEventListener("pointerup", pointerEnd);
    host.removeEventListener("lostpointercapture", pointerEnd);
    host.removeEventListener("keydown", keyDown);

    const materials = new Set();
    const geometries = new Set();
    const textures = new Set();
    scene.traverse((object) => {
      if (!object.isMesh && !object.isSprite) return;
      if (object.isMesh) geometries.add(object.geometry);
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material]) {
        materials.add(material);
      }
    });
    for (const material of materials) {
      if (material.map) textures.add(material.map);
      if (material.alphaMap) textures.add(material.alphaMap);
      if (material.userData.towerLightMask)
        textures.add(material.userData.towerLightMask);
      material.dispose();
    }
    for (const texture of textures) texture.dispose();
    for (const geometry of geometries) geometry.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    delete host.dataset.ready;
    delete host.dataset.interactive;
    host.tabIndex = -1;
  };
}
