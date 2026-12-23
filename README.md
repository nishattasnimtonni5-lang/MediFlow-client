# MediFlow

### Better connections between patients and care teams.

MediFlow is a healthcare platform for discovering specialists, booking appointments, and managing care online. This repository contains the **Next.js web client**; it connects to the MediFlow API for appointments, clinical workflows, payments, and AI-assisted health information.

[Features](#what-you-can-do) | [Getting started](#get-started) | [Configuration](#environment-configuration) | [Project structure](#project-structure)

---

## What you can do

| Patient | Specialist | Administrator |
| --- | --- | --- |
| Find specialists and browse departments | Manage schedules and appointment slots | Review doctors and verification |
| Book appointments and view payment history | Manage patient queues and prescriptions | Review appointments and transactions |
| Save specialists and view prescriptions | Connect Calendar for online appointment Meet links | View operational analytics |
| Ask the AI Health Assistant for general information | Use the AI Health Assistant for general information | Manage an admin workspace |

> **Health information notice:** MediFlow's AI Assistant provides general information only. It is not a diagnosis and does not replace professional medical advice.

## Built with

- [Next.js](https://nextjs.org/) 16 App Router and React 19
- TypeScript
- Tailwind CSS 4
- Better Auth for sessions and sign-in
- MongoDB for authentication data
- MediFlow API for application data and services

## Get started

### Requirements

- Node.js 20.9 or later
- npm
- MongoDB access
- The MediFlow API running locally or at a reachable URL

### Install and run

```bash
npm ci
```

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux:

```bash
cp .env.example .env
```

Update the values in `.env`, then start the client:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For local development, start the MediFlow API separately. The client defaults to `http://localhost:5001`; change `NEXT_PUBLIC_API_URL` if your API runs elsewhere.

## Environment configuration

Start with [.env.example](./.env.example). Replace example values with your own local configuration; never commit `.env` or paste credentials into source code.

| Variable | Required | Purpose |
| --- | :---: | --- |
| `BETTER_AUTH_SECRET` | Yes | Signs Better Auth sessions. Use a strong, unique secret. |
| `BETTER_AUTH_URL` | Recommended | Base URL of this client, such as `http://localhost:3000`. |
| `MONGODB_URI` | Yes | MongoDB connection string used by Better Auth. |
| `NEXT_PUBLIC_API_URL` | Yes for production | Reachable origin of the MediFlow API. Local default: `http://localhost:5001`. |
| `IMGBB_API_KEY` | Optional | Enables server-side profile avatar uploads. |
| `GOOGLE_CLIENT_ID` | If enabling Google sign-in | Google OAuth client for Better Auth sign-in. |
| `GOOGLE_CLIENT_SECRET` | If enabling Google sign-in | Private Google OAuth credential; keep server-side and out of Git. |

The `.env.example` contains placeholders, not working credentials. In particular, replace the example MongoDB URI before starting the app.

### Google Calendar and Meet

Calendar linking is initiated from the Specialist dashboard's **Manage Schedule & Slots** page. The client calls the MediFlow API; the API handles Calendar credentials and securely stores OAuth tokens. Calendar OAuth is separate from Google sign-in.

Configure Calendar OAuth on the **API service**, not with the client's Google sign-in variables. Set its redirect URI to the Schedule page on this client and register that exact URI with the matching Google OAuth client. For local development, the redirect is:

```text
http://localhost:3000/dashboard/operator/schedule
```

For production, use the equivalent Schedule page URL on your deployed client. The API's configured redirect URI and Google Cloud's authorized redirect URI must match exactly.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Project structure

```text
src/
|-- app/                 # App Router pages and API routes
|   `-- dashboard/       # Patient, specialist, and admin workspaces
|-- components/          # Shared UI and feature components
`-- lib/                 # Auth, API, and domain helpers
public/                  # Static assets
next.config.ts           # Next.js and API rewrite configuration
```

## Deployment

Deploy the client to a platform that supports Next.js, such as Vercel. Before deploying:

1. Set production environment variables in the hosting platform.
2. Set `NEXT_PUBLIC_API_URL` to the **public, reachable API origin** - never `localhost`.
3. Set `BETTER_AUTH_URL` to the deployed client's origin.
4. Configure the API's allowed client origin and production Calendar OAuth redirect.
5. Add the deployed origins and required callback URLs to the relevant Google OAuth client.

The client proxies `/api/v1/*` requests to `NEXT_PUBLIC_API_URL` using the rewrite in [next.config.ts](./next.config.ts).

## Contributing

1. Create a branch for your change.
2. Install dependencies with `npm ci`.
3. Run `npm run lint` and `npm run build`.
4. Open a pull request with a short summary and verification notes.
