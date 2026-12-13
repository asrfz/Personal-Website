import { CanvasTexture, SplineCurve, SRGBColorSpace, Vector2 } from "three";

const displays = [
  {
    bounds: [0.15, 0.015, 0.216, 0.414],
    frame: [
      [0.16, 0.028],
      [0.244, 0.033],
      [0.331, 0.175],
      [0.358, 0.234],
      [0.359, 0.43],
      [0.306, 0.373],
      [0.157, 0.284],
    ],
    colors: ["#272674", "#eb59ab", "#ffb45c", "#81f5ff"],
    offset: 0,
  },
  {
    bounds: [0.811, 0.18, 0.189, 0.26],
    frame: [
      [0.818, 0.282],
      [0.918, 0.205],
      [0.994, 0.17],
      [0.999, 0.351],
      [0.857, 0.408],
      [0.818, 0.444],
    ],
    colors: ["#24245d", "#645df3", "#59e5f7", "#ed9afc"],
    offset: 2.45,
  },
  {
    bounds: [0.41, 0.308, 0.038, 0.202],
    frame: [
      [0.41, 0.309],
      [0.439, 0.347],
      [0.446, 0.508],
      [0.41, 0.468],
    ],
    colors: ["#502b6a", "#ff6b8e", "#ffc37b", "#d8afff"],
    offset: 4.06,
  },
  {
    bounds: [0.792, 0.423, 0.077, 0.154],
    frame: [
      [0.792, 0.506],
      [0.867, 0.43],
      [0.867, 0.541],
      [0.792, 0.578],
    ],
    colors: ["#222b69", "#ac56fa", "#7de8ff", "#ffd4f6"],
    offset: 1.34,
  },
];

export function makeBillboardAnimation() {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const ink = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  let frameIndex = -1;

  function paint(time) {
    const frame = Math.floor(time * 20);
    if (frame === frameIndex) return;
    frameIndex = frame;
    const clock = frame / 20;
    ink.clearRect(0, 0, canvas.width, canvas.height);

    for (const { bounds, frame: outline, colors, offset } of displays) {
      const [left, top, width, height] = bounds;
      ink.save();
      ink.beginPath();
      for (const [index, [u, v]] of outline.entries()) {
        if (index === 0) ink.moveTo(u * canvas.width, v * canvas.height);
        else ink.lineTo(u * canvas.width, v * canvas.height);
      }
      ink.closePath();
      ink.clip();
      ink.translate(left * canvas.width, top * canvas.height);
      ink.scale(width * canvas.width, height * canvas.height);

      const phase = clock * 0.85 + offset;
      const gradient = ink.createLinearGradient(0, 0, 1, 1);
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(0.54 + Math.sin(phase) * 0.14, colors[1]);
      gradient.addColorStop(1, colors[0]);
      ink.globalAlpha = 0.64;
      ink.fillStyle = gradient;
      ink.fillRect(-0.02, -0.13, 1.13, 1.23);

      const drift = ((phase * 0.16) % 1) * 2.2 - 0.93;
      ink.fillStyle = colors[2];
      ink.globalAlpha = 0.76;
      ink.beginPath();
      ink.moveTo(drift - 0.52, 1.1);
      ink.lineTo(drift + 0.31, -0.12);
      ink.lineTo(drift + 0.57, -0.12);
      ink.lineTo(drift - 0.24, 1.1);
      ink.closePath();
      ink.fill();

      ink.lineWidth = 0.024;
      ink.strokeStyle = colors[3];
      ink.globalAlpha = 0.92;
      for (let line = 0; line < 3; line++) {
        const y = 0.31 + line * 0.135 + Math.sin(phase + line * 0.29) * 0.115;
        ink.beginPath();
        ink.moveTo(-0.04, y + 0.18);
        ink.bezierCurveTo(0.26, y - 0.25, 0.66, y + 0.24, 1.08, y - 0.14);
        ink.stroke();
      }

      ink.fillStyle = colors[3];
      for (let col = 0; col < 11; col++) {
        const x = 0.055 + col * 0.086;
        const y = 0.81 - Math.sin(phase * 1.4 - col * 0.51) * 0.087;
        ink.globalAlpha = 0.5 + 0.29 * Math.sin(phase * 1.2 + col);
        ink.fillRect(x, y, 0.025, 0.028);
        ink.fillRect(x, y + 0.056, 0.02, 0.023);
      }
      ink.restore();
    }
    texture.needsUpdate = true;
  }

  paint(0);
  return { texture, paint };
}

