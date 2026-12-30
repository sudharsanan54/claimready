import { useAuthActions } from '@convex-dev/auth/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { Sign } from '../app/Sign'
import { roleWords, stateWords } from '../app/words'

export const Route = createFileRoute('/claims/')({ component: ClaimList })

function ClaimList() {
  const claims = useQuery(api.claims.list)
  const { signOut } = useAuthActions()
  if (!claims) return <p role="status">Opening your claims…</p>

  return (
    <>
      {claims.length === 0 ? (
        <Sign title="Next: add your first claim">
          <p>
            You need the hospital’s name, the insurer’s name and the dates. It
            takes about two minutes.
          </p>
        </Sign>
      ) : (
        <>
          <h1>Your claims</h1>
          <ul className="files">
            {claims.map((claim) => (
              <li key={claim.id}>
                <Link to="/claims/$claimId" params={{ claimId: claim.id }}>
                  <b>{claim.nickname}</b>
                  <span>
                    {stateWords[claim.state]}
                    {claim.role !== 'owner' &&
                      `. Shared with you as ${roleWords[claim.role].toLowerCase()}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="row">
        <Link to="/claims/new" className="btn">
          Add a claim
        </Link>
        <button className="btn quiet" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </>
  )
}
