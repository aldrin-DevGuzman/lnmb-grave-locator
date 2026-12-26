# LNMB Grave Locator

**Live site:** https://pinpuntod.vercel.app

Find a grave at the Libingan ng mga Bayani (Heroes' Cemetery) in Taguig, Philippines, and walk to it. It is a web app that installs on a phone and keeps working when the signal drops.

![Search, directions, and offline mode on a phone](docs/screenshots.png)

## What it does

- **Search** by name, section, year or what someone is known for, in any word order.
- **Map and directions** with Mapbox. The route follows your position as you walk.
- **Works offline.** After the first visit, search, records and a drawn plan of the cemetery work with no connection. You still get distance and compass direction from GPS.
- **On this day** lists people born or who died on today's date.
- **Accounts** let visitors save graves and send photos. Caretakers can also log a cleaning.
- **Admin** page to review photos, manage grave records and set roles.

## Built with

| Part | Choice |
| --- | --- |
| App and API | Next.js (App Router), React, TypeScript, Tailwind CSS |
| Database | Postgres on Neon, with Drizzle ORM |
| Sign-in | Better Auth, email and password |
| Photos | Vercel Blob, private store |
| Map | Mapbox GL JS and the Mapbox Directions API |
| Tests | Vitest, against an in-memory Postgres |

## Run it locally

You need Node.js 22 or later. No accounts or keys are required: without them the app uses an embedded Postgres, stores photos on disk (both in `.data/`), and shows its drawn plan instead of Mapbox.

```bash
npm install
npm run dev
```

Open http://localhost:3000. To see the Mapbox map, copy `.env.example` to `.env.local` and add a public token.

To make yourself an admin, register in the app, stop the dev server, then run:

```bash
npm run set-role -- you@example.com admin
```

### Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Deploy to Vercel

1. Import this repository in Vercel.
2. Under **Storage**, add **Neon Postgres** and a **private Blob store**, and connect both to the project. They set their own environment variables.
3. Add the remaining variables:

   | Variable | Value |
   | --- | --- |
   | `BETTER_AUTH_SECRET` | A random string, for example from `openssl rand -base64 32` |
   | `NEXT_PUBLIC_MAPBOX_TOKEN` | A Mapbox public token (`pk.`) |

4. Deploy. Each production build applies migrations and adds the starting data if the tables are empty.
5. In Mapbox, restrict the token to your site's URL. The token is visible in the browser, so this is what stops others from using it.

For a custom domain, also set `BETTER_AUTH_URL` to its full URL.

## How it fits together

```
src/app            pages and API routes
src/components     map, offline plan, search panel
src/data/seed.json starting records
src/db             schema, connection, setup
public/sw.js       service worker
drizzle            SQL migrations
```

- The directory is sent to the browser in one response. That keeps search instant and makes offline use simple. It suits thousands of records; the full cemetery would need server-side search.
- Mapbox tiles are never cached by the service worker, because Mapbox's terms don't allow it. Offline, the app draws its own plan from the records.
- Photos are resized in the browser before upload, which also removes their GPS data. They stay private until an admin approves them.

## Data

The starting data has 31 graves, 26 sections and 9 landmarks. Positions are approximate. Some source dates were impossible or placeholders; those were corrected for well-documented public figures or left blank. To correct or remove a record, open an issue.

## Background

This is a new codebase based on the idea behind PinPuntod, a 2024 team capstone project built with Laravel and React Native. It is independent and not run by the Armed Forces of the Philippines or any government office.
