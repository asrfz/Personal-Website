# Personal site

Check out my personal website!

I designed the whole thing with Figma, and here is a sneak peek...take a look at the design:
[Open the Figma file](https://www.figma.com/design/pVmwPzL6tI1ZWcKQiLZ56K/AidenSarrafzadeh.com?node-id=0-1&t=G5ItTf6uNyf54wLL-1)

---

Built with Vite. The photographic archive is now the homepage, with original photographs, locally hosted fonts and artwork, and clickable stories. The earlier React portfolio and Skyline After Dark experience remain available at `/classic.html`.

Run the site locally, then ship the `dist` folder from `npm run build`. On Vercel, keep the existing Vite framework settings, `npm run build` build command, `dist` output directory, and any ranking API environment variables. Both HTML entry points are included in the production build.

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

Local development stores completed flights in the ignored `.skyline-local/` directory. Production uses a Vercel Function with an Upstash Redis database. Connect the database to the production environment with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the Marketplace-provided `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Preview deployments use separate Redis keys when connected to the same database. Vercel's `VERCEL_ENV` distinguishes production from previews. A successful `HEAD /api/flight-stats` confirms the ranking index includes every saved flight without submitting a new flight.

Rankings compare each completed flight against every other saved flight, including repeat plays and zero scores. A flight saves only canonical matched answers, its score and completion time, and randomly assigned browser and flight IDs. Ties count halfway in the percentile. The Redis ranking index includes previously saved flights and leaves the original records intact.
