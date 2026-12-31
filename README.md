# ClaimReady

Patients and hospital desks in India find missing health insurance claim papers before the insurer does.

**A demonstration with invented patients only. Don't enter real health records.**

It answers three questions: what is the next step, which papers are missing and who has them, and what can I do if they say no?

## Status

Slice 3 of 12: add a claim, work through its paper checklist, attach files, and see who has looked. Inviting family and the hospital desk comes next. See the [build plan](docs/plans/build-plan.md), the [approved design](docs/design.md) and the [clickable preview](docs/preview/claimready-preview.html) (download it and open it in a browser).

## How it is built

```text
Browser
  |-- Netlify: plain files (TanStack Start, built ahead of time)
  '-- Convex: data, rules, sign-in, private files
        '-- Google sign-in
```

Netlify never sees health data. Each signed-in request goes straight from the browser to Convex, which checks who is asking. Why: [decisions](docs/decisions).

## Run it

You need Node 22 and Docker. No accounts are needed.

```sh
npm ci
npm run backend   # a local Convex backend
npm run dev       # http://localhost:4173
```

The local backend has placeholder Google details, so sign-in stops at Google's page. To finish it, create a Google client with the return address `http://127.0.0.1:3211/oauth/google/callback`, then export `AUTH_GOOGLE_CLIENT_ID` and `AUTH_GOOGLE_CLIENT_SECRET` before `npm run backend`.

```sh
npm test                        # rules and access
npm run build && npm run e2e    # the browser journey
```

## Limits

- It doesn't send claims to insurers, connect to the claims exchange, or give medical or legal advice
- It finds missing papers. It doesn't judge whether a claim will be paid

Deploying and fixing: [runbook](docs/runbook.md). Reporting a security problem: [SECURITY.md](SECURITY.md).
