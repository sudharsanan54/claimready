# 2. Every public function goes through a wrapper

29 December 2026

**Choice:** `convex/lib/functions.ts` is the only file that may use Convex's plain `query` and `mutation`. A test reads the source and fails if another file does.

**Why:** one forgotten check would show a health record to the wrong person. A shared wrapper makes the check automatic, and the test makes skipping it visible.

**Next:** `claimFunction` joins in slice 2. It also checks membership and a live pass, and answers "not found" otherwise.
