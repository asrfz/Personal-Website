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
    readFlightScore(makeFlight(playerA, Array(5).fill(null))).altitude,
    0,
  );
  assert.equal(readFlightScore(makeFlight(playerA, ["Canada"])), null);
});

test("all-time comparison counts repeat flights, includes zero scores, and deduplicates retries", async (t) => {
  const { recordFlight, close } = createLocalFlightStore(":memory:");
  t.after(close);

  async function expectRanking(flight, otherFlights, percentile) {
    const response = await submit(recordFlight, flight);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      otherFlights,
      otherPlayers: otherFlights,
      percentile,
    });
  }

  const first = makeFlight(playerA, low);
  await expectRanking(first, 0, null);
  await expectRanking(first, 0, null);
  await expectRanking(makeFlight(playerA, high), 1, 100);
  await expectRanking(makeFlight(playerB, low), 2, 25);
  await expectRanking(makeFlight(playerC, high), 3, 83);
  await expectRanking(first, 3, 17);
  await expectRanking(makeFlight(playerA, Array(5).fill(null)), 4, 0);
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
    assert.equal(command[2], 3);
    assert.deepEqual(command.slice(3, 6), [
      "skyline-after-dark:v1:flights",
      "skyline-after-dark:v1:flight-scores",
      "skyline-after-dark:v1:flight-index-cursor",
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
    return Response.json({ result: [1, 2, 0, 1] });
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
  assert.deepEqual(await response.json(), {
    otherFlights: 2,
    otherPlayers: 2,
    percentile: 25,
  });
  assert.equal(fetch.mock.callCount(), 1);
});

test("preview uses separate Redis keys and readiness waits for historical indexing", async (t) => {
  let batches = 0;
  const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
    const command = JSON.parse(options.body);
    assert.equal(command[0], "EVAL");
    assert.deepEqual(command.slice(3, 6), [
      "skyline-after-dark:preview:v1:flights",
      "skyline-after-dark:preview:v1:flight-scores",
      "skyline-after-dark:preview:v1:flight-index-cursor",
    ]);
    if (command.length === 6) {
      return Response.json({ result: [batches++ === 0 ? 0 : 1] });
    }
    return Response.json({ result: [1, 2, 0, 1] });
  });
  const store = createRedisFlightStore({
    VERCEL_ENV: "preview",
    KV_REST_API_URL: "https://ranking.example.test",
    KV_REST_API_TOKEN: "fixture-token",
  });
  assert.equal(await store.checkConnection(), true);
  const response = await submit(store.recordFlight, makeFlight(playerA, low));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).otherFlights, 2);
  assert.equal(fetch.mock.callCount(), 3);
});
