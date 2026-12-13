import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
} from "three";

const unitBox = new BoxGeometry();
const globe = new SphereGeometry(1, 25, 18);
function surface(color, options = {}) {
  return new MeshStandardMaterial({ color, roughness: 0.75, ...options });
}

function luminous(color, options = {}) {
  return new MeshBasicMaterial({ color, ...options });
}

function mesh(parent, geometry, material, x, y, z, width, height, depth) {
  const item = new Mesh(geometry, material);
  item.position.set(x, y, z);
  item.scale.set(width, height, depth);
  parent.add(item);
  return item;
}

function box(parent, material, x, y, z, width, height, depth) {
  return mesh(parent, unitBox, material, x, y, z, width, height, depth);
}

function texture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  paint(context, width, height);
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  return result;
}

function insectCurve(parent, material, radius, points) {
  const path = new CatmullRomCurve3(
    points.map(([x, y, z]) => new Vector3(x, y, z)),
  );
  const shape = new Mesh(
    new TubeGeometry(path, 18, radius, 7, false),
    material,
  );
  parent.add(shape);
}

export function makeFirefly(scene) {
  const body = new Group();
  scene.add(body);

  const shell = surface("#7666a5", { roughness: 0.55 });
  const elytra = surface("#8d75c3", { roughness: 0.53 });
  const face = surface("#ba9bd9", { roughness: 0.68 });
  const antenna = surface("#43335f");
  const eye = luminous("#3b294e");
  const brow = luminous("#745689");
  const glint = luminous("#fffaf2");
  const blush = surface("#f4aec5", { roughness: 0.76 });
  const lantern = surface("#ffdc78", {
    emissive: "#ffb949",
    emissiveIntensity: 1.13,
    roughness: 0.42,
  });
  const wingSkin = surface("#b9eaf3", {
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
    roughness: 0.36,
    emissive: "#475c79",
    emissiveIntensity: 0.22,
  });
  const wingVein = luminous("#d0f1f4", {
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  mesh(body, globe, shell, 0, -0.04, -0.27, 0.324, 0.273, 0.525);
  mesh(body, globe, lantern, 0, -0.138, -0.615, 0.26, 0.227, 0.337);
  mesh(body, globe, elytra, 0, 0.004, 0.045, 0.277, 0.25, 0.315);
  mesh(body, globe, face, 0, 0.213, 0.35, 0.365, 0.315, 0.354);

  insectCurve(body, eye, 0.014, [
    [-0.117, 0.146, 0.682],
    [-0.07, 0.103, 0.684],
    [0, 0.091, 0.681],
    [0.07, 0.103, 0.684],
    [0.117, 0.146, 0.682],
  ]);

  const eyes = [];
  const wings = [-1, 1].map((side) => {
    const expression = new Group();
    expression.position.set(side * 0.132, 0.265, 0.673);
    mesh(expression, globe, eye, 0, 0, 0, 0.054, 0.067, 0.028);
    mesh(expression, globe, glint, -0.016, 0.022, 0.024, 0.016, 0.017, 0.008);
    mesh(expression, globe, glint, 0.017, -0.014, 0.026, 0.006, 0.006, 0.005);
    body.add(expression);
    eyes.push(expression);
    insectCurve(body, brow, 0.008, [
      [side * 0.092, 0.345, 0.667],
      [side * 0.136, 0.356, 0.653],
      [side * 0.18, 0.342, 0.642],
    ]);
    const cheek = mesh(
      body,
      globe,
      blush,
      side * 0.225,
      0.173,
      0.619,
      0.052,
      0.029,
      0.018,
    );
    cheek.rotation.y = side * 0.5;

    insectCurve(body, antenna, 0.014, [
      [side * 0.106, 0.465, 0.413],
      [side * 0.151, 0.61, 0.434],
      [side * 0.233, 0.706, 0.444],
      [side * 0.328, 0.692, 0.451],
    ]);
    mesh(body, globe, lantern, side * 0.328, 0.692, 0.451, 0.036, 0.036, 0.036);

    for (let leg = 0; leg < 3; leg++) {
      const z = 0.012 - leg * 0.169;
      insectCurve(body, antenna, 0.012, [
        [side * 0.23, -0.135, z],
        [side * 0.333, -0.249, z],
        [side * (0.325 + 0.023 * leg), -0.322, z + 0.066],
      ]);
    }

    const pivot = new Group();
    pivot.position.set(side * 0.18, 0.105, -0.25);
    mesh(
      pivot,
      globe,
      wingSkin,
      side * 0.407,
      0.043,
      -0.09,
      0.477,
      0.153,
      0.041,
    );
    insectCurve(pivot, wingVein, 0.007, [
      [side * 0.066, 0.038, -0.053],
      [side * 0.375, 0.076, -0.048],
      [side * 0.714, 0.085, -0.064],
    ]);
    body.add(pivot);
    return pivot;
  });

  const aura = texture(64, 64, (ink, width, height) => {
    const glow = ink.createRadialGradient(
      width / 2,
      height / 2,
      0,
      width / 2,
      height / 2,
      width / 2,
    );
    glow.addColorStop(0, "#ffd68191");
    glow.addColorStop(0.38, "#ffc66243");
    glow.addColorStop(1, "#ffc66200");
    ink.fillStyle = glow;
    ink.fillRect(0, 0, width, height);
  });
  const halo = new Sprite(
    new SpriteMaterial({
      map: aura,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    }),
  );
  halo.position.set(0, -0.14, -0.71);
  halo.scale.set(1.57, 1.57, 1);
  halo.renderOrder = -22;
  body.add(halo);
  return { body, wings, eyes, lantern, halo };
}
export function makeStreetProps(scene) {
  const props = new Group();
  scene.add(props);
  const perch = new Group();
  props.add(perch);
  const rail = surface("#484057", { metalness: 0.38, roughness: 0.35 });
  box(perch, rail, 0, 0.99, 0, 0.083, 1.98, 0.083);
  box(perch, rail, 0, 1.98, 0, 0.59, 0.082, 0.23);
  return { props, perch };
}
