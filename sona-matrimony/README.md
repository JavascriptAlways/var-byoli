# Sona Matrimony — web app

Next.js 16 frontend for the matrimonial platform. It talks to the NestJS API in `../backend` (see `../backend/docs/API.md`).

## Run it locally

1. Start the API first (it listens on port 3000).
2. Start the web app on port 3001:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:3001.

The API's default `CORS_ORIGINS` already allows `http://localhost:3001`.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_URL` | `http://localhost:3000/api/v1` | NestJS base URL. Server-side only; set it in `.env.local` if yours differs. |

## How authentication works

The browser never handles tokens. It only calls this app's own routes:

- `POST /api/session/login`, `/register`, `/logout`: these call the API, keep the access and refresh tokens in **HttpOnly cookies**, and return only the user.
- `/api/v1/*`: a same-origin proxy to the API. It adds the access token. When the token has expired it refreshes it once and shares that refresh across parallel requests, because the API revokes the whole session if a refresh token is used twice.
- Mutating requests must send `x-sona-request: 1` (CSRF guard; `src/lib/api/client.ts` adds it).
- `src/proxy.ts` redirects signed-out visitors away from member pages, and signed-in members away from `/login` and `/register`.

Use `api()` from `src/lib/api/client.ts` with TanStack Query in client components, for example `api<User>("/users/me")`.

**Password reset in development:** the API has no email provider yet, so it writes the reset code to its own console. Paste that code on `/reset-password`.

## Pages

| Path | What it does |
| --- | --- |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Account access |
| `/dashboard` | Profile status, new interests, unread messages, latest matches |
| `/profile`, `/profile/edit` | Your profile; six-step wizard to create or edit it (draft kept in sessionStorage) |
| `/matches`, `/search` | Members who fit your preferences; filtered search (filters live in the URL) |
| `/members/[userId]` | A member's profile: send interest, shortlist, block, message once connected |
| `/interests`, `/shortlist` | Received and sent interests (accept, decline, withdraw); saved profiles |
| `/messages`, `/messages/[userId]` | Conversations; thread polls every 5 s (the API has no push yet) |
| `/settings` | Mobile number, password, sign out everywhere, blocked members, delete profile or account |
| `/admin` | Admins only: stats, profile review queue, suspend or reactivate members |

New profiles stay hidden until an admin approves them. To try the full flow locally, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the API, sign in as that admin, and approve profiles at `/admin`.

## Stack

Next.js (App Router, Cache Components), TypeScript, Tailwind CSS v4 with shadcn/ui (`src/components/ui`), TanStack Query, React Hook Form and Zod.

## Scripts

`npm run dev` · `npm run build` · `npm run start` · `npm run lint`
