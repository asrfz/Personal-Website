const answer = (name, points, aliases = [], section) => ({
  name,
  points,
  aliases,
  section,
});

export const prompts = [
  {
    id: "countries",
    section: "greece",
    question: "Name a country I’ve been to.",
    answers: [
      answer("Iran", 10, ["Persia", "Islamic Republic of Iran"]),
      answer("Canada", 10),
      answer("United States", 10, [
        "US",
        "U.S.",
        "USA",
        "U.S.A.",
        "America",
        "United States of America",
      ]),
      answer("Portugal", 10),
      answer("Greece", 10, ["Hellas"]),
      answer("Mexico", 10),
      answer("Cuba", 50),
      answer("Dominican Republic", 50, ["Dominicana", "República Dominicana"]),
      answer("Barbados", 50),
      answer("France", 50),
      answer("England", 50),
      answer("Austria", 50),
      answer("Slovakia", 50, ["Slovak Republic"]),
      answer("El Salvador", 50, ["Salvador"]),
      answer("Italy", 50, ["Italia"]),
      answer("Scotland", 80),
      answer("The Bahamas", 80, ["Bahamas", "Bahamas Islands"]),
      answer("Jamaica", 80),
      answer("Germany", 80, ["Deutschland"]),
      answer("Vatican City", 100, [
        "Vatican",
        "the Vatican",
        "Vatican City State",
        "Holy See",
        "Città del Vaticano",
      ]),
    ],
  },
  {
    id: "affiliations",
    question: "Name a company or organization I’ve been affiliated with.",
    answers: [
      answer("Shopify", 10, ["Shopify Montréal"], "shopify"),
      answer(
        "SickKids",
        10,
        ["Sick Kids", "Hospital for Sick Children", "SickKids Hospital"],
        "sickkids",
      ),
      answer(
        "Women’s College Hospital",
        10,
        ["WCH", "Women’s College"],
        "womens",
      ),
      answer(
        "University of Waterloo",
        10,
        ["UWaterloo", "Waterloo", "UW", "Waterloo University"],
        "waterloo",
      ),
      answer("WSP", 50, ["WSP Global"], "wsp"),
      answer(
        "Waterloo Engineering Society",
        50,
        ["Engineering Society", "EngSoc", "Eng Soc", "Waterloo EngSoc"],
        "waterloo",
      ),
      answer(
        "Waterloo Pre-Medical Society",
        80,
        [
          "premed",
          "pre-med",
          "pre-med society",
          "pre-medical society",
          "premedical society",
          "Waterloo Premed",
        ],
        "waterloo",
      ),
      answer(
        "Canadian Federation of Engineering Students",
        80,
        ["CFES", "Canadian Engineering Students Federation"],
        "cfes",
      ),
      answer("American Society of Mechanical Engineers", 100, ["ASME"], "asme"),
    ],
  },
  {
    id: "research",
    question: "Name a topic I’ve done research on.",
    answers: [
      answer(
        "Protein–ligand affinity prediction",
        10,
        [
          "protein",
          "proteins",
          "protein ligand",
          "protein binding",
          "protein affinity",
          "binding affinity",
          "molecular binding",
          "protein ligand binding affinity",
        ],
        "sickkids",
      ),
      answer(
        "Drug discovery",
        10,
        [
          "drug development",
          "discovering drugs",
          "finding new drugs",
          "new drug discovery",
        ],
        "sickkids",
      ),
      answer("Recommendation systems", 10, [
        "recommendations",
        "recommendation",
        "recommendation engine",
        "recommender",
        "recommender systems",
        "recsys",
        "rec sys",
      ]),
      answer("Large language models", 50, [
        "LLM",
        "LLMs",
        "large language model",
        "language models",
        "language model",
        "large language modelling",
      ]),
      answer(
        "Digital health",
        50,
        [
          "digital healthcare",
          "digital health solutions",
          "ehealth",
          "e-health",
          "health informatics",
          "digital medicine",
        ],
        "asme",
      ),
      answer(
        "5G for rail communications",
        50,
        [
          "5G",
          "5G trains",
          "5G rail",
          "5G rail networks",
          "5G communications for rail networks",
          "trains",
          "train",
          "rail",
          "rail networks",
          "railway",
          "railways",
          "rail communications",
          "train communications",
          "5G on trains",
          "5G in trains",
          "5G for trains",
        ],
        "wsp",
      ),
      answer(
        "Clinical knowledge translation",
        100,
        [
          "knowledge translation",
          "clinical translation",
          "research translation",
          "medical research translation",
          "translating research into clinical practice",
          "bringing research into clinical practice",
        ],
        "womens",
      ),
    ],
  },
  {
    id: "work-cities",
    question: "Name a city I’ve worked in.",
    answers: [
      answer("Toronto", 10, ["Toronto Ontario", "City of Toronto"]),
      answer(
        "Montréal",
        50,
        ["Montreal Quebec", "City of Montreal"],
        "shopify",
      ),
      answer("Thornhill", 100, ["Thorn Hill", "Thornhill Ontario"]),
      answer("Markham", 100, ["Markham Ontario", "City of Markham"]),
    ],
  },
  {
    id: "waterloo",
    section: "waterloo",
    question: "Name a course I’ve taken at Waterloo.",
    answers: [
      answer("Circuits", 10, [
        "circuits lab",
        "electrical circuits",
        "circuit analysis",
        "electric circuits",
      ]),
      answer("Biology", 10, ["bio", "biological science"]),
      answer("Calculus", 10, [
        "calc",
        "calculus 1",
        "calculus 2",
        "calculus 3",
        "calculus I",
        "calculus II",
        "calculus III",
        "calc 1",
        "calc 2",
        "calc 3",
        "calc I",
        "calc II",
        "calc III",
        "calc 1 2 3",
        "calculus 1 2 3",
        "calc 1/2/3",
        "multivariable calculus",
      ]),
      answer("Linear Systems and Signals", 50, [
        "systems",
        "signals",
        "linear systems",
        "signals and systems",
        "systems and signals",
        "signal processing",
        "linear signals and systems",
      ]),
      answer("Materials Science", 50, [
        "material science",
        "materials",
        "engineering materials",
        "materials engineering",
      ]),
      answer("Prototyping and Design", 50, [
        "design",
        "biomedical design",
        "biomedical engineering design",
        "engineering design",
        "prototyping",
        "design and prototyping",
        "design/biomedical design",
      ]),
      answer("Linear Algebra", 50, ["lin alg", "linalg", "linear alg"]),
      answer("Human Physiology", 80, ["physiology", "physiology lab"]),
      answer("Probability and Statistics", 80, [
        "stats",
        "statistics",
        "probability",
        "probability and stats",
        "prob and stats",
      ]),
      answer("Data Structures and Algorithms", 80, [
        "data structures",
        "algorithms",
        "data structs and algorithms",
        "dsa",
      ]),
      answer("Solid Mechanics", 80, [
        "solids",
        "mechanics of solids",
        "mods",
        "mechanics of deformable solids",
        "mechanics of materials",
      ]),
      answer("Statics", 80, ["engineering statics"]),
      answer("Organic Chemistry", 100, [
        "orgo",
        "org chem",
        "ochem",
        "o chem",
        "organic chem",
        "organic chemistry 1",
      ]),
    ],
  },
];

