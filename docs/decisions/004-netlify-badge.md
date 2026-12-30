# 4. Netlify's badge may show, with its script locked

30 December 2026

**Choice:** the site stays on Netlify's free plan, which adds a "Powered by Netlify" badge to every page. The content policy lets it draw itself, using the exact hash of the script we read.

**Why:** the badge is part of the free plan, so we don't hide it. The owner considered Cloudflare and chose to stay.

**What changed in the policy:** inline style blocks are allowed (`style-src-elem 'unsafe-inline'`), because the badge writes the window size into its styles. Styles can't run code, and the policy still blocks loading anything from other addresses. Inline scripts are still allowed only by hash.

**Limit:** Netlify also loads `/.netlify/scripts/hud` from our own address, which `script-src 'self'` allows. When read, it drew the badge and stored only its own setting. Netlify can change it at any time and it runs on signed-in pages, so the host must be trusted. This is another reason for invented patients only.

**If the live tests report a blocked script:** Netlify changed the badge. Read the new script before updating the hash in `scripts/headers.mjs`. Until then the badge stays hidden and the site works.
