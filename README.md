# ComposeForge — Visual Docker Compose Builder

Pick your services, tweak ports and environment variables, and get a clean, validated `docker-compose.yml` plus a matching `.env.example` — instantly, free, with no sign-up and nothing uploaded.

**Live demo:** https://composeforge-dilawars-projects-825d5766.vercel.app/

## Features

- **12 one-click service presets** — Next.js, Node API, PostgreSQL, MySQL, MongoDB, Redis, Nginx, WordPress, Mailpit, MinIO, Adminer, RabbitMQ — plus custom services
- **4 stack templates** — Full-Stack Next.js, MERN, WordPress, API + Queue
- **Full editing per service** — image or build path, host/container ports, restart policy, command, named volumes, environment variables, `depends_on` (with rename syncing)
- **Live validation** — duplicate service names and host ports, invalid names/ports, circular `depends_on`, hard-coded secrets, `:latest` tag warnings, malformed env lines and volumes
- **Smart output** — clean YAML with a shared bridge network, named-volume section, copy + download for both `docker-compose.yml` and `.env.example` (auto-collected from `${VARIABLE}` placeholders)
- **Run guide** — the exact `docker compose` commands and localhost URLs for your stack
- **Auto-save** — your stack is remembered in localStorage; 100% client-side, no backend, no API keys

## Tech stack

- Next.js 14 (App Router) + React 18
- TypeScript
- Tailwind CSS
- Deployed on Vercel

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## How it works

The compose engine in `lib/compose.ts` is pure TypeScript: presets and templates build a service list, `generateYaml()` renders deterministic YAML (with proper quoting), `validate()` catches the mistakes Docker would reject at startup, and `envExample()` collects every `${VARIABLE}` placeholder so secrets stay in `.env`, never in git.

Built by [Dilawar Ayaz](https://github.com/dilawarayaz).
