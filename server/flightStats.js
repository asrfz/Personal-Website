import { prompts } from "../src/diveData.js";

const maxSubmissionSize = 4096;
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const answersByQuestion = prompts.map(
  ({ answers }) => new Map(answers.map(({ name, points }) => [name, points])),
);

export function readFlightScore(submission) {
  if (!submission || typeof submission !== "object") return null;
  const { playerId, flightId, answers } = submission;
  if (
    typeof playerId !== "string" ||
    !uuid.test(playerId) ||
    typeof flightId !== "string" ||
    !uuid.test(flightId) ||
    !Array.isArray(answers) ||
    answers.length !== prompts.length
  )
    return null;

  let altitude = 0;
  for (const [question, answer] of answers.entries()) {
    if (answer === null) continue;
    const points = answersByQuestion[question].get(answer);
    if (points === undefined) return null;
    altitude += points;
  }
  return {
    playerId: playerId.toLowerCase(),
    flightId: flightId.toLowerCase(),
    answers,
    altitude,
  };
}

function respond(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function handleFlightStats(request, recordFlight) {
  if (request.method !== "POST") {
    return respond({ error: "method_not_allowed" }, 405, { Allow: "POST" });
  }
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return respond({ error: "expected_json" }, 415);
  }
  if (Number(request.headers.get("Content-Length")) > maxSubmissionSize) {
    return respond({ error: "submission_too_large" }, 413);
  }

  let score;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body, "utf8") > maxSubmissionSize) {
      return respond({ error: "submission_too_large" }, 413);
    }
    score = readFlightScore(JSON.parse(body));
  } catch {
    return respond({ error: "invalid_submission" }, 400);
  }
  if (!score) return respond({ error: "invalid_submission" }, 400);
  if (!recordFlight) return respond({ error: "ranking_unavailable" }, 503);

  try {
    const comparison = await recordFlight(score);
    if (!comparison) return respond({ error: "flight_id_conflict" }, 409);
    const { otherFlights, lower, tied } = comparison;
    return respond({
      otherFlights,
      otherPlayers: otherFlights, // Compatibility for flights started before this deploy.
      percentile: otherFlights
        ? Math.round(((lower + tied / 2) / otherFlights) * 100)
        : null,
    });
  } catch (error) {
    console.error("Skyline ranking could not save a flight.", error.name);
    return respond({ error: "ranking_unavailable" }, 503);
  }
}
