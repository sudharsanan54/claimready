import { createFileRoute, Link } from '@tanstack/react-router'
import { Sign } from '../app/Sign'

const description =
  'See which health insurance claim papers are missing and which hospital counter has them, before the insurer asks.'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'ClaimReady: find missing claim papers first' },
      { name: 'description', content: description },
    ],
  }),
  component: Home,
})

function Home() {
  return (
    <main id="main" className="wrap home">
      <Sign title="Find the missing papers before the insurer does">
        <p>
          For patients in India, the family member doing the paperwork, and the
          hospital insurance desk.
        </p>
      </Sign>
      <ol className="route">
        <li className="stop">
          <h2>Know what to ask for</h2>
          <p>
            A list for your kind of claim, grouped by ward, billing counter and
            pharmacy, with the words to say at each.
          </p>
        </li>
        <li className="stop">
          <h2>Know how long you have</h2>
          <p>
            Dates worked out from your own policy, with reminders that never
            mention health.
          </p>
        </li>
        <li className="stop">
          <h2>Know what to do if they say no</h2>
          <p>
            A letter you can check word by word, and where to go after the
            insurer.
          </p>
        </li>
        <li className="stop now">
          <span className="here">You are here</span>
          <h2>Being built</h2>
          <p>
            Sign-in works today. Claims, papers and letters are being added one
            at a time.
          </p>
          <Link to="/claims" className="btn">
            Sign in
          </Link>
        </li>
      </ol>
    </main>
  )
}
