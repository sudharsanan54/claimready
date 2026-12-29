# ClaimReady: design

29 December 2026. Status: **approved by the owner on 29 December 2026**, with the two changes listed in section 12.

Look and feel: open `preview/claimready-preview.html`. It uses invented people, hospitals and insurers. Four screens work: Next step, Papers, Appeal, Who can see. Switch to Kamala's claim to see the Appeal tab.

## 1. Purpose

**For:** patients, the family member who does the paperwork, and the hospital insurance desk.

**Job:** answer three questions. What is the next step? Which papers are missing, and who has them? What can I do if they say no?

**Success:** a tired family member finds out what to ask for, and from which counter, without reading a guide.

**Not in version 1:** sending claims to insurers, connecting to the claims exchange, reading documents with AI, buying policies, medical or legal advice, real patients.

**Would be a failure even if it worked:** showing a health record to the wrong person, promising that a claim will be paid, or making a worried person feel blamed.

## 2. Look and feel

The idea is **finding your way in a hospital**: the painted line on the floor, the signs, and the paper file you carry between counters.

- **The floor line** is the signature. It starts at the sign and leads to "You are here". It is solid behind you and broken ahead
- **The sign** always says one next step, in large plain words
- **The file** holds everything, with tabs for Next step, Papers, Appeal and Who can see
- **Papers are grouped by place** (ward, billing counter, pharmacy), with the exact words to say at each one
- **Colour:** aubergine signs, a marigold line, a manila file on pale terrazzo grey. No crosses, heartbeats, stethoscopes or hospital blue. Status always has words
- **Type:** Overpass, a free typeface based on road-sign lettering. It has no Tamil, so Noto Sans Tamil is added later
- **Motion:** the "You are here" marker travels down the line once. It is still if the device asks for reduced motion
- **Language:** English first, then Tamil, with plain words tested on someone outside healthcare

## 3. Screens

| Screen | What it does |
| --- | --- |
| **Next step** | The sign, the floor line, and days left |
| **Papers** | Checklist by claim type and place, what to say, uploads |
| **Messages from the insurer** | Queries and answers, each with its own deadline |
| **Appeal** | Reason in plain words, letter from a template, later dates |
| **Who can see** | People, access end dates, view history, download, delete |
| **New claim** | Claim type, dates, policy limits, or a FHIR file import |
| **Hospital desk** | Claims shared with the desk, missing papers, longest waits |
| **Review** | A reviewer's comments on one claim, for a limited time |
| **Settings** | Language, reminders, consent, account deletion |
| **Public** | Home, claim guides, refusal reasons explained, privacy |

**Charts**, on the hospital desk and only from claims shared with it: claim progress, refusal reasons, and days spent at each stage. Groups smaller than five are hidden.

Every screen has loading, empty, error and offline states. A paper list already open stays readable without a signal, because hospital basements often have none. It is held in memory only, never saved on the device.

## 4. Roles

Access is given **per claim**. Being "a hospital desk" or "a reviewer" opens nothing by itself.

| Action | Patient (owner) | Family helper | Hospital desk | Reviewer |
| --- | --- | --- | --- | --- |
| See claim progress and checklist | Yes | Yes | Yes | Yes |
| See papers | All | All, or chosen ones | Only those it added or was shown | Only those shown |
| Add papers | Yes | Yes | Yes | No |
| Draft an appeal | Yes | Yes | No | Comment only |
| Approve an appeal | Yes | If the patient allows it | No | No |
| Invite or remove people | Yes | No | No | No |
| See the view history | Yes | No | Own views | Own views |
| Download everything | Yes | If allowed | No | No |
| Delete the claim | Yes | No | No | No |

- The patient copies an invitation link and sends it themselves, because email can only reach the owner until there is a domain
- Invitations work once, end after 48 hours, and must be accepted by the named Google account
- Desk access ends 30 days after the claim closes. Reviewer access ends after 7 days unless extended
- A patient who cannot use the app can name a helper as manager. In a real service this needs identity and consent checks, so version 1 shows it only with invented people

## 5. Business rules

**Checklist**
- Claim types: cashless, paid by the family, and accident. Each has a dated, versioned list with its source
- A paper is needed, ready, not needed (with a reason), or rejected
- "Ready" means present. It never means the insurer will accept it
- The insurer's own list always wins, and extra papers can be added

**Dates**
- The patient's time limit comes from **their policy**. The app asks for it and never assumes 30 days
- Hour limits use exact times. Day limits use India dates and count from the day after the event
- A month ends on the same date next month, or the last day of a shorter month: 31 January becomes 28 February
- For the Ombudsman, the app shows the earliest day to go, and a cautious last day counted from the **first** refusal. The legal date may be later
- Reminders at 7, 3 and 1 days contain no health details: "A claim needs you"