export function makeTowerLightMask({
  center,
  tip,
  pod,
  foot,
  baseWidth,
  podWidth,
  footCenter = center,
  podHeight = 0.029,
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 832;
  canvas.height = 468;
  const ink = canvas.getContext("2d");

  function polygon(points) {
    ink.beginPath();
    ink.moveTo(points[0][0] * canvas.width, points[0][1] * canvas.height);
    for (const [x, y] of points.slice(1))
      ink.lineTo(x * canvas.width, y * canvas.height);
    ink.closePath();
    ink.fill();
  }

  ink.filter = "blur(0.85px)";
  ink.fillStyle = "#ffffff";
  polygon([
    [center - 0.0014, tip + 0.008],
    [center + 0.0014, tip + 0.008],
    [center + 0.0052, pod - 0.02],
    [center - 0.0052, pod - 0.02],
  ]);
  ink.beginPath();
  ink.ellipse(
    center * canvas.width,
    pod * canvas.height,
    podWidth * canvas.width,
    podHeight * canvas.height,
    0,
    0,
    Math.PI * 2,
  );
  ink.fill();
  polygon([
    [center - 0.0058, pod + 0.02],
    [center + 0.0058, pod + 0.02],
    [footCenter + baseWidth, foot],
    [footCenter - baseWidth, foot],
  ]);

  return new CanvasTexture(canvas);
}

export function applyTowerLighting(shader, { clock, mask }) {
  shader.uniforms.towerClock = clock;
  if (mask) shader.uniforms.towerLightMask = { value: mask };
  const declarations = mask ? "uniform sampler2D towerLightMask;\n" : "";
  shader.fragmentShader =
    "uniform float towerClock;\n" + declarations + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
    #ifdef USE_MAP
      float phase = mod(towerClock / 2.8 + vMapUv.y * 0.49, 4.0);
      float blend = smoothstep(0.19, 0.82, fract(phase));
      vec3 blue = vec3(0.07, 0.49, 1.0);
      vec3 violet = vec3(0.47, 0.14, 1.0);
      vec3 rose = vec3(1.0, 0.12, 0.26);
      vec3 teal = vec3(0.045, 0.80, 0.63);
      vec3 glow;
      if (phase < 1.0) glow = mix(blue, violet, blend);
      else if (phase < 2.0) glow = mix(violet, rose, blend);
      else if (phase < 3.0) glow = mix(rose, teal, blend);
      else glow = mix(teal, blue, blend);
      vec3 photo = diffuseColor.rgb;
      float value = dot(photo, vec3(0.2126, 0.7152, 0.0722));
      float interior = smoothstep(0.10, 0.37, photo.r - photo.b);
      float detail = smoothstep(0.006, 0.115, value);
      float area;
      float led = 0.0;
      ${
        mask
          ? `
        area = texture2D(towerLightMask, vMapUv).a;
      `
          : `
        float y = 1.0 - vMapUv.y;
        float x = abs(vMapUv.x - 0.503);
        float curve = pow(x / 0.25, 2.0);
        float rings = min(abs(y - (0.587 + 0.017 * curve)), abs(y - (0.625 + 0.019 * curve)));
        float deck = 1.0 - smoothstep(0.002, 0.0075, rings);
        float pod = (1.0 - smoothstep(0.001, 0.005, abs(y - (0.253 + 0.12 * curve))))
          * (1.0 - smoothstep(0.037, 0.048, x));
        led = max(deck * (1.0 - smoothstep(0.20, 0.255, x)), pod);
        float shaft = (0.21 + 0.77 * exp(-x * 11.0))
          * (1.0 - smoothstep(0.16, 0.22, x));
        area = max(led, shaft * mix(0.21, 0.92, smoothstep(0.65, 0.70, y)));
        diffuseColor.a = smoothstep(0.37, 0.92, diffuseColor.a / max(opacity, 0.001)) * opacity;
      `
      }
      vec3 colored = glow * (pow(value, 0.69) * 1.29 + 0.016);
      diffuseColor.rgb = mix(photo, colored, area * detail * (1.0 - interior * 0.55) * 0.95);
      diffuseColor.rgb += led * glow * 0.71;
    #endif`,
  );
}

export function makeAerialTraffic() {
  const canvas = document.createElement("canvas");
  canvas.width = 1160;
  canvas.height = 653;
  const ink = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const point = new Vector2();
  const ahead = new Vector2();
  const route = (points) =>
    new SplineCurve(points.map(([x, y]) => new Vector2(x, y)));
  // The two freeway lanes and a much quieter avenue follow the aerial artwork.
  const roads = [
    route([
      [0, 0.758],
      [0.09, 0.796],
      [0.168, 0.837],
      [0.315, 0.85],
      [0.465, 0.809],
      [0.622, 0.776],
      [0.755, 0.711],
      [0.868, 0.684],
      [1, 0.603],
    ]),
    route([
      [1, 0.588],
      [0.868, 0.672],
      [0.755, 0.696],
      [0.622, 0.764],
      [0.465, 0.796],
      [0.315, 0.837],
      [0.168, 0.824],
      [0.09, 0.784],
      [0, 0.749],
    ]),
    route([
      [0.127, 0.746],
      [0.14, 0.611],
      [0.154, 0.462],
      [0.168, 0.316],
      [0.182, 0.178],
      [0.193, 0.027],
    ]),
  ];
  let previous = -1;

  function paint(clock) {
    const frame = Math.floor(clock * 28);
    if (frame === previous) return;
    previous = frame;
    ink.clearRect(0, 0, canvas.width, canvas.height);
    for (const [i, road] of roads.entries()) {
      const count = i < 2 ? 12 : 4;
      for (let car = 0; car < count; car++) {
        const t =
          (car / count +
            i * 0.127 +
            (car % 3) * 0.016 +
            clock * (i < 2 ? 0.049 : 0.068)) %
          1;
        road.getPointAt(t, point);
        road.getPointAt(Math.min(t + 0.0035, 1), ahead);
        const x = point.x * canvas.width;
        const y = point.y * canvas.height;
        ink.globalAlpha = Math.min(1, t * 75, (1 - t) * 75);
        ink.beginPath();
        ink.moveTo(x, y);
        ink.lineTo(ahead.x * canvas.width, ahead.y * canvas.height);
        ink.lineCap = "round";
        ink.lineWidth = 2;
        ink.strokeStyle = i === 1 ? "#ff8158cc" : "#fff5d9dd";
        ink.stroke();
      }
    }
    texture.needsUpdate = true;
  }

  paint(0);
  return { texture, paint };
}
