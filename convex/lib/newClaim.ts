// Checks for the "new claim" form. Used by the form and again by the server.
export type NewClaim = {
  nickname: string
  type: 'cashless' | 'paid' | 'accident'
  hospital: string
  insurer: string
  admittedOn: string
  dischargedOn: string | null
  daysToSend: number | null
}
export type Problems = Partial<Record<keyof NewClaim, string>>

export function isRealDay(text: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(text)) return false
  const day = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(+day) && day.toISOString().startsWith(text)
}

/** Today's date in India, whatever clock the device or server uses. */
export function todayInIndia(now: number) {
  return new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function checkNewClaim(claim: NewClaim, now: number): Problems {
  const problems: Problems = {}
  const text = (key: 'nickname' | 'hospital' | 'insurer', max: number) => {
    const length = claim[key].trim().length
    if (length === 0) problems[key] = 'Fill this in.'
    else if (length > max) problems[key] = `Use ${max} letters or fewer.`
  }
  text('nickname', 40)
  text('hospital', 100)
  text('insurer', 100)

  const today = todayInIndia(now)
  if (!isRealDay(claim.admittedOn))
    problems.admittedOn = 'Choose the day they went into hospital.'
  else if (claim.type !== 'cashless' && claim.admittedOn > today)
    problems.admittedOn = 'This day is in the future. Check the date.'

  if (claim.dischargedOn !== null) {
    if (!isRealDay(claim.dischargedOn))
      problems.dischargedOn = 'Choose a real date, or leave it empty.'
    else if (claim.dischargedOn < claim.admittedOn)
      problems.dischargedOn = 'This is before the day they went in.'
    else if (claim.dischargedOn > today)
      problems.dischargedOn =
        'This day is in the future. Leave it empty until they are home.'
  }

  const days = claim.daysToSend
  if (days !== null && !(Number.isInteger(days) && days >= 1 && days <= 365))
    problems.daysToSend = 'Use a whole number from 1 to 365, or leave it empty.'
  return problems
}
