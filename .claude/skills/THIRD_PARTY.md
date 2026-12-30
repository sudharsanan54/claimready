# Third-party skills

Copied on 29 December 2026 and pinned. They don't update by themselves, and each keeps its own licence. Read a new version before copying it: skills are instructions Claude follows, and some include scripts.

| Folder | Source | Version | Licence |
| --- | --- | --- | --- |
| `ponytail`, `ponytail-review` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `c018488` | MIT |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | `6232af2` | MIT |
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | `719bc4d` | Apache 2.0 |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440` | MIT, stated in its README |
| `accessibility-review` | [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) | `cda82fc` | Apache 2.0 |
| `convex-auth`, `convex-authz`, `convex-crons`, `convex-design`, `convex-test` | [convex/convex-backend-skill](https://github.com/convex/convex-backend-skill) | `0d9e438` | Apache 2.0, stated in its plugin file |
| `tanstack-start` | npm `@tanstack/react-start` and the `start-client-core` it installs | 1.170.3 | MIT |
| `tanstack-router` | npm `@tanstack/react-router` and the `router-core` it installs | 1.172.1 | MIT |

The first four rows are the vetted copies from the Dues project. In the Convex and TanStack skills only the `name` line was changed, so names don't clash.

`docs/design.md` wins where a skill disagrees with it. Two known cases: the Convex skills suggest passwords and shadcn/ui; we use Google sign-in and our own styles.
