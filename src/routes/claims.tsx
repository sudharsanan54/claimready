import { createFileRoute } from '@tanstack/react-router'
import { Account } from '../app/Account'

export const Route = createFileRoute('/claims')({
  // Signed-in screens run only in the browser.
  ssr: false,
  head: () => ({ meta: [{ title: 'Your claims | ClaimReady' }] }),
  pendingComponent: () => (
    <main id="main" className="wrap page">
      <p role="status">Opening your claims…</p>
    </main>
  ),
  component: Account,
})
