import { DatabaseSync } from "node:sqlite";

export function createLocalFlightStore(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`
    CREATE TABLE IF NOT EXISTS flights (
      id TEXT PRIMARY KEY,
      player_id TEXT NOT NULL,
      altitude INTEGER NOT NULL,
      answers TEXT NOT NULL,
      completed_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS personal_bests (
      player_id TEXT PRIMARY KEY,
      altitude INTEGER NOT NULL
    );
  `);

  const readFlight = db.prepare(
    "SELECT player_id, altitude, answers FROM flights WHERE id = ?",
  );
  const saveFlight = db.prepare("INSERT INTO flights VALUES (?, ?, ?, ?, ?)");
  const saveBest = db.prepare(`
    INSERT INTO personal_bests VALUES (?, ?)
    ON CONFLICT(player_id) DO UPDATE SET altitude = max(altitude, excluded.altitude)
  `);
  const compare = db.prepare(`
    SELECT COUNT(*) AS otherPlayers,
      COUNT(CASE WHEN altitude < ? THEN 1 END) AS lower,
      COUNT(CASE WHEN altitude = ? THEN 1 END) AS tied
    FROM personal_bests WHERE player_id != ?
  `);

  function recordFlight({ flightId, playerId, altitude, answers }) {
    const submittedAnswers = JSON.stringify(answers);
    db.exec("BEGIN IMMEDIATE");
    try {
      const previous = readFlight.get(flightId);
      if (
        previous &&
        (previous.player_id !== playerId ||
          previous.altitude !== altitude ||
          previous.answers !== submittedAnswers)
      ) {
        db.exec("ROLLBACK");
        return null;
      }
      if (!previous)
        saveFlight.run(
          flightId,
          playerId,
          altitude,
          submittedAnswers,
          new Date().toISOString(),
        );
      saveBest.run(playerId, altitude);
      const stats = compare.get(altitude, altitude, playerId);
      db.exec("COMMIT");
      return stats;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  return { recordFlight, close: () => db.close() };
}
