// The original flight hash is authoritative. Index its records in batches
// without rewriting them, and compare scores only once every flight is indexed.
const rankScript = `
local flightId = ARGV[1]
local score
if flightId then
  local incoming = cjson.decode(ARGV[2])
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
  score = incoming.altitude
  redis.call("ZADD", KEYS[2], "NX", score, flightId)
end

local total = redis.call("HLEN", KEYS[1])
if redis.call("ZCARD", KEYS[2]) ~= total then
  local cursor = redis.call("GET", KEYS[3]) or "0"
  local page = redis.call("HSCAN", KEYS[1], cursor, "COUNT", 200)
  local entries = page[2]
  for index = 1, #entries, 2 do
    local savedScore = cjson.decode(entries[index + 1]).altitude
    redis.call("ZADD", KEYS[2], "NX", savedScore, entries[index])
  end
  redis.call("SET", KEYS[3], page[1])
  if redis.call("ZCARD", KEYS[2]) ~= total then return {0} end
end

if not flightId then return {1} end
local lower = redis.call("ZCOUNT", KEYS[2], "-inf", "(" .. score)
local tied = redis.call("ZCOUNT", KEYS[2], score, score)
return {1, total - 1, lower, tied - 1}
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
  const prefix =
    env.VERCEL_ENV === "production"
      ? "skyline-after-dark:v1"
      : "skyline-after-dark:preview:v1";
  const keys = [
    `${prefix}:flights`,
    `${prefix}:flight-scores`,
    `${prefix}:flight-index-cursor`,
  ];

  async function rank(args = []) {
    const signal = AbortSignal.timeout(5000);
    const body = JSON.stringify(["EVAL", rankScript, keys.length, ...keys, ...args]);
    for (let batch = 0; batch < 8; batch++) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        signal,
        body,
      });
      if (!response.ok) throw new Error("Ranking store request failed");
      const { result, error } = await response.json();
      if (error) throw new Error("Ranking store command failed");
      if (result === null || result?.[0] === 1) return result;
      if (result?.[0] !== 0) throw new Error("Unexpected ranking store response");
    }
    throw new Error("Historical flight indexing is still in progress");
  }

  return {
    async recordFlight({ flightId, ...score }) {
      const result = await rank([
        flightId,
        JSON.stringify({ ...score, completedAt: new Date().toISOString() }),
      ]);
      if (result === null) return null;
      const [, otherFlights, lower, tied] = result;
      return { otherFlights, lower, tied };
    },
    async checkConnection() {
      return (await rank())?.[0] === 1;
    },
  };
}
