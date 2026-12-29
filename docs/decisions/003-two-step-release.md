# 3. The backend and the site are released separately

29 December 2026

**Choice:** merging to `main` deploys Convex. The site is released by hand, by moving the `release` branch.

**Why:** each Netlify production deploy costs 15 of 300 monthly credits, shared with Export Passport. Convex deploys cost nothing extra.

**Cost:** for a while, a new backend serves an older site. So backend changes add first, and remove only after the next site release.
