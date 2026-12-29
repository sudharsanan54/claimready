import {
  useOauth,
  useSignInWithGoogle,
} from '@convex-dev/auth/methods/google/react'
import { ConvexAuthProvider, useAuthActions } from '@convex-dev/auth/react'
import {
  ConvexReactClient,
  useConvexAuth,
  useConvexConnectionState,
  useQuery,
} from 'convex/react'
import { useState } from 'react'
import { api } from '../../convex/_generated/api'
import { Sign } from './Sign'

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL)

export function Account() {
  return (
    <ConvexAuthProvider
      client={convex}
      api={{
        refreshSession: api.auth.refreshSession,
        signOut: api.auth.signOut,
        isAuthenticated: api.auth.isAuthenticated,
      }}
    >
      <main id="main" className="wrap page">
        <Connection />
        <Screen />
      </main>
    </ConvexAuthProvider>
  )
}

function Connection() {
  const { isWebSocketConnected, connectionRetries } = useConvexConnectionState()
  if (isWebSocketConnected || connectionRetries === 0) return null
  return (
    <p className="problem" role="alert">
      We can’t reach ClaimReady right now. Check your signal. We’ll keep trying.
    </p>
  )
}

function Screen() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  if (isLoading) return <p role="status">Opening your claims…</p>
  return isAuthenticated ? <SignedIn /> : <SignedOut />
}

function SignedOut() {
  const { signIn } = useSignInWithGoogle(api.auth)
  const { flowError } = useOauth()
  const [state, setState] = useState<'ready' | 'leaving' | 'failed'>('ready')

  async function start() {
    setState('leaving')
    const result = await signIn()
    if (result.status !== 'redirect') setState('failed')
  }

  const problem =
    state === 'failed'
      ? 'We couldn’t open Google’s sign-in page. Please try again.'
      : state === 'ready' && flowError
        ? flowMessage(flowError)
        : null

  return (
    <>
      <Sign title="Sign in to see your claims">
        <p>We use Google, so there is no new password to remember.</p>
      </Sign>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <button className="btn" onClick={start} disabled={state === 'leaving'}>
        {state === 'leaving' ? 'Opening Google…' : 'Continue with Google'}
      </button>
      <p className="lead">
        Google tells us your name and email address. We don’t tell Google
        anything about your claims.
      </p>
    </>
  )
}

function flowMessage(
  problem: NonNullable<ReturnType<typeof useOauth>['flowError']>,
) {
  switch (problem.error) {
    case 'ACCESS_DENIED':
      return 'You stopped the sign-in. Nothing was shared. Try again when you’re ready.'
    case 'EXPIRED':
      return 'That took too long, so the sign-in ended. Please try again.'
    case 'INVALID_FLOW':
      return 'This sign-in was started somewhere else. Please start again here.'
    case 'OTHER_ERROR':
      return 'Sign-in didn’t work. Please try again.'
    default:
      problem satisfies never
      return 'Sign-in didn’t work. Please try again.'
  }
}

function SignedIn() {
  const me = useQuery(api.users.me)
  const { signOut } = useAuthActions()
  if (!me) return <p role="status">Opening your claims…</p>
  return (
    <>
      <Sign title="You’re signed in">
        <p>
          There are no claims yet. Adding one is the next part we’re building.
        </p>
      </Sign>
      <button className="btn quiet" onClick={() => void signOut()}>
        Sign out
      </button>
    </>
  )
}
