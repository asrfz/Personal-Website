export const flightTitle = "Skyline After Dark";
export const flightStart = { position: 0, duration: 0 };
export const earthAltitudeCutoff = 400;
const satelliteAltitude = 300;
const satellitePosition = 5.35;

const flightAreas = [
  [0, "Sankofa Square"],
  [1.48, "Rogers Centre"],
  [2.56, "CN Tower"],
  [3.95, "Above Toronto"],
  [5.05, "Greater Toronto"],
  [5.94, "Southern Ontario"],
  [6.94, "Upper atmosphere"],
  [8.45, "Earth"],
];

const cityLegs = [
  {
    near: 0.86,
    far: 1.92,
    duration: 3000,
    action: "Taking off over Sankofa Square",
  },
  {
    near: 2.01,
    far: 2.68,
    duration: 2700,
    action: "Passing Rogers Centre toward the CN Tower",
  },
  { near: 2.88, far: 3.43, duration: 2780, action: "Climbing the CN Tower" },
  { near: 3.8, far: 4.15, duration: 2700, action: "Flying out over Toronto" },
];

export function flightAreaAt(position) {
  return flightAreas.findLast(([start]) => start <= position)[1];
}

export function flightDestination(round, points, altitude, possibleAltitude) {
  if (altitude >= satelliteAltitude && altitude <= earthAltitudeCutoff) {
    const height =
      (altitude - satelliteAltitude) /
      (earthAltitudeCutoff - satelliteAltitude);
    // Each remaining round pulls back a little farther, even on a skip.
    return {
      position: satellitePosition + height * 0.48 + (round - 2) * 0.05,
      duration: altitude - points < satelliteAltitude ? 3900 : 2400,
      action: "Pulling back over Greater Toronto",
    };
  }

  if (round < cityLegs.length) {
    const { near, far, duration, action } = cityLegs[round];
    const lift = 0.7 * (points / 100) + 0.3 * (altitude / possibleAltitude);
    return { position: near + (far - near) * lift, duration, action };
  }

  return altitude > earthAltitudeCutoff
    ? {
        position: 8.62,
        duration: 5400,
        action: "Climbing past the atmosphere to see Earth",
      }
    : {
        position: 4.22 + 0.23 * (altitude / earthAltitudeCutoff),
        duration: 2600,
        action: "Gliding above Toronto",
      };
}

export function aerialFade(position) {
  const progress = Math.min(1, Math.max(0, (position - 4.48) / 0.54));
  return 1 - progress * progress * (3 - 2 * progress);
}

const shot = (x, y, zoom, opacity) => ({ x, y, zoom, opacity });

export const aerialPath = [
  shot(0, 0.2, 1.6, 0),
  shot(0, 0.2, 1.6, 0),
  shot(0, 0.2, 1.6, 0),
  shot(0, 0.15, 1.54, 0),
  shot(-0.015, 0.028, 1.14, 1),
  shot(-0.035, 0.12, 1, 1),
];

export const ontarioPath = [
  shot(0.07, 0.11, 2.24, 0),
  shot(0.07, 0.11, 2.24, 0),
  shot(0.07, 0.11, 2.24, 0),
  shot(0.07, 0.11, 2.24, 0),
  shot(0.07, 0.11, 2.24, 0),
  shot(0.047, 0.07, 1.91, 1),
  shot(0, 0, 1.035, 1),
  shot(-0.01, -0.07, 0.99, 0),
];

export const atmospherePath = [
  shot(0, 0.52, 1.42, 0),
  shot(0, 0.52, 1.42, 0),
  shot(0, 0.52, 1.42, 0),
  shot(0, 0.52, 1.42, 0),
  shot(0, 0.52, 1.42, 0),
  shot(0, 0.52, 1.42, 0),
  shot(0, 0.24, 1.34, 0.05),
  shot(0, 0.095, 1.11, 1),
  shot(0.02, 0.34, 0.98, 0.19),
  shot(0.02, 0.49, 0.95, 0),
];
