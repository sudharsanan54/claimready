# 2. Every public function goes through a wrapper

29 December 2026

**Choice:** `convex/lib/functions.ts` is the only file that may use Convex's plain `query` and `mutation`. A test reads the source and fails if another file does.

**Why:** one forgotten check would show a health record to the wrong person. A shared wrapper makes the check automatic, and the test makes skipping it visible.

**For one claim:** `claimQuery` and `claimMutation` also check membership and a live pass, and answer "not found" otherwise. A second test lists every such function and checks it for each role, a stranger, someone removed, someone signed out and someone who skipped the opening step.

**A pass and staying on the page:** the page renews the pass with `claims.keepOpen`, only while someone is using it, so an unattended screen closes. `keepOpen` needs a live pass, so it can never bring back a closed claim. Only a person pressing "Open it again" can, and that adds a line.
