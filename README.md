# NewsDesk

A dark-themed RSS reader with AI-powered article summaries and a daily digest. Deployed on Vercel with serverless API routes backed by Claude.

![All sources feed](docs/screenshots/main-view.png)

## Features

- **Multi-source RSS feed** — aggregates articles from all your feeds in reverse-chronological order, persisted in localStorage until you dismiss them
- **Per-source filtering** — click any source in the sidebar to see only its articles
- **AI Summary** — on-demand single-article summaries via Claude (Sonnet 4.6), written for a technical audience
- **Top 5 Digest** — Claude reads up to 60 unread articles and picks the 5 most impactful, with a one-sentence rationale for each
- **Dismiss** — removes articles from your queue; a Dismissed view lets you review and restore them
- **Add/remove sources** — paste any RSS feed URL to add it; hover a source to reveal the remove button
- **Auto-refresh** — feeds refresh on load and can be manually refreshed from the sidebar

## Screenshots

### All sources feed
![All sources](docs/screenshots/main-view.png)

### Single source filtered view
![Source filter](docs/screenshots/source-filter.png)

### Top 5 Digest
![Digest](docs/screenshots/digest-view.png)

### Adding an RSS source
![Add source](docs/screenshots/add-source.png)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite |
| Styling | Inline styles, JetBrains Mono, Bitter |
| RSS proxy | Vercel serverless function (`/api/feed`) |
| AI summaries | Vercel serverless function (`/api/summarize`) → Claude Sonnet 4.6 |
| AI digest | Vercel serverless function (`/api/digest`) → Claude Sonnet 4.6 |
| Persistence | `localStorage` (articles, dismissed set, custom sources) |
| Hosting | Vercel |

## Default sources

TLDR, Platformer, 404 Media, Pragmatic Engineer, Techmeme, Dev.to — all removable, any RSS URL addable.

## Setup

### Prerequisites

- Node.js 18+
- [Vercel CLI](https://vercel.com/docs/cli): `npm i -g vercel`
- An [Anthropic API key](https://console.anthropic.com/)

### Local development

```bash
npm install
```

Add your API key to Vercel (or create a `.env.local`):

```bash
# .env.local
ANTHROPIC_API_KEY=sk-ant-...
APP_PASSWORD=...   # generate one with: openssl rand -base64 24
```

Run with Vercel dev (needed for the serverless API routes):

```bash
vercel dev
```

The app opens at `http://localhost:3000` (or whichever port Vercel assigns).

### Deploy

```bash
vercel --prod
```

Set these in your Vercel project's environment variables before deploying:

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Summaries and digest |
| `APP_PASSWORD` | yes | Password for the app and its API. At least 16 characters; without it every API route returns 503. There is no rate limit on sign-in, so use a long random value. Changing it signs out every device. |
| `DIGEST_PROFILE` | no | Describes the reader the digest is curated for |
| `BLOB_READ_WRITE_TOKEN` | no | Syncs sources across devices |

## Project structure

```
newsdesk/
├── api/
│   ├── feed.js        # RSS proxy (fetches & parses feeds server-side)
│   ├── summarize.js   # Single-article AI summary
│   ├── digest.js      # Top-5 AI digest picker
│   ├── prefs.js       # Cross-device source sync (Vercel Blob)
│   └── login.js       # Password sign-in and session check
├── server/
│   ├── auth.js        # Session cookie and the guard on every API route
│   └── safeFetch.js   # fetch() limited to public addresses
├── src/
│   ├── main.jsx       # React entry point
│   ├── AuthGate.jsx   # Sign-in screen
│   ├── NewsDesk.jsx   # App state; picks the desktop or mobile layout
│   ├── DesktopNewsDesk.jsx  # Desktop layout
│   ├── desktop/       # Parts of the desktop layout
│   ├── MobileNewsDesk.jsx  # Mobile layout
│   ├── mobile/        # Parts of the mobile layout
│   ├── hooks/         # Sources and sync, articles, preferences, AI calls, localStorage
│   ├── useVisibleArticles.js  # Which articles are shown, counted and sent to the digest
│   └── utils.js       # strip() and ago() helpers
├── public/
│   └── favicon.svg
├── index.html
└── vercel.json
```

## Tests

```bash
npm test
```

Covers the API handlers, utility functions, and the desktop and mobile layouts. CI runs the tests and a production build on every pull request.
