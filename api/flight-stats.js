import { handleFlightStats } from "../server/flightStats.js";
import { createRedisFlightStore } from "../server/redisFlightStore.js";

const store = createRedisFlightStore();

export default {
  async fetch(request) {
    if (request.method !== "HEAD") {
      return handleFlightStats(request, store?.recordFlight);
    }

    let ready = false;
    try {
      ready = await store?.checkConnection();
    } catch (error) {
      console.error("Skyline ranking connection check failed.", error.name);
    }
    return new Response(null, {
      status: ready ? 204 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  },
};
