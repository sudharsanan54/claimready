# 5. Files travel through our own functions, never by link

31 December 2026

**Choice:** a file is sent and opened by calling a Convex function, `files.add` or `files.view`, which carries the bytes. The design planned a web address (an HTTP action) that checks access. This does the same checks with less to get wrong.

**Why:** Convex file links open for anyone who has them. With a function there is no address to share, cache or leak, the same `claimAction` checks apply as everywhere else, and no cross-site rules or extra sign-in handling are needed. Convex allows 16 MiB per call and our limit is 5 MB.

**How a file is checked**

- The server decides what it is from its first bytes: PDF, JPG or PNG. The name and the browser's claim are ignored
- Opening one writes a line in the history before the bytes are handed over
- Photos are redrawn in the browser before sending, which removes location and device details. A PDF is sent as it is
- A photo opens inside the page from memory. A PDF is saved instead, because browsers run PDFs in their own viewer, outside our content policy
- A file that was stored but never reached a claim is removed by a daily job

**Limits:** there is no progress bar. Someone who skips our page and calls the function directly could send a photo that still has its location, but only into a claim they may add to.
