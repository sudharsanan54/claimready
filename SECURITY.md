# Security

Report a problem privately through GitHub: **Security**, then **Report a vulnerability**. If that isn't available, contact the repository owner. Please don't open a public issue.

The threat list and protections are in [section 8 of the design](docs/design.md#8-security).

## In place now

- Every public function goes through a wrapper that takes the user from the session. A test fails if one does not
- The session is looked up on every request, so signing out ends access at once
- Google sign-in uses PKCE and may only return to our own address
- Our tables hold no name or email. Those stay inside Convex Auth
- The site is plain files. No server of ours handles health data
- Strict content policy with no inline scripts except by exact hash, no framing, no referrer, no search indexing
- Secret, code and package scans on every push. GitHub actions are pinned to exact versions

## Known gaps

- Sign-in tokens are kept in the browser's local storage, which is how Convex Auth works for browser apps. A script injected into the page could read them. The content policy is the main defence
- Anyone with the Convex dashboard password can read data without a line in the app's history. This is one reason the site holds invented patients only
- No rate limit of our own yet. Due with the first functions that write data, in slice 2
- Netlify's free plan adds its own badge script to every page, and could change it ([decision 4](docs/decisions/004-netlify-badge.md))
