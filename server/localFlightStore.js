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
  `);

  const readFlight = db.prepare(
    "SELECT player_id, altitude, answers FROM flights WHERE id = ?",
  );
  const saveFlight = db.prepare("INSERT INTO flights VALUES (?, ?, ?, ?, ?)");
  const compare = db.prepare(`
    SELECT COUNT(*) AS otherFlights,
      COUNT(CASE WHEN altitude < ? THEN 1 END) AS lower,
      COUNT(CASE WHEN altitude = ? THEN 1 END) AS tied
    FROM flights WHERE id != ?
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
      const stats = compare.get(altitude, altitude, flightId);
      db.exec("COMMIT");
      return stats;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  return { recordFlight, close: () => db.close() };
}
