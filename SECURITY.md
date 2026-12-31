# Security

Report a problem privately through GitHub: **Security**, then **Report a vulnerability**. If that isn't available, contact the repository owner. Please don't open a public issue.

The threat list and protections are in [section 8 of the design](docs/design.md#8-security).

## In place now

- Every public function goes through a wrapper that takes the user from the session. A test fails if one does not
- The session is looked up on every request, so signing out ends access at once
- Reading a claim needs a signed-in person, current membership and a live 10-minute pass. Making a pass writes a line in the claim's history in the same transaction
- A missing claim, someone else's claim and a claim not yet opened all give the same "not found"
- An unused claim closes by itself, and at most 20 claims are kept per account
- Files never have a link. They travel through checked functions, and each opening is written in the history ([decision 5](docs/decisions/005-files-through-functions.md))
- The server decides a file's type from its content. At most 5 MB each, 25 per claim, 50 MB per person, and 60 added or opened a day
- Photos lose their location before they leave the browser
- The desk, helpers and reviewers see only files they added or were shown
- Google sign-in uses PKCE and may only return to our own address
- Our tables hold no name or email. Those stay inside Convex Auth
- The site is plain files. No server of ours handles health data
- Strict content policy with no inline scripts except by exact hash, no framing, no referrer, no search indexing
- Secret, code and package scans on every push. GitHub actions are pinned to exact versions

## Known gaps

- Sign-in tokens are kept in the browser's local storage, which is how Convex Auth works for browser apps. A script injected into the page could read them. The content policy is the main defence
- Anyone with the Convex dashboard password can read data without a line in the app's history. This is one reason the site holds invented patients only
- No rate limit on starting a sign-in. Adding claims, papers and files, and opening files, are limited per person. Opening a claim adds at most one history line every 10 minutes
- Files are not scanned for viruses. PDFs are saved, never opened inside the page
- Claims are kept until deletion and the daily clearing arrive in slice 9. Until then, only the owner's test accounts can sign in
- Netlify's free plan adds its own badge script to every page, and could change it ([decision 4](docs/decisions/004-netlify-badge.md))
