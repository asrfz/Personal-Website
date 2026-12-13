import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createLocalFlightStore } from "./localFlightStore.js";
import { createRedisFlightStore } from "./redisFlightStore.js";
import { handleFlightStats, readFlightScore } from "./flightStats.js";

const low = ["Canada", null, null, null, null];
const high = ["Vatican City", null, null, null, null];
const playerA = randomUUID();
const playerB = randomUUID();
const playerC = randomUUID();

function makeFlight(playerId, answers, flightId = randomUUID()) {
  return { playerId, flightId, answers };
}

async function submit(recordFlight, body) {
  return handleFlightStats(
    new Request("http://localhost/api/flight-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    recordFlight,
  );
}

test("the server scores canonical answers and rejects unrecognized text", () => {
  assert.equal(
    readFlightScore({ ...makeFlight(playerA, high), altitude: 500 }).altitude,
    100,
  );
  assert.equal(
    readFlightScore(makeFlight(playerA, ["ASME", null, null, null, null])),
    null,
  );
  assert.equal(
    readFlightScore(makeFlight(playerA, [null, null, null, null, null])),
    null,
  );
  assert.equal(readFlightScore(makeFlight(playerA, ["Canada"])), null);
});

test("all-time comparison uses one best per browser, excluding the current browser and counting ties at midpoint", async (t) => {
  const { recordFlight, close } = createLocalFlightStore(":memory:");
  t.after(close);

  const first = makeFlight(playerA, low);
  assert.deepEqual(await (await submit(recordFlight, first)).json(), {
    otherPlayers: 0,
    percentile: null,
  });
  assert.deepEqual(await (await submit(recordFlight, first)).json(), {
    otherPlayers: 0,
    percentile: null,
  });
  assert.deepEqual(
    await (await submit(recordFlight, makeFlight(playerB, high))).json(),
    { otherPlayers: 1, percentile: 100 },
  );
  assert.deepEqual(
    await (await submit(recordFlight, makeFlight(playerB, low))).json(),
    { otherPlayers: 1, percentile: 50 },
  );
  assert.deepEqual(
    await (await submit(recordFlight, makeFlight(playerC, high))).json(),
    { otherPlayers: 2, percentile: 75 },
  );
  assert.deepEqual(await (await submit(recordFlight, first)).json(), {
    otherPlayers: 2,
    percentile: 0,
  });
  assert.equal(
    (await submit(recordFlight, makeFlight(playerA, high, first.flightId)))
      .status,
    409,
  );
});

test("a configuration error stays out of the quiz response", async () => {
  const response = await submit(null, makeFlight(playerA, low));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "ranking_unavailable" });
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("the production store sends only validated flight data and keeps credentials on the server", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://ranking.example.test");
    assert.equal(options.headers.Authorization, "Bearer fixture-token");
    const command = JSON.parse(options.body);
    assert.equal(command[0], "EVAL");
    assert.equal(command[2], 2);
    assert.deepEqual(command.slice(3, 5), [
      "skyline-after-dark:v1:flights",
      "skyline-after-dark:v1:personal-bests",
    ]);
    const { altitude, answers, playerId, completedAt, guess } = JSON.parse(
      command.at(-1),
    );
    assert.deepEqual(
      { altitude, answers, playerId, guess },
      {
        altitude: 10,
        answers: low,
        playerId: playerA,
        guess: undefined,
      },
    );
    assert.ok(Number.isFinite(Date.parse(completedAt)));
    return Response.json({ result: [2, 0, 1] });
  });

  const store = createRedisFlightStore({
    VERCEL_ENV: "production",
    KV_REST_API_URL: "https://ranking.example.test",
    KV_REST_API_TOKEN: "fixture-token",
  });
  const response = await submit(store.recordFlight, {
    ...makeFlight(playerA, low),
    guess: "private text",
  });
  assert.deepEqual(await response.json(), { otherPlayers: 2, percentile: 25 });
  assert.equal(fetch.mock.callCount(), 1);
});

test("preview uses separate Redis keys and the connection check only reads", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
    const command = JSON.parse(options.body);
    if (command[0] === "ZCARD") {
      assert.deepEqual(command, ["ZCARD", "skyline-after-dark:preview:v1:personal-bests"]);
      return Response.json({ result: 0 });
    }
    assert.equal(command[0], "EVAL");
    assert.deepEqual(command.slice(3, 5), [
      "skyline-after-dark:preview:v1:flights",
      "skyline-after-dark:preview:v1:personal-bests",
    ]);
    return Response.json({ result: [0, 0, 0] });
  });
  const store = createRedisFlightStore({
    VERCEL_ENV: "preview",
    KV_REST_API_URL: "https://ranking.example.test",
    KV_REST_API_TOKEN: "fixture-token",
  });
  assert.equal(await store.checkConnection(), true);
  assert.equal((await submit(store.recordFlight, makeFlight(playerA, low))).status, 200);
  assert.equal(fetch.mock.callCount(), 2);
});
