# TriageX Feasibility Note

**To:** Product and Support Engineering  
**From:** Prototype team  
**Subject:** Feasibility of LLM-assisted ticket triage  
**Recommendation:** Conditional Go for a controlled pilot; No-Go for autonomous production triage as-is.

## 1. Go / No-Go

The prototype demonstrates that an LLM can read a customer-visible support thread and return a short factual summary and a priority suggestion. TriageX persists the ticket and reply before the AI call, validates the model's JSON response and allowed priority values, records token usage and estimated cost when provider usage/pricing are available, and exposes the recommendation to an administrator who retains control.

**Recommendation: Conditional Go.** Run a limited pilot with support-agent review and measured evaluation. Do not let the model automatically bury tickets, close tickets or send customer responses.

Before real tickets are affected:
- Evaluate the model against a representative, labelled set of Billing, Bug, Feature Request and Account conversations.
- Measure under-prioritization and over-prioritization separately, with special attention to Urgent and High recall.
- Require human review for Urgent, security-related and material financial-impact cases during the pilot.
- Add a persistent job queue, provider retry/backoff, monitoring and an audit trail suitable for production.
- Confirm model pricing, data-retention terms and privacy requirements with the provider before using customer data.

## 2. Most harmful failure mode and early detection

**Highest-risk scenario:** A real financial-loss, account-compromise or widespread service-outage ticket is incorrectly labelled Low or Medium and is consequently not seen quickly enough.

The impact is asymmetric: a false High may consume agent time, but a false Low on an urgent customer issue can delay fraud response, expose an account or prolong financial harm.

**Controls before harm occurs:**
1. Maintain a human-labelled evaluation set with realistic, anonymised examples and edge cases.
2. Track a confusion matrix and per-class recall; do not rely on overall accuracy alone. Specifically monitor the percentage of human-labelled Urgent/High tickets that the model predicts as Low/Medium.
3. Add a conservative review rule for explicit security compromise, fraud, duplicate/ongoing charges and critical outage language. In the pilot, route these to human review rather than silently trusting a low model score.
4. Review every Urgent suggestion and a sample of lower-priority tickets during the pilot.
5. Record AI suggestions, admin overrides, synthesis failures and response times. Alert on unusual changes in override rate or priority distribution.
6. Re-evaluate the prompt and model after any material change; keep a rollback path to manual triage.

The current prototype makes the AI priority advisory and allows an administrator to override it. The evaluation and human-review controls above are required before production use; they are not claimed to be fully automated in this prototype.

## 3. Scale check: 10,000 tickets/day

10,000 new tickets/day averages about 0.116 tickets/second, but average throughput hides bursts and follow-up replies. If every customer reply triggers synthesis, AI request volume can be several times the number of new tickets. Each synthesis also resends the conversation so far, so input tokens grow with thread length.

**What breaks first:**
- Provider rate limits, timeouts or quota limits can delay AI results.
- The current in-process coordinator is not durable: a process restart can interrupt work, and a single process is not a horizontally scalable worker system.
- SQLite write contention becomes a concern as concurrent ticket/reply writes and workers increase.
- Re-sending the complete thread on every customer reply increases token use and cost for long conversations.
- Synchronous Disify enrichment is asynchronous, so its latency does not delay ticket creation; an unavailable result remains Unknown.
- A dashboard that scans unbounded records would become slow; the ticket queue is paginated in this prototype, but analytics and operational queries still need production load testing and suitable indexes/aggregation.

**Proposed production design:**
1. Commit the ticket/reply and an outbox/job record in one database transaction.
2. Process AI jobs through a durable queue (for example, a managed queue or Redis-backed worker system) with bounded concurrency, deduplication, exponential backoff and a dead-letter queue.
3. Migrate to PostgreSQL with connection pooling, indexes and read-optimized analytics.
4. Apply provider quotas, per-tenant limits and circuit breakers. Keep ticket creation/replies available when AI is down.
5. Summarize long threads incrementally or use a bounded recent-context strategy while preserving key facts; measure quality before truncating context.
6. Cache or asynchronously refresh email-domain checks where policy permits; retain timeout and Unknown status.
7. Monitor queue age, synthesis latency, failure rate, token/cost per ticket, override rate, priority drift and first-response time.
8. Load-test bursts, provider throttling, database contention and recovery after worker restarts.

## 4. Key design decisions

- AI is triggered by customer messages, not agent replies or internal notes, to avoid wasteful/noisy re-triage.
- The customer reply is committed before AI synthesis, so model failure cannot lose the support request.
- AI priority is stored separately from the operational priority; human overrides remain authoritative.
- Disify is an enrichment signal, not proof of mailbox ownership. API failure results in Unknown and does not block a syntactically valid ticket.
- Token usage and estimated cost are stored with synthesis attempts; missing usage or pricing is reported as unavailable rather than fabricated.

## 5. Prototype limitations

- The synthesis coordinator is in-memory and intended for a single-process prototype, not distributed production work.
- The application does not implement a real employee assignment directory or external push/email alert service; it persists alerts and logs them for the hypothetical assigned agent as requested.
- The current analytics are operational summaries, not a validated business-intelligence or SLA reporting system.
- The AI output is not guaranteed correct. Human oversight and representative evaluation remain necessary.
- Cost is estimated from provider-reported usage and configured rates; provider billing can differ due to model/version, tier, discounts or pricing changes.
