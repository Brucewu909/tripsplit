# TripSplit

Split shared trip expenses with fewer transfers.

## Features

- Create a trip and share a short join code
- Friends join with their name
- Submit expenses with a name, dollar amount, and optional receipt photo
- Calculate settlements when the trip is done
- FIFO matching pairs earlier travelers first so fewer people send money

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the Next.js app
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm test` — run settlement unit checks
- `npm run lint` — lint the project

Trip data is stored in `data/trips.json`. Receipt images are saved under `public/uploads/`.
