import { mkdirSync } from "node:fs";
import { Readable } from "node:stream";
import { dirname, join } from "node:path";
import { handleFlightStats } from "./flightStats.js";

export function flightStatsDev() {
  const storeModule = new URL("./localFlightStore.js", import.meta.url).href;

  function mount(server) {
    const filename = join(
      server.config.root,
      ".skyline-local",
      "flights.sqlite",
    );
    let storePromise;
    server.middlewares.use("/api/flight-stats", async (req, res, next) => {
      try {
        storePromise ??= import(storeModule).then(
          ({ createLocalFlightStore }) => {
            mkdirSync(dirname(filename), { recursive: true });
            return createLocalFlightStore(filename);
          },
        );
        const { recordFlight } = await storePromise;
        const hasBody = req.method !== "GET" && req.method !== "HEAD";
        const request = new Request("http://localhost/api/flight-stats", {
          method: req.method,
          headers: req.headers,
          ...(hasBody && { body: Readable.toWeb(req), duplex: "half" }),
        });
        const response = await handleFlightStats(request, recordFlight);
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
      } catch (error) {
        next(error);
      }
    });
    server.httpServer?.once("close", () => {
      storePromise?.then(
        (store) => store.close(),
        () => {},
      );
    });
  }

  return {
    name: "skyline-local-flight-stats",
    configureServer: mount,
    configurePreviewServer: mount,
  };
}
