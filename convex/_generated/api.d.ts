/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as claims from "../claims.js";
import type * as crons from "../crons.js";
import type * as files from "../files.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_checklist from "../lib/checklist.js";
import type * as lib_fileKind from "../lib/fileKind.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_newClaim from "../lib/newClaim.js";
import type * as papers from "../papers.js";
import type * as passes from "../passes.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  claims: typeof claims;
  crons: typeof crons;
  files: typeof files;
  "lib/access": typeof lib_access;
  "lib/checklist": typeof lib_checklist;
  "lib/fileKind": typeof lib_fileKind;
  "lib/functions": typeof lib_functions;
  "lib/newClaim": typeof lib_newClaim;
  papers: typeof papers;
  passes: typeof passes;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
};
