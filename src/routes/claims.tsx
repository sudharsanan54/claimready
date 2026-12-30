import { createFileRoute, Outlet } from '@tanstack/react-router'
import { Account } from '../app/Account'

// Everything under /claims needs a signed-in person.
export const Route = createFileRoute('/claims')({
  // Signed-in screens run only in the browser.
  ssr: false,
  head: () => ({ meta: [{ title: 'Your claims | ClaimReady' }] }),
  pendingComponent: () => (
    <main id="main" className="wrap page">
      <p role="status">Opening your claims…</p>
    </main>
  ),
  component: () => (
    <Account>
      <Outlet />
    </Account>
  ),
})
