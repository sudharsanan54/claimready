import { convexAuthProvider } from '@convex-dev/auth/server'
import type { AuthConfig } from 'convex/server'

// Without this file everyone looks signed out, and nothing reports an error.
export default { providers: [convexAuthProvider()] } satisfies AuthConfig
