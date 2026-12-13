import { handleFlightStats } from "../server/flightStats.js";
import { createRedisFlightStore } from "../server/redisFlightStore.js";

const recordFlight = createRedisFlightStore();

export default {
  fetch(request) {
    return handleFlightStats(request, recordFlight);
  },
};
