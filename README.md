# Personal site

Check out my personal website!

I designed the whole thing with Figma, and here is a sneak peek...take a look at the design:
[Open the Figma file](https://www.figma.com/design/pVmwPzL6tI1ZWcKQiLZ56K/AidenSarrafzadeh.com?node-id=0-1&t=G5ItTf6uNyf54wLL-1)

---

I made this site using React and Vite. Run it locally, then ship the `dist` folder from `npm run build`.

## Setup

```bash
npm install
```

## Commands

| Command        | What it does              |
| -------------- | ------------------------- |
| `npm run dev`  | Dev server (hot reload)   |
| `npm run build`| Production build → `dist/`|
| `npm run preview` | Serves `dist` locally  |

## Skyline After Dark rankings

Local development stores completed flights in the ignored `.skyline-local/` directory. Production uses a Vercel Function with an Upstash Redis database. Connect the database to the production environment with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the Marketplace-provided `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Preview deployments use separate Redis keys when connected to the same database. Vercel's `VERCEL_ENV` distinguishes production from previews. A `HEAD /api/flight-stats` request checks the connection without saving a flight.

Rankings compare each flight against the best completed score from each other browser. A flight saves only canonical matched answers, its score and completion time, and randomly assigned browser and flight IDs. Ties count halfway in the percentile. Flights with zero correct answers are excluded.
