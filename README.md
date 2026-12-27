# HangarLog

HangarLog is a US-focused drone fleet and pre-flight workbench. It brings aircraft records, maintenance, batteries, flight logs and regulatory research into one workspace.

![HangarLog overview showing a fictional fleet and inspection status](docs/screenshots/overview.png)

## Showcase

The overview summarizes fleet condition and provides access to aircraft records. The screenshots use fictional demo data.

| Workflow                                               | Preview                                     |
| ------------------------------------------------------ | ------------------------------------------- |
| [Fleet workspace](docs/screenshots/fleet.png)          | Aircraft cards and fleet records            |
| [Pre-flight checklist](docs/screenshots/preflight.png) | An explainable review-required result       |
| [Model registry](docs/screenshots/registry.png)        | Manufacturer references and evidence status |

## Features

- Maintain aircraft, battery, maintenance, credential and flight records.
- Evaluate a manual pre-flight checklist and retain its results.
- Browse manufacturer references and review used-aircraft evidence.
- Save a workspace to an authenticated Cloudflare D1 account.

## Getting started

The local environment requires Node.js, pnpm and Python 3.

```bash
pnpm install
cp .dev.vars.example .dev.vars
```

Set a random value of at least 32 characters for `BETTER_AUTH_SECRET` in `.dev.vars`. Keep this file private. For local development, set `BETTER_AUTH_URL` to `http://localhost:3000`.

```bash
pnpm db:local
pnpm api:dev
```

In a second terminal, run `pnpm dev` and open [localhost:3000](http://localhost:3000). The demo works without an account. Settings provides account creation and explicit cloud workspace save and restore controls. Demo changes are stored in the browser.

## Checks

```bash
pnpm format:check
pnpm secrets:check
pnpm typecheck
pnpm test
pnpm build
```

The secret check detects common credential formats and private paths in publishable files. Review changes for other sensitive information before publishing.

## Deployment

Create a Cloudflare D1 database and replace the placeholder database ID in `wrangler.jsonc`. Configure `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` as Worker secrets, using the deployed HTTPS origin for the URL. Apply migrations with `pnpm db:remote`, then run `pnpm deploy`. Cloudflare account access is required.

## Architecture and privacy

React and Vite serve the interface. TanStack Query manages requests, TanStack Table renders fleet records, React Hook Form handles editor input, and Recharts summarizes fleet condition. Radix supplies the dialog primitive. Hono runs the API in a Cloudflare Worker with D1, Drizzle and Better Auth. Readiness logic lives in `packages/domain`.

Account workspace snapshots are scoped to the authenticated user. Browser storage is accessible to anyone using the same browser profile. Avoid entering sensitive information on shared devices.

## Regulatory limitations

The checklist is advisory and does not grant permission to fly. Model references identify manufacturer product pages, and exact FCC authorization remains subject to review. The catalog and regulatory rules are incomplete. Verify current requirements with the [FAA](https://www.faa.gov/uas) and [FCC](https://www.fcc.gov/oet/ea) before operating.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities through the private channel in [SECURITY.md](.github/SECURITY.md).

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use.

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you’re working on: work@withrana.com
