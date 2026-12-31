# ClaimReady

Finds missing health insurance claim papers, tracks deadlines and prepares appeals, for patients and hospital desks in India. Read `docs/design.md` before changing behaviour: its roles, business rules and security table are the source of truth. What is built and what is next: `docs/plans/build-plan.md`.

@AGENTS.md

## Commands

- Local backend: `npm run backend` (needs Docker). It pushes `convex/` and writes `.env.local`. Run it again after changing `convex/`
- Site: `npm run dev`, on port 4173. `npm run build` makes the files Netlify serves
- Checks: `npm run typecheck`, `npm test`, `npm run format`. One test: `npx vitest run -t "name"`
- Browser journey: `npm run e2e` (needs the backend and a build). Live site: `SITE_URL=https://... npm run e2e`

## Rules

- Invented patients, hospitals and insurers only, in code, tests and screenshots.
- Every public Convex function uses a wrapper from `convex/lib/functions.ts`. Anything about one claim uses `claimQuery`, `claimMutation` or `claimAction`, and is added to `claimFunctions` in `tests/claims.test.ts` for the role checks. `tests/wrappers.test.ts` fails otherwise. The user comes from the session, never from an argument.
- Give every function `args` and `returns`. Look things up by index.
- Files go only through `files.add` and `files.view`. Check every paper or file ID belongs to `ctx.claim`, and use `mayOpen` before showing a file. Never return a Convex file link, and never put health details in logs, errors, emails, page titles or addresses.
- Signed-in routes set `ssr: false`. Don't add TanStack server functions or server routes: there is no web server (`docs/decisions/001-plain-files.md`).
- No inline styles or handlers in our pages: the build refuses them. `scripts/headers.mjs` allows inline scripts by hash.
- "Ready" means a paper is present. Never suggest that a claim will be paid.
- The checklist is `convex/lib/checklist.ts`. Change its version when you change the list.
- Insurance rules live in dated records with a source. One marked "to confirm" never appears in a letter.
- Interface text: plain English, sentence case, says what to do next, never blames.

## Traps

- Without `convex/auth.config.ts` everyone looks signed out, with no error.
- Google may only return to the exact `SITE_URL`, so sign-in doesn't work on preview addresses.
- A push to `main` deploys the backend, not the site. The backend must keep working with the site already live.
- New public pages must be listed in `pages` in `vite.config.ts`. Pages under `/claims` need nothing: `public/_redirects` serves them all from one file.
- `claims.open` must succeed before a claim can be read. It writes the history line, so never return claim details from `claims.list` or `claims.open`.
- `overrides` in `package.json`: `playwright-core` matches `@playwright/test`, so update them together. `ws` replaces a vulnerable version Convex asks for; drop it when Convex has moved on.
- Netlify adds a badge to every live page. If the live tests report a blocked script, see `docs/decisions/004-netlify-badge.md`.
