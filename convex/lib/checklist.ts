// The usual papers. Typical, not official: the insurer's own list always wins.
// Give a changed list a new version. Claims keep the list they started with.
export const checklist = {
  version: '2026-12-31',
  sources: [
    {
      name: 'IRDAI, How to make a health claim',
      url: 'https://policyholder.gov.in/how-to-make-a-claim-health',
    },
    {
      name: 'New India Assurance claim form',
      url: 'https://newindia.co.in/assets/docs/know-more/health/Claim_Form.pdf',
    },
  ],
}

// In the order a person would visit them.
export const places = [
  'home',
  'insuranceDesk',
  'ward',
  'billing',
  'pharmacy',
  'laboratory',
  'police',
  'elsewhere',
] as const
export type Place = (typeof places)[number]
type ClaimType = 'paid' | 'cashless' | 'accident'

type Item = {
  key: string
  place: Place
  title: string
  why: string
  say: string | null
  types: ClaimType[]
}

export const items: Item[] = [
  {
    key: 'form',
    place: 'home',
    title: 'Claim form, signed',
    why: 'From the insurer’s website or the insurance desk. You fill in Part A, and the hospital fills in Part B.',
    say: null,
    types: ['paid', 'accident'],
  },
  {
    key: 'id',
    place: 'home',
    title: 'Photo ID and policy card',
    why: 'A clear photo of both sides is enough to start.',
    say: null,
    types: ['paid', 'cashless', 'accident'],
  },
  {
    key: 'bank',
    place: 'home',
    title: 'Cancelled cheque or passbook page',
    why: 'So the money reaches the right account.',
    say: null,
    types: ['paid', 'accident'],
  },
  {
    key: 'preauth',
    place: 'insuranceDesk',
    title: 'Pre-authorisation form',
    why: 'The hospital sends this to the insurer to ask for cashless treatment.',
    say: 'Has the pre-authorisation form been sent, and may I have a copy with the time on it?',
    types: ['cashless'],
  },
  {
    key: 'discharge',
    place: 'ward',
    title: 'Discharge summary, signed and stamped',
    why: 'It says why treatment was needed and what was done.',
    say: 'May I have the signed discharge summary? Please check that the admission and discharge dates are on it.',
    types: ['paid', 'cashless', 'accident'],
  },
  {
    key: 'operation',
    place: 'ward',
    title: 'Operation notes',
    why: 'Only if there was an operation. If not, mark this as not needed.',
    say: 'May I have a copy of the operation notes for the insurance claim?',
    types: ['paid', 'accident'],
  },
  {
    key: 'bill',
    place: 'billing',
    title: 'Final bill with every charge listed',
    why: 'A bill with only one total often leads to questions later.',
    say: 'I need the final bill for an insurance claim. Please print the version that lists every charge, with the bill number and hospital stamp.',
    types: ['paid', 'accident'],
  },
  {
    key: 'receipts',
    place: 'billing',
    title: 'Payment receipts',
    why: 'One for each payment, including the deposit.',
    say: 'May I have a receipt for every payment, including the deposit we paid on admission?',
    types: ['paid', 'accident'],
  },
  {
    key: 'medicines',
    place: 'pharmacy',
    title: 'Medicine bills with prescriptions',
    why: 'Each bill needs the prescription it belongs to.',
    say: 'Please reprint the medicine bills for this admission with the patient’s name on each.',
    types: ['paid', 'accident'],
  },
  {
    key: 'tests',
    place: 'laboratory',
    title: 'Test reports and scans',
    why: 'The reports, and the doctor’s note asking for each test. Bills alone are not enough.',
    say: 'May I have the reports for every test done during this admission?',
    types: ['paid', 'cashless', 'accident'],
  },
  {
    key: 'police',
    place: 'police',
    title: 'Police report or accident record',
    why: 'Usually needed after a road accident or injury. The hospital may have a copy.',
    say: 'I need a copy of the accident report for a health insurance claim.',
    types: ['accident'],
  },
]
