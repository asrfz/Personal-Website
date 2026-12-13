const flightsKey = "skyline-after-dark:v1:flights";
const personalBestsKey = "skyline-after-dark:v1:personal-bests";

// Writing the result and reading the comparison are atomic. A retried flight
// reuses its original result, and the score set contains one entry per browser.
const recordScript = `
local flightId, incoming = ARGV[1], cjson.decode(ARGV[2])
local oldRun = redis.call("HGET", KEYS[1], flightId)
if oldRun then
  local previous = cjson.decode(oldRun)
  if previous.playerId ~= incoming.playerId or previous.altitude ~= incoming.altitude then
    return nil
  end
  for index = 1, #incoming.answers do
    if previous.answers[index] ~= incoming.answers[index] then return nil end
  end
else
  redis.call("HSET", KEYS[1], flightId, ARGV[2])
end

local score = incoming.altitude
redis.call("ZADD", KEYS[2], "GT", score, incoming.playerId)
local ownBest = tonumber(redis.call("ZSCORE", KEYS[2], incoming.playerId))
local otherPlayers = redis.call("ZCARD", KEYS[2]) - 1
local lower = redis.call("ZCOUNT", KEYS[2], "-inf", "(" .. score)
local tied = redis.call("ZCOUNT", KEYS[2], score, score)
if ownBest == score then tied = tied - 1 end
return {otherPlayers, lower, tied}
`;

export function createRedisFlightStore(env = process.env) {
  const {
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN,
    KV_REST_API_URL,
    KV_REST_API_TOKEN,
  } = env;
  const [url, token] =
    UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN
      ? [UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN]
      : [KV_REST_API_URL, KV_REST_API_TOKEN];
  if (!url || !token) return null;

  return async function recordFlight({ flightId, ...score }) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify([
        "EVAL",
        recordScript,
        2,
        flightsKey,
        personalBestsKey,
        flightId,
        JSON.stringify({ ...score, completedAt: new Date().toISOString() }),
      ]),
    });
    if (!response.ok) throw new Error("Ranking store request failed");
    const { result, error } = await response.json();
    if (error) throw new Error("Ranking store command failed");
    if (result === null) return null;
    const [otherPlayers, lower, tied] = result;
    return { otherPlayers, lower, tied };
  };
}
