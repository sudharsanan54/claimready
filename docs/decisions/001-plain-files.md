# 1. The site is plain files, with no web server

29 December 2026

**Choice:** every page is built ahead of time or runs only in the browser. Netlify serves files and runs no functions.

**Why:** Convex Auth supports browser apps, not TanStack Start's server pages. With no server, health data cannot pass through Netlify, even by mistake. It also avoids Netlify's TanStack plugin, whose packages had 9 known moderate vulnerabilities when checked.

**Cost:** signed-in pages show a short "Opening" message first. TanStack server functions can't be used. Addresses such as `/claims/123` will need one rewrite rule in slice 2.
