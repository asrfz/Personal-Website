import { useEffect, useRef } from "react";
import { flightTitle } from "./nightFlightRoutes.js";

let rendererModule;
function loadWorld() {
  rendererModule ??= import("./torontoFlightWorld.js").catch((error) => {
    rendererModule = undefined;
    throw error;
  });
  return rendererModule;
}

let streetPreview;
export function prepareNightFlight() {
  if (!streetPreview) {
    streetPreview = new Image();
    streetPreview.src = "/night-flight-sankofa-square.jpg";
  }
  loadWorld().catch(() => {});
}

export default function TorontoFlightWorld({ motion }) {
  const host = useRef(null);

  useEffect(() => {
    let active = true;
    let remove;
    loadWorld()
      .then(({ mountTorontoFlight }) => {
        if (active) remove = mountTorontoFlight(host.current, motion);
      })
      .catch((error) =>
        console.warn(
          `${flightTitle} could not start its interactive renderer.`,
          error,
        ),
      );

    return () => {
      active = false;
      remove?.();
    };
  }, [motion]);

  return (
    <div
      ref={host}
      className="toronto-world"
      role="group"
      aria-label={`${flightTitle} scenery. Use the arrow keys to look around and Enter to make the firefly flutter.`}
      tabIndex={-1}
    >
      <span className="toronto-world__hint" aria-hidden="true">
        Drag to look · Tap the firefly
      </span>
    </div>
  );
}