**Appeals**
- Letters come from fixed templates for each reason: waiting period, stay not necessary, older illness not declared, papers missing
- Unfilled parts are highlighted and block copying
- Any change clears the "I have read this and it is true" tick
- AI drafting is off. It would add a cost and send health text to another company, so it needs a separate decision

**Claim states:** collecting, sent, question from insurer, approved, part paid, paid, refused, appealed, with Ombudsman, closed.

### Facts behind these rules

I could not open the official documents from here. "Confirmed" means several sources agree. All must be read in the original before launch.

| Rule | Status |
| --- | --- |
| Cashless: decision within 1 hour, final approval within 3 hours of the discharge request ([ThePrint](https://theprint.in/economy/cashless-claims-within-an-hour-and-discharge-from-hospital-in-3-hours-says-irdais-master-circular/2107998), [WTW](https://www.wtwco.com/en-in/insights/2024/06/irdai-new-norms-enhancements-in-cashless-facilities-and-claim-settlements)) | Confirmed |
| When the 1-hour clock starts. Press reports quote "receipt of request" ([ThePrint](https://theprint.in/economy/irdai-directs-health-insurers-to-decide-on-cashless-authorisation-in-1-hour/2107048)). One article says only after complete papers arrive ([source list](https://theinsurancebar.com/blog/health-insurance-claim-settlement-time-irdai/)) | To confirm |
| Other claims: settled within 15 days of submission ([2024 circular copy](https://taxguru.in/wp-content/uploads/2024/09/IRDAI-Strengthens-measures-to-empower-the-Policyholders.pdf), [summary](https://elpee.co.in/irdai-master-circular-on-protection-of-policyholders-interest-2024/)). Some 2026 guides still say 30 | Confirmed by summaries; check original |
| Refusal needs approval by a review committee ([summary](https://nyvo.in/health-insurance/irdai-master-circular-2024)) | Likely; to confirm, so not used in letters |
| Insurer must give specific reasons ([Insurance Business](https://www.insurancebusinessmag.com/asia/news/life-insurance/irdai-cannot-explain-why-health-insurance-claims-go-unpaid-583814.aspx)) | Likely; exact wording to confirm |
| Claims not refused only for missing papers or late notice ([summary](https://nyvo.in/health-insurance/irdai-master-circular-2024)) | To confirm, so not used in letters |
| After 60 months, non-disclosure cannot be used except for fraud (same summaries) | To confirm, so not used in letters |
| Complain to the insurer first, then Bima Bharosa ([IRDAI consumer site](https://policyholder.gov.in/consumer-complaints)) | Confirmed |
| Insurer's complaint time limit: 14 days in one summary, 30 in another | **Sources conflict.** Not shown as a rule |
| Ombudsman: after refusal or one month of silence ([Rule 14](https://indiankanoon.org/doc/137638811/), [IRDAI FAQ](https://irdai.gov.in/documents/37343/379608/FAQ%E2%80%99s+on+Insurance+Ombudsman+Rules+2017.pdf/37bc4077-6906-91ad-fb49-6c0e733b3e0d?version=3.0&t=1640147675026)) | Confirmed |
| Ombudsman: apply within one year. Whether it runs from the first or second refusal | One year confirmed. The [rule text](https://future.indiankanoon.org/doc/137638811/), seen only as a search extract, appears to count from the rejection of the written complaint. Start to confirm |
| Ombudsman limit is ₹50 lakh ([BW Businessworld](https://businessworld.in/article/insurance-ombudsman-now-accepts-claim-complaints-upto-rs-50-lakh-500223)) | Confirmed |
| Usual papers ([Policybazaar](https://www.policybazaar.com/health-insurance/individual-health-insurance/articles/documents-required-for-health-insurance), [New India claim form](https://newindia.co.in/assets/docs/know-more/health/Claim_Form.pdf)) | Confirmed as typical; varies by insurer |
| All network hospitals cashless from October 2026 ([one source](https://www.oquilia.com/news/irdai-100-percent-cashless-mandate-2026)) | Unconfirmed; not used |

## 6. Approaches

| | A. Reactive app with an "opening" step | B. Ordinary Convex queries | C. Separate server for health data |
| --- | --- | --- | --- |
| **Shape** | Opening a claim writes the history entry first, then unlocks live data for a short time | Pages read data directly and report views afterwards | A second service controls access |
| **For** | No normal read without a log entry, and live updates still work | Simplest | Strongest separation |
| **Against** | One extra step when opening | A failed or skipped report leaves no trace | Another host to run, and loses Convex's strengths |

**Chosen: A.** My call, because logging every view is the main promise.

## 7. How it is built

```text
Browser
  |-- Netlify: TanStack Start (public pages pre-built, app pages in the browser)
  '-- Convex: queries, mutations, scheduled jobs, private files
        |-- Google sign-in through Convex Auth
        |-- Resend (reminders with no health details)
        |-- Sentry (errors with all health fields removed)
        '-- TrustDesk (consent given or withdrawn, nothing else)

GitHub Actions: checks, Convex deployment, batched Netlify releases
```

- **Versions checked today:** TanStack Start 1.170, Convex 1.52, Convex Auth 2.1. Start [1.0 became stable](https://tanstack.com/blog/tanstack-start-1-0) in October 2026
- **Sign-in limit:** the Convex Auth guide supports browser apps and Next.js server pages, not TanStack Start server pages. So signed-in screens run only in the browser, and the Netlify server never handles health data. This is also safer
- **Google sign-in** is a built-in Convex Auth method. It needs a Google client that you create

### Opening a record

1. The browser calls `openClaim`. It checks membership and expiry, writes the view entry, and creates a 10-minute pass, all in one transaction
2. Every claim query checks the signed-in user, current membership **and** a live pass. Without all three it answers "not found"
3. A scheduled job deletes the pass. The page renews it while in use, without adding a new line each time
4. Removing a person deletes their passes, so their open screen empties at once

Lists show only a nickname and status, never a diagnosis. Every public function goes through one of three wrappers (`publicFunction`, `userFunction`, `claimFunction`); a check in CI fails if one does not. The user's identity always comes from the session, never from a value sent by the browser.

**Honest limit:** someone with the Convex dashboard password can see data without a line in the app's history. That is one reason the hosted version holds invented patients only.

### Files

- PDF, JPG and PNG up to 5 MB, 25 per claim, checked by their real content after upload
- **Convex file links are open to anyone who has the link**, so the app never gives them out. Files go through a Convex HTTP action that checks access, writes the view entry, and forbids caching
- Files download or show in a locked-down viewer. Phone photos lose their location data before upload
- Unfinished uploads are removed after a day

### FHIR R4

| Our record | FHIR resource |
| --- | --- |
| Patient, helper | `Patient`, `RelatedPerson` |
| Hospital and insurer | `Organization` |
| Policy | `Coverage` |
| Hospital stay, illness, operation | `Encounter`, `Condition`, `Procedure` |
| Claim and its papers | `Claim`, `DocumentReference`, `Binary` |
| Insurer's answer | `ClaimResponse` |
| Bills | `Invoice` |
| Questions from the insurer | `CommunicationRequest`, `Communication` |
| Who looked | `AuditEvent` (export only) |

- **Export:** a `collection` Bundle plus the original files in a ZIP. Views are logged
- **Import:** JSON up to 5 MB. It is checked, shown as a preview, then saved. Unknown items are listed, never silently dropped. References to outside addresses are never followed
- **India profiles:** the national guide [v6.5.0](https://www.nrces.in/ndhm/fhir/r4/hcx-profile.html) defines `ClaimBundle`, `ClaimResponseBundle`, `CoverageEligibilityRequestBundle`, `CoverageEligibilityResponseBundle` and `InsurancePlanBundle` for the claims exchange. A v7.0.0 preview exists. Version 1 validates against base R4 and tests against `ClaimBundle`
- We say "FHIR R4 export", and never "approved for the claims exchange". Joining it needs registration and testing that this project does not do

### Main tables

| Table | Notes |
| --- | --- |
| `users` | App settings only. Google details stay inside Convex Auth |
| `claims` | Type, dates, state, policy time limit |
| `claimMembers`, `invites` | Role, allowed papers, end date |
| `openPasses` | Short-lived, by user and claim |
| `papers`, `paperVersions` | Status, who added it, private file ID |
| `insurerMessages`, `deadlines` | Rule version used is stored with each date |
| `appeals` | Template version, text, who approved it and when |
| `viewLog` | Add-only: who, what, when |
| `checklists`, `rules` | Dated, with source and status |
| `consents`, `outbox`, `deletions` | |

Every lookup uses an index beginning with the claim or user. Long lists load in pages.

### Real deletion

1. The patient types the name shown on the claim. Access stops for everyone at once
2. A job removes files, papers, letters, passes, invitations and views in small batches, and resumes if interrupted
3. A final check looks for leftovers. Only then does the page say "Deleted"
4. What remains: a random reference, the date and "completed". No name or health detail
5. Convex keeps [manual backups for 7 days](https://docs.convex.dev/database/backup-restore). Backups are taken only before risky releases, exclude files, and the page explains this. A restore replays the deletion list first

There is no undo period, because the patient was told it is final. They are offered a download first.

### Free limits

| Limit | Plan |
| --- | --- |
| Convex Free: 1 million calls and 1 GB database traffic a month, 0.5 GB data, 1 GB files, 1 GB file downloads a month ([limits](https://docs.convex.dev/production/state/limits)) | Small sample files, no polling, a warning at 70% |
| Convex Free has no scheduled backups | Sample data can be rebuilt by a script. Test restore from a manual backup |
| Netlify Free: 300 credits, 15 per production deploy, **shared with Export Passport** ([pricing](https://www.netlify.com/pricing/)) | Production branch updated by hand, at most 8 releases a month (120 credits). Previews are free. Backend-only changes go to Convex without a Netlify deploy |

The backend is deployed first and must keep working with the previous site version.

## 8. Security

| Threat | Protection |
| --- | --- |
| Guessing another claim's address | Membership check on every function, "not found" answers, tests for each role |
| A shared file link | No raw links. Every file request is checked |
| Viewing without a trace | Open step, passes, and a test that reads without a pass fail |
| Helper kept after a family dispute | One-tap removal that acts at once, end dates, visible history |
| Pressure to share a phone | "Hide this claim" from the list. History stays accurate |
| Harmful upload or FHIR file | Type and size limits, content check, no outside links followed |
| Script injection in letters or names | Text shown as text only, strict content policy |
| Health data in logs, email or analytics | Allowed-field list. No session recording or analytics on signed-in pages |
| Fake message to TrustDesk or back | Signature, expiry and duplicate check |
| Real patient data entered in the demo | Clear warning on every upload, sample files offered, demo wiped daily |

TrustDesk receives only a random subject reference, purpose, yes or no, time and policy version. It is told "consent for file sharing", never that a person has a health claim of a certain kind. The site name itself hints at a claim, so the reference cannot be matched to a user outside ClaimReady.

## 9. Quality

- **Dates:** unit tests, including month ends, leap years and midnight in India
- **Access:** every role on every function, removed members, expired passes and swapped IDs
- **Deletion:** interrupted halfway, resumed, then checked for leftovers
- **FHIR:** export then import gives the same claim; official validator runs in CI
- **Journeys:** create, collect, share, refuse, appeal, remove access, delete, on desktop and phone
- **Accessibility:** WCAG 2.2 AA checks, keyboard, screen reader, 200% zoom, 48-pixel targets, readable in poor light
- **Words:** short sentences, with a reading check by a person outside healthcare
- **Search:** public guides only. All signed-in pages are excluded

**Every pull request:** format, types, tests, access check, dependency, secret and code scans, preview. **Release:** backend deploy, checks, batched site deploy, live test, and the previous Netlify version ready to restore.

## 10. Build order

| Slice | Result you can see |
| --- | --- |
| 1. Foundation | Empty site on Netlify, Convex connected, Google sign-in proven, checks running |
| 2. Claims and access | Create a claim, open passes, roles, view history |
| 3. Papers | Checklists by place, private files, the floor line |
| 4. Sharing | Invitations, helper, desk and reviewer access, removal |
| 5. Dates | Deadlines, insurer messages, reminders |
| 6. Appeals | Templates, approval, Ombudsman dates |
| 7. FHIR | Import, export, validation |
| 8. Desk | Shared claim list and three charts |
| 9. Download and delete | ZIP, full deletion with proof |
| 10. Public pages | Home, guides, refusal reasons, Tamil |
| 11. Connection | Consent messages to TrustDesk |
| 12. Review and launch | Code, security and accessibility review, fixes, README |

## 11. Known limits

- Invented patients only. Real use would need legal advice, a paid plan with better backups and logs, dashboard access controls, and a data location decision
- Without a domain, reminder emails reach only you. Others appear in the app
- It cannot see an insurer's system. Status changes when someone updates it
- It finds missing papers, and does not judge whether a claim will succeed

## 12. Decisions approved by the owner

1. The hospital-signs look and the name "ClaimReady"
2. The hospital desk cannot see appeal letters
3. The patient alone can invite, remove and delete
4. No undo after deletion
5. The Ombudsman reminder uses the earlier, cautious date
6. No AI drafting in version 1
7. The repository is public

Changed at approval:

- Appeal letters no longer mention a claims review committee, because that rule is unconfirmed
- Patients share invitation links themselves
