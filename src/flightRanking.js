const playerKey = "skyline-after-dark-player-v1";
let playerId;

function getPlayerId() {
  if (playerId) return playerId;
  playerId = crypto.randomUUID();
  try {
    const stored = localStorage.getItem(playerKey);
    if (stored) playerId = stored;
    else localStorage.setItem(playerKey, playerId);
  } catch {
    // Browsers that block storage can still play within the current page.
  }
  return playerId;
}

export async function submitFlight(flight) {
  flight.id ??= crypto.randomUUID();
  const response = await fetch("/api/flight-stats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    signal: AbortSignal.timeout(9000),
    body: JSON.stringify({
      playerId: getPlayerId(),
      flightId: flight.id,
      answers: flight.answers,
    }),
  });
  if (!response.ok) throw new Error("Ranking unavailable");
  return response.json();
}

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
const suffixes = { one: "st", two: "nd", few: "rd", other: "th" };

export function formatPercentile(percentile) {
  return `${percentile}${suffixes[ordinals.select(percentile)]} percentile`;
}
