import { useLayoutEffect, useRef } from "react";
import {
  aerialFade,
  aerialPath,
  atmospherePath,
  flightAreaAt,
  ontarioPath,
} from "./nightFlightRoutes.js";
import TorontoFlightWorld from "./TorontoFlightWorld.jsx";

const number = new Intl.NumberFormat();
const clampUnit = (value) => Math.min(1, Math.max(0, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;

const shot = (x, y, zoom, opacity) => ({ x, y, zoom, opacity });
const streetShots = [
  shot(0, 0, 1, 1),
  shot(-0.03, 0.19, 1.26, 1),
  shot(-0.08, 0.55, 1.49, 0),
];
const cityShots = [
  shot(0, 0.03, 1, 0.1),
  shot(0, 0.06, 1, 0.8),
  shot(-0.01, 0.01, 1.16, 1),
  shot(0.01, 0.41, 1.11, 0.8),
  shot(0.01, 1.09, 1.06, 0),
];
const towerShots = [
  shot(0, 0.67, 0.28, 0),
  shot(0, 0.67, 0.28, 0),
  shot(0, 0.39, 0.29, 0),
  shot(0, 0.02, 1.04, 1),
  shot(0, 1.2, 1.05, 0),
];
const globeShots = [
  ...Array(8).fill(shot(0, 0.26, 2.65, 0)),
  shot(0, -0.02, 1.32, 0.94),
  shot(0, -0.06, 0.9, 1),
];
const fireflyBank = [0, 0.38, 0.08, -0.34, 0.03, 0.12, -0.06, 0.08];
const narrowFireflyBank = [0, 0.89, 0.63, 0.39, 0.05, 0.22, 0.34, 0.2];

function between(shots, position) {
  const index = Math.min(Math.floor(position), shots.length - 1);
  return [shots[index], shots[index + 1] ?? shots[index], position % 1];
}

function drawLayer(layer, shots, position, verticalOffset = 0, fade = 1) {
  const [from, to, t] = between(shots, position);
  const x = mix(from.x, to.x, t);
  const y = mix(from.y, to.y, t) + verticalOffset;
  const zoom = mix(from.zoom, to.zoom, t);
  layer.style.transform = `translate3d(${x * 100}%, ${y * 100}%, 0) scale(${zoom})`;
  layer.style.opacity = mix(from.opacity, to.opacity, t) * fade;
}

export default function NightFlightScene({
  altitude,
  maxAltitude,
  destination,
  lookingDown,
  onArrival,
}) {
  const scenery = useRef(null);
  const street = useRef(null);
  const city = useRef(null);
  const tower = useRef(null);
  const earth = useRef(null);
  const globe = useRef(null);
  const ontario = useRef(null);
  const aerial = useRef(null);
  const visual = useRef(null);
  const readout = useRef(null);
  const zoneLabel = useRef(null);
  const displayed = useRef({
    height: altitude,
    position: destination.position,
    lookingDown,
    travel: 0,
    lift: 0,
    from: destination.position,
  });
  const arrival = useRef(onArrival);

  useLayoutEffect(() => {
    arrival.current = onArrival;
  }, [onArrival]);

  useLayoutEffect(() => {
    displayed.current.lookingDown = lookingDown;
  }, [lookingDown]);

  useLayoutEffect(() => {
    const sky = scenery.current;
    const shell = sky.closest(".portfolio-dive__shell");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function look(event) {
      if (event.pointerType !== "mouse" || reducedMotion.matches) return;
      if (sky.querySelector(".toronto-world[data-ready='true']")) return;
      const box = shell.getBoundingClientRect();
      sky.style.setProperty(
        "--look-x",
        `${(0.5 - (event.clientX - box.left) / box.width) * 12}px`,
      );
      sky.style.setProperty(
        "--look-y",
        `${(0.5 - (event.clientY - box.top) / box.height) * 8}px`,
      );
    }

    function centerView() {
      sky.style.removeProperty("--look-x");
      sky.style.removeProperty("--look-y");
    }

    shell.addEventListener("pointermove", look, { passive: true });
    shell.addEventListener("pointerleave", centerView);
    reducedMotion.addEventListener("change", centerView);
    return () => {
      shell.removeEventListener("pointermove", look);
      shell.removeEventListener("pointerleave", centerView);
      reducedMotion.removeEventListener("change", centerView);
    };
  }, []);

  useLayoutEffect(() => {
    const sky = scenery.current;
    const firefly = visual.current;
    const start = displayed.current;
    const distance = altitude - start.height;
    const destinationPosition = destination.position;
    const waypointDistance = destinationPosition - start.position;
    const duration = destination.duration;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 980px)");
    let frame;

    function draw(height, position, time = 1) {
      const travel = time > 0 && time < 1 ? Math.sin(Math.PI * time) : 0;
      const lift =
        smooth(clampUnit(time / 0.4)) *
        (1 - smooth(clampUnit((time - 0.52) / 0.48)));
      displayed.current = {
        height,
        position,
        lookingDown: displayed.current.lookingDown,
        travel,
        lift,
        from: start.position,
      };
      firefly.dataset.airborne = String(position > 0);
      firefly.style.setProperty("--flight-progress", height / maxAltitude);
      readout.current.textContent = number.format(Math.round(height / 10) * 10);
      zoneLabel.current.textContent = flightAreaAt(position);
      if (sky.querySelector(".toronto-world[data-ready='true']")) return;

      const launch = clampUnit(position / 0.6);
      const deckPass = clampUnit((position - 3) / 0.95);
      const closePass = Math.sin(Math.PI * clampUnit((position - 2.43) / 0.57));
      const stadiumPass = Math.sin(
        Math.PI * clampUnit((position - 1.45) / 0.55),
      );
      const arc = travel;
      const cloudCover = clampUnit(1 - Math.abs(position - 4) / 1.65);
      const aurora = clampUnit(1 - Math.abs(position - 5) / 1.42);
      const [bankFrom, bankTo, bankProgress] = between(fireflyBank, position);
      const [phoneFrom, phoneTo] = between(narrowFireflyBank, position);
      const lookingLeft = !narrow.matches && position > 2.35 && position < 2.95;

      drawLayer(
        street.current,
        streetShots,
        position,
        clampUnit((position - 0.68) / 1.36) * 0.12,
      );
      drawLayer(city.current, cityShots, position);
      drawLayer(tower.current, towerShots, position, smooth(deckPass) * 0.34);
      drawLayer(globe.current, globeShots, position);
      drawLayer(
        earth.current,
        atmospherePath,
        position,
        0,
        1 - smooth(clampUnit((position - 8) / 0.57)),
      );
      drawLayer(ontario.current, ontarioPath, position);
      drawLayer(aerial.current, aerialPath, position, 0, aerialFade(position));
      street.current.dataset.inView = String(position < 2);

      sky.style.setProperty(
        "--skyline-mask",
        `${5 + clampUnit((position - 2.23) / 0.77) * 50}%`,
      );
      sky.style.setProperty(
        "--distant-tower-opacity",
        1 - smooth(clampUnit((position - 2.35) / 0.65)),
      );
      sky.style.setProperty("--stars-y", `${Math.min(138, position * 19)}px`);
      sky.style.setProperty(
        "--stars-opacity",
        0.22 + clampUnit((position - 2) / 4.5) * 0.73,
      );
      sky.style.setProperty("--cloud-opacity", cloudCover * 0.94);
      sky.style.setProperty("--cloud-y", `${(position - 4) * 24}%`);
      sky.style.setProperty("--aurora-opacity", aurora * 0.8);
      firefly.style.setProperty("--launch", launch);
      firefly.style.setProperty("--perch-opacity", 1 - launch);
      firefly.style.setProperty("--perch-y", `${launch * 45}px`);
      firefly.style.setProperty(
        "--route-x",
        mix(bankFrom, bankTo, bankProgress) - closePass * 0.72,
      );
      firefly.style.setProperty(
        "--route-phone",
        mix(phoneFrom, phoneTo, bankProgress) + closePass * 0.35,
      );
      firefly.style.setProperty("--firefly-facing", lookingLeft ? -1 : 1);
      firefly.style.setProperty(
        "--firefly-pitch",
        `${arc * (lookingLeft ? 21 : -24) + clampUnit(position - 6) * 8}deg`,
      );
      firefly.style.setProperty(
        "--phone-bank-y",
        `${stadiumPass * 21 + closePass * 10}svh`,
      );
      firefly.style.setProperty(
        "--firefly-y",
        `${-launch * 24 - lift * 159 + closePass * 16}px`,
      );
      firefly.style.setProperty("--firefly-x", `${arc * 19}px`);
      firefly.style.setProperty(
        "--firefly-scale",
        1 - closePass * 0.23 - Math.max(0, position - 4) * 0.07,
      );
      tower.current.dataset.occluding = String(
        position > 2.66 && position < 2.94,
      );
    }

    if (waypointDistance <= 0 || reducedMotion.matches) {
      firefly.dataset.climbing = "false";
      draw(altitude, destinationPosition);
      arrival.current();
      return;
    }

    firefly.dataset.climbing = "true";
    draw(start.height, start.position, 0);
    const started = performance.now();
    function move(now) {
      const time = reducedMotion.matches
        ? 1
        : Math.min(1, (now - started) / duration);
      // Let the firefly lead before the camera starts following.
      const progress = smooth(clampUnit((time - 0.16) / 0.84));
      draw(
        mix(start.height, altitude, progress),
        mix(start.position, destinationPosition, progress),
        time,
      );
      if (time < 1) {
        frame = requestAnimationFrame(move);
      } else {
        firefly.dataset.climbing = "false";
        arrival.current();
      }
    }

    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [altitude, maxAltitude, destination]);

  return (
    <>
      <div className="flight-scenery" ref={scenery}>
        <div className="flight-scenery__stars" />
        <div className="flight-scenery__camera">
          <div
            className="flight-scenery__backdrop flight-scenery__globe"
            data-load={destination.position >= 7}
            ref={globe}
          />
          <div
            className="flight-scenery__backdrop flight-scenery__earth"
            data-load={destination.position >= 6}
            ref={earth}
          />
          <div
            className="flight-scenery__backdrop flight-scenery__ontario"
            data-load={destination.position >= 4}
            ref={ontario}
          />
          <div
            className="flight-scenery__backdrop flight-scenery__aerial"
            data-load={destination.position >= 3}
            ref={aerial}
          />
          <div className="flight-scenery__city" ref={city} />
          <div className="flight-scenery__street" ref={street}>
            <div className="flight-street">
              <i className="flight-street__screen flight-street__screen--left" />
              <i className="flight-street__screen flight-street__screen--right" />
              <i className="flight-street__screen flight-street__screen--middle" />
              <i className="flight-street__signal" />
            </div>
          </div>
          <TorontoFlightWorld motion={displayed} />
        </div>
        <div className="flight-scenery__aurora" />
        <div className="flight-scenery__clouds">
          <i />
          <i />
          <i />
        </div>
        <div className="flight-scenery__shade" />
      </div>
      <div className="flight-tower-frame" aria-hidden="true">
        <div className="flight-tower" ref={tower}>
          <img src="/night-flight-tower.webp" alt="" decoding="async" />
        </div>
      </div>
      <figure className="flight-visual" ref={visual} aria-hidden="true">
        <div className="flight-visual__perch" />
        <div className="flight-visual__firefly">
          <div className="flight-firefly">
            <i className="flight-firefly__lantern" />
            <i className="flight-firefly__wing flight-firefly__wing--far" />
            <i className="flight-firefly__body" />
            <i className="flight-firefly__wing flight-firefly__wing--near" />
            <i className="flight-firefly__antennae" />
            <i className="flight-firefly__head" />
            <i className="flight-firefly__eyes" />
            <i className="flight-firefly__smile" />
          </div>
        </div>
        <div className="flight-visual__instrument">
          <figcaption ref={zoneLabel}>
            {flightAreaAt(destination.position)}
          </figcaption>
          <div className="flight-visual__altitude">
            <strong ref={readout}>{number.format(altitude)}</strong>
            <span>m</span>
          </div>
          <div className="flight-visual__track">
            <i />
          </div>
        </div>
      </figure>
    </>
  );
}
