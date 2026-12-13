import test from "node:test";
import assert from "node:assert/strict";
import { answerTier, findAnswer, prompts } from "./diveData.js";
import {
  earthAltitudeCutoff,
  flightAreaAt,
  flightDestination,
  flightStart,
} from "./nightFlightRoutes.js";

const round = (id) => prompts.find((prompt) => prompt.id === id);
const match = (id, guess) => findAnswer(round(id), guess);

test("the five question sets retain their listed answers and tiers", () => {
  assert.deepEqual(
    prompts.map(({ id }) => id),
    ["countries", "affiliations", "research", "work-cities", "waterloo"],
  );
  assert.deepEqual(
    prompts.map(({ answers }) => answers.length),
    [20, 9, 7, 4, 13],
  );

  const tiers = new Set([10, 50, 80, 100]);
  assert.equal(answerTier(10).name, "Hop");
  const portfolioSections = new Set([
    "greece",
    "waterloo",
    "shopify",
    "cfes",
    "wsp",
    "asme",
    "womens",
    "sickkids",
  ]);
  for (const prompt of prompts) {
    assert.equal(Math.max(...prompt.answers.map(({ points }) => points)), 100);
    for (const answer of prompt.answers) {
      assert.ok(tiers.has(answer.points), answer.name);
      assert.equal(answerTier(answer.points).minimum, answer.points);
      if (answer.section || prompt.section)
        assert.ok(portfolioSections.has(answer.section ?? prompt.section));
      for (const value of [answer.name, ...answer.aliases]) {
        assert.equal(
          findAnswer(prompt, "  " + value.toUpperCase() + "  "),
          answer,
        );
      }
    }
  }
});

test("aliases, similar phrases, common misspellings, and accents resolve on submission", () => {
  const cases = [
    ["countries", "the Vatcian", "Vatican City", 100],
    ["countries", "bahams", "The Bahamas", 80],
    ["countries", "usa", "United States", 10],
    ["affiliations", "ASME", "American Society of Mechanical Engineers", 100],
    ["affiliations", "Womens colledge hospitl", "Women’s College Hospital", 10],
    ["affiliations", "engsoc", "Waterloo Engineering Society", 50],
    ["research", "trains", "5G for rail communications", 50],
    ["research", "large language model", "Large language models", 50],
    ["research", "recommender systems", "Recommendation systems", 10],
    [
      "research",
      "knowledge translation",
      "Clinical knowledge translation",
      100,
    ],
    ["work-cities", "I worked in Montreal", "Montréal", 50],
    ["work-cities", "Thorn Hill", "Thornhill", 100],
    ["waterloo", "calc 1/2/3", "Calculus", 10],
    ["waterloo", "systems", "Linear Systems and Signals", 50],
    ["waterloo", "signals", "Linear Systems and Signals", 50],
    ["waterloo", "solid mecahnics", "Solid Mechanics", 80],
    ["waterloo", "mods", "Solid Mechanics", 80],
    ["waterloo", "circutis", "Circuits", 10],
  ];
  for (const [id, guess, name, points] of cases) {
    const answer = match(id, guess);
    assert.equal(answer?.name, name, guess);
    assert.equal(answer.points, points, guess);
  }
});

test("incomplete, unrelated, and ambiguous guesses are not accepted", () => {
  for (const [id, guess] of [
    ["countries", ""],
    ["countries", "Australia"],
    ["countries", "Dominica"],
    ["countries", "United Kingdom"],
    ["affiliations", "women"],
    ["affiliations", "hospital"],
    ["work-cities", "I did not work in Toronto"],
    ["waterloo", "mechanics"],
    ["waterloo", "chemistry"],
  ])
    assert.equal(match(id, guess), null, guess);

  const ambiguous = {
    answers: [
      { name: "Planet", aliases: [] },
      { name: "Planes", aliases: [] },
    ],
  };
  assert.equal(findAnswer(ambiguous, "Planex"), null);
});

test("all score combinations move forward in five legs, reaching Earth above 400 m", () => {
  let possible = 0;
  let runs = [{ altitude: 0, position: flightStart.position }];
  for (const [index, prompt] of prompts.entries()) {
    const points = new Set([
      0,
      ...prompt.answers.map((answer) => answer.points),
    ]);
    possible += Math.max(...points);
    runs = runs.flatMap((run) =>
      [...points].map((score) => {
        const altitude = run.altitude + score;
        const destination = flightDestination(index, score, altitude, possible);
        assert.ok(
          destination.position > run.position,
          "even skips must fly forward",
        );
        assert.ok(destination.duration > 0);
        if (altitude >= 300 && altitude <= 400) {
          assert.equal(flightAreaAt(destination.position), "Greater Toronto");
        }
        return { altitude, position: destination.position };
      }),
    );
  }
  assert.equal(possible, 500);
  assert.equal(earthAltitudeCutoff, 400);
  for (const score of [290, 300, 400, 410, 500]) {
    assert.ok(runs.some(({ altitude }) => altitude === score));
  }
  for (const { altitude, position } of runs) {
    const expected =
      altitude > earthAltitudeCutoff
        ? "Earth"
        : altitude >= 300
          ? "Greater Toronto"
          : "Above Toronto";
    assert.equal(flightAreaAt(position), expected);
  }
  assert.ok(
    flightDestination(1, 100, 110, 200).position >
      flightDestination(1, 10, 20, 200).position,
  );
});
