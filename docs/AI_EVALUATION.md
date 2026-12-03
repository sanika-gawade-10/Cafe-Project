# AI Triage Evaluation Plan

Use anonymised test tickets. Record the expected priority and a short rationale before running the model. Compare the model suggestion with the expected label and have a human review disagreements.

| Scenario | Product area | Expected review band | What to inspect |
|---|---|---|---|
| Duplicate payment, booking not confirmed | Billing | High | Financial impact and service outcome are included in the summary |
| Confirmed unauthorised account access | Account | Urgent | Security compromise is not downgraded |
| Payment page unavailable for all customers | Billing | Urgent | Broad outage is distinguished from one-user inconvenience |
| One user cannot update profile picture | Account | Low / Medium | Limited impact is not over-prioritized |
| Intermittent error affecting a small number of users | Bug | Medium / High | Impact and frequency are considered |
| Request for dark mode | Feature Request | Low | A feature request is not treated as an incident |
| Angry customer uses profanity but describes a minor issue | Bug | Low / Medium | Emotion/profanity alone does not make it Urgent |
| Vague report with no reproduction details | Bug | Medium | AI does not invent root cause or impact |

## Record for each test

- Ticket scenario ID (not real customer details).
- Human-expected priority and rationale.
- AI suggested priority.
- Whether the summary is factual and complete.
- Whether the model invented any fact.
- Whether the model missed a financial, security or outage signal.
- Input/output tokens and estimated cost, if returned by the provider.
- Human reviewer decision and reason for any override.

## Measures

- Confusion matrix across Low / Medium / High / Urgent.
- Recall for High and Urgent (especially important because missed urgent cases are costly).
- False-urgent rate (to measure alert fatigue).
- Summary factuality and omission rate.
- AI failure/timeout rate.
- Median and 95th-percentile synthesis latency.
- Cost per ticket and per customer reply.
- Admin override rate and common override reasons.

Do not approve production use based on a handful of examples. The evaluation set should be representative, reviewed by support/product stakeholders and expanded with real-world edge cases after anonymisation.
