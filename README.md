# Coy Discover — SDE Intern Assignment

A standalone, mobile-first, mutual-only discovery experience built with Next.js and SQLite.
Unofficial prototype with no connection to Coy's production systems. All profiles and
illustrations are fictional. The Home tab is intentionally blank.

| Discover                                        | Swiping                                           | It's a match                                | Matches                                       |
| ----------------------------------------------- | ------------------------------------------------- | ------------------------------------------- | --------------------------------------------- |
| ![Discover feed](docs/screenshots/discover.png) | ![Dragging a card](docs/screenshots/dragging.png) | ![Match dialog](docs/screenshots/match.png) | ![Matches list](docs/screenshots/matches.png) |

## Run locally

Requires **Node.js 22.13+** (for the built-in `node:sqlite` module) and npm. No Docker or external
database needed.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The SQLite database is created automatically at `data/discover.sqlite`
(override with `DATABASE_PATH`).

| Command                | What it does                                |
| ---------------------- | ------------------------------------------- |
| `npm test`             | Backend tests (Node's built-in test runner) |
| `npm run build`        | Production build                            |
| `npm start`            | Serve the production build                  |
| `npm run format`       | Format the code with Prettier               |
| `npm run format:check` | Check formatting (also runs in CI)          |

You may see `ExperimentalWarning: SQLite is an experimental feature` — this is expected and harmless.

## Try it

1. Like **Aanya** (drag right, tap ♥, or press →). She already liked you, so you get a match.
2. Like **Arjun** — no match, because he hasn't liked you.
3. Pass on **Kabir** — he liked you, but passing reveals nothing.
4. Reload the page: swiped profiles stay gone and your matches remain.
5. Swipe through everyone to reach the "all caught up" state, then tap **Start over** to reset the
   demo. (A **Reset demo** link is also at the bottom of the Matches view.)

## Features

- **Card stack** — the next profile peeks out behind the current one and grows into place as you
  drag.
- **Gestures** — drag with touch, mouse or pen. Release past 100px, or flick quickly, to swipe;
  otherwise the card springs back. The card follows your finger and tilts while dragging.
- **Buttons and keyboard** — ♥ / × buttons everywhere, plus ← / → keys on desktop.
- **Optimistic swipes** — the next card appears instantly while the swipe saves in the background.
  Swipes are queued so they reach the server in order; if one fails, the profile returns to the top
  with an error message.
- **Match moment** — an animated "It's a match!" dialog, then a Matches view.
- **Fits any phone** — the layout is exactly one screen tall. On short screens spacing tightens and
  the photo shrinks, so the card and both buttons are visible without scrolling (checked on iPhone SE,
  iPhone 13, iPhone 15 Pro Max and Pixel 7).
- **Accessibility** — real buttons with labels, a modal `<dialog>` with focus handling, visible
  focus rings, and `prefers-reduced-motion` support.

## API

| Method | Endpoint   | Response                                       |
| ------ | ---------- | ---------------------------------------------- |
| GET    | `/feed`    | Array of public profiles not yet swiped        |
| POST   | `/swipe`   | `{ matched, createdMatch }`                    |
| GET    | `/matches` | Array of public profiles that liked you back   |
| POST   | `/reset`   | `{ ok: true }` — demo only, clears your swipes |

`POST /swipe` body: `{ "profileId": 1, "direction": "like" }` (`direction` is `like` or `pass`).

- `400` — malformed JSON, invalid values, or unexpected fields (e.g. a spoofed `userId`).
- `404` — unknown profile.
- `409` — the profile was already swiped with a different decision.
- An identical retry is safe: it returns the current match status with `createdMatch: false`.

All responses send `Cache-Control: no-store`. Set `DISABLE_DEMO_RESET=true` to turn off `/reset`.

## Project structure

```
app/
  page.jsx              Renders <DiscoverApp />
  feed/ swipe/ matches/ reset/   Route handlers (thin wrappers around lib/http.mjs)
components/
  DiscoverApp.jsx       Tabs, views and the match dialog
  SwipeDeck.jsx         Card stack, fly-away animation, buttons, keyboard shortcuts
  ProfileCard.jsx       A single profile card
  MatchDialog.jsx       "It's a match!" modal
  MatchesList.jsx       Matches view
  BottomNav.jsx         Home / Discover tabs
hooks/
  useDiscover.js        Data loading, optimistic swipes, matches, reset
  useSwipeGesture.js    Pointer-event drag with distance and flick detection
lib/
  api.js                Browser client for the endpoints
  http.mjs              Request validation and response mapping
  store.mjs             SQLite schema, queries and transactions
  profiles.mjs          Fictional seed data and server-only incoming likes
tests/
  store.test.mjs        Backend tests
```

## Data model and privacy

- **`profiles`** stores the 30 seed profiles. **`swipes`** stores one row per `(actor, target)`;
  that composite primary key makes duplicate swipes impossible.
- **A match is derived, not stored**: two reciprocal `like` rows. There is no separate matches table
  to fall out of sync.
- **Incoming likes never leave the server.** They are seeded as `swipes` rows from other profiles
  towards the current user. The feed and matches only return public profile fields. A pass returns
  the same response whether or not that person liked you, so passing can't be used to probe.
- **Identity is set on the server**, not accepted from the client.
- Swipes run in a single `BEGIN IMMEDIATE` transaction, so the check-then-insert is atomic.

This is a single-user demo. A production version would need real authentication, blocking and
reporting, rate limiting, and a shared database (e.g. Postgres) instead of a local SQLite file.

## Deploy to Vercel

No configuration needed. Import the GitHub repository at https://vercel.com/new, keep the
detected **Next.js** defaults and click **Deploy**.

On Vercel the project folder is read-only, so the app automatically stores its SQLite database in
`/tmp`. Swipes and matches persist across page reloads while the server instance stays warm, but
the demo starts fresh after Vercel restarts the instance (for example after a period of
inactivity). For permanent storage, run it on a host with a persistent disk and set
`DATABASE_PATH`, or swap SQLite for a hosted database.

## Tests

`npm test` runs 13 tests covering:

- privacy (no incoming-like data in responses; a pass looks the same either way)
- mutual and one-way likes
- invalid input and spoofed fields
- idempotent and conflicting retries
- empty feed
- persistence across restarts
- the API contract
- demo reset
- choosing the database location (local vs. Vercel)

CI (GitHub Actions) runs the format check, tests and production build on every push.