export function normalize(value) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const fillerWords = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "in",
  "of",
  "the",
  "to",
]);
const words = (value) =>
  value.split(" ").filter((word) => !fillerWords.has(word));

function guessText(value) {
  return normalize(value)
    .replace(
      /^(?:i (?:think|guess)(?: it(?: is|s))?|it(?: is|s)|my guess is) +/,
      "",
    )
    .replace(
      /^i (?:have )?(?:been to|visited|worked in|worked at|studied|took|researched) +/,
      "",
    )
    .replace(/ +(?:i think|i guess|maybe)$/, "")
    .replace(/^maybe +/, "");
}

function editDistance(source, target) {
  let preceding = null;
  let previous = Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let i = 1; i <= source.length; i++) {
    const current = [i];
    for (let j = 1; j <= target.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + Number(source[i - 1] !== target[j - 1]),
      );
      if (
        i > 1 &&
        j > 1 &&
        source[i - 1] === target[j - 2] &&
        source[i - 2] === target[j - 1]
      ) {
        current[j] = Math.min(current[j], preceding[j - 2] + 1);
      }
    }
    preceding = previous;
    previous = current;
  }
  return previous[target.length];
}

function typoRank(query, candidate) {
  if (query.length !== candidate.length) return Infinity;
  let edits = 0;
  for (const [index, token] of query.entries()) {
    const expected = candidate[index];
    if (token === expected) continue;
    const size = Math.min(token.length, expected.length);
    const limit = size >= 9 ? 2 : size >= 5 ? 1 : 0;
    if (!limit || Math.abs(token.length - expected.length) > limit)
      return Infinity;
    const distance = editDistance(token, expected);
    if (distance > limit) return Infinity;
    edits += distance;
  }
  return edits <= 2 ? edits : Infinity;
}

export function findAnswer(prompt, value) {
  const query = guessText(value);
  if (!query) return null;
  const entries = prompt.answers.map((answer) => ({
    answer,
    forms: [answer.name, ...answer.aliases].map(normalize),
  }));
  const exact = entries.find(({ forms }) => forms.includes(query));
  if (exact) return exact.answer;

  const tokens = words(query).sort();
  if (!tokens.length) return null;
  let closest = null;
  let bestRank = Infinity;
  for (const { answer, forms } of entries) {
    const rank = Math.min(
      ...forms.map((form) => typoRank(tokens, words(form).sort())),
    );
    if (rank < bestRank) {
      closest = answer;
      bestRank = rank;
    } else if (rank === bestRank) {
      closest = null;
    }
  }
  return closest;
}

export const answerTiers = [
  { id: "hop", name: "Hop", minimum: 10 },
  { id: "cloudbreak", name: "Cloudbreak", minimum: 50 },
  { id: "aurora", name: "Aurora", minimum: 80 },
  { id: "starlight", name: "Starlight", minimum: 100 },
];

export function answerTier(points) {
  return answerTiers.find(({ minimum }) => points === minimum);
}
