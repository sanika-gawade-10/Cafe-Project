# TriageX — AI-assisted Ticket Triage & Support Workspace

TriageX is a full-stack customer-support prototype built for the Campus Placement Test (Technology, 2025). Visitors first see a public, single-page landing site with section navigation. Customers can register, verify their email, create support tickets and continue conversations. Support administrators can manage the queue, review AI-generated summaries and priority suggestions, receive customer-reply alerts, and monitor operational and AI-usage analytics.

The AI is an assistant to the support team. It does not send replies, close tickets or make final priority decisions on its own.

## 1. Company assignment coverage

| Company requirement | TriageX implementation |
|---|---|
| Ticket subject, customer email, product area and status | Stored in the SQLite `tickets` table |
| Product areas: Billing, Bug, Feature Request, Account | Validated dropdown and server-side allowlist |
| Open / Closed status, default Open | Database default and server-side creation |
| Priority: Low / Medium / High / Urgent | AI suggestion plus administrator-controlled operational priority |
| AI summary | Generated from the customer-visible conversation |
| Approximate synthesis cost | Calculated from provider-reported token usage and configured model rates |
| Reply table with ticket FK, sender, message and timestamp | SQLite `replies` table |
| Email format validation | Registration and ticket-creation server checks |
| Free disposable-email enrichment | Disify API, with `Normal`, `Suspicious`, `Invalid` or `Unknown` domain flag |
| Disify downtime must not block ticket creation | Timeout and graceful `Unknown` result; invalid format is rejected |
| Reply count and last activity | Updated for customer and public agent replies |
| Closed ticket reopens on customer reply | Implemented in the reply transaction |
| AI runs on customer replies, not agent replies/internal notes | Implemented; initial customer message also triggers the first synthesis |
| Agent notification with subject, snippet and updated priority | Persisted in `notifications`, shown in admin alerts and logged by backend |
| Go / no-go, failure modes, scale check | `docs/FEASIBILITY.md` and the included PowerPoint |

## 2. Features

### Customer workspace
- Registration with first, optional middle and last name.
- Country and city selectors, calling code and phone validation.
- Strong-password guidance and terms acceptance.
- Six-digit email verification OTP, two-minute expiry and resend cooldown.
- Shared login for customers and administrators.
- Forgot password and reset OTP.
- Password reuse protection for the current and four previous passwords.
- Create tickets in the four required product areas.
- View only the customer's own tickets and public conversation.
- Reply to tickets; a customer reply reopens a closed ticket.
- AI summaries, priority, internal notes and AI costs are not exposed to customers.

### Administrator workspace
- Overview cards and three focused charts based on actual SQLite records: priority distribution, ticket status and product-area breakdown.
- Total estimated AI spend, successful syntheses, failed attempts and token usage.
- Average first public agent-response time.
- Search and filter by subject/email, status, priority, product area, email-domain result and AI state.
- Paginated ticket queue (25 per page; API maximum 100).
- Full ticket conversation, including private internal notes.
- Public agent replies and private internal notes.
- Authors can edit or delete their own messages until the other side sends a later public reply.
- Deleted messages remain as timeline placeholders; abusive customer messages can be removed by an administrator with a required reason recorded in a moderation log.
- Close/reopen tickets.
- Review AI-suggested priority separately from the current operational priority.
- Override priority manually or restore the AI suggestion.
- View per-ticket latest and cumulative token/cost information.
- Retry failed synthesis without retrying already-completed synthesis.
- Customer-reply alerts with read/unread state.

### AI and reliability
- Groq OpenAI-compatible Chat Completions endpoint.
- Model configured as `openai/gpt-oss-20b` in the example environment.
- Strict JSON parsing and validation of summary and priority.
- Prompt includes explicit priority definitions and cautions against treating anger/profanity alone as Urgent.
- Customer message text is treated as untrusted data in the prompt.
- AI failure does not roll back a saved ticket or customer reply.
- Failed attempts are recorded in `ai_synthesis_runs`.
- Successful token usage and estimated cost are accumulated per ticket.
- Admin overrides are preserved when a later customer reply triggers a new AI synthesis.
- One in-process synthesis job per ticket coalesces replies that arrive while a synthesis is running.

## 3. Data model

| Table | Main purpose |
|---|---|
| `users` | Customer/admin identity, hashed password, role and verified-email state |
| `tickets` | Subject, customer email, product area, status, operational priority, AI suggestion, domain flag, reply count and last activity |
| `replies` | Ticket foreign key, Customer/Agent sender, message, timestamp and private-note flag |
| `otp_verifications` | Hashed one-time codes, purpose, expiry, resend time, attempt count and use time |
| `password_history` | Recent password hashes to prevent immediate password reuse |
| `notifications` | Persisted customer-reply alerts with snippet, effective priority and read state |
| `ai_synthesis_runs` | Success/failure history, token usage, estimated cost and suggested priority |

The main company-assignment entities are `tickets` and `replies`. The additional tables support account security, auditability and the administrator workspace.

## 4. Technology choices

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React + Vite | Component-based UI and fast local development |
| Routing | React Router | Separate customer and administrator pages |
| Backend | Node.js + Express | REST API and asynchronous provider calls |
| Database | SQLite + better-sqlite3 | Simple relational prototype with foreign keys and transactions |
| Authentication | JWT + bcryptjs | Signed sessions and password hashing |
| Email | Nodemailer + SMTP | OTP verification and password reset |
| Email enrichment | Disify | Public no-key core email/domain checks |
| LLM | Groq-compatible API | Real model synthesis with usage metadata |
| Charts | SVG and CSS | Responsive charts without adding a charting dependency |
| Tests | Node.js built-in test runner | Lightweight unit tests without extra test packages |

## 5. Project structure

```text
TriageX-Project/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── FEASIBILITY.md
│   └── AI_EVALUATION.md
├── README.md
└── .gitignore
```

The local SQLite database is created automatically at `server/triagex.db` the first time the backend starts. The database and credentials are intentionally not included in the submission archive.

## 6. Setup (Windows PowerShell)

### Prerequisites
- Node.js 20 or newer.
- npm.
- A Groq API key for live AI synthesis.
- SMTP credentials (for Gmail, use an App Password) if you want real OTP email delivery.

### A. Backend

Open PowerShell in the `TriageX-Project` folder:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Open `server/.env` and configure:
- `JWT_SECRET`: a long random secret (at least 32 characters).
- `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`: SMTP credentials and sender.
- `AI_API_KEY`: your own Groq API key.
- `AI_BASE_URL` and `AI_MODEL`: use the values in `.env.example` unless you intentionally select a compatible model.
- `AI_INPUT_PRICE_PER_MILLION` and `AI_OUTPUT_PRICE_PER_MILLION`: verify the current rates for your account/model before using cost figures.

Never commit `server/.env`.

Create an administrator account:

```powershell
npm run seed-admin
```

The seed script asks for the administrator's name, email and password. Do not share the password or API credentials.

Run the backend:

```powershell
npm start
```

Backend health check: `http://localhost:5000/api/health`

### B. Frontend

Open a second PowerShell terminal in the project folder:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

### C. Run the backend tests

From the `server` folder:

```powershell
npm test
```

The included tests cover token-cost arithmetic, JSON parsing and endpoint URL construction. They do not replace end-to-end testing with live SMTP, Disify and Groq credentials.

## 7. Environment variables

See `server/.env.example`.

| Variable | Purpose |
|---|---|
| `PORT` | Backend port |
| `CLIENT_URL` | Allowed frontend origin |
| `JWT_SECRET` | JWT signing secret |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE` | SMTP connection |
| `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | SMTP credentials and sender |
| `DISIFY_URL`, `DISIFY_TIMEOUT_MS` | Disify endpoint and timeout |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | LLM endpoint, secret and model |
| `AI_TIMEOUT_MS` | Maximum AI request duration |
| `AI_INPUT_PRICE_PER_MILLION` | Input-token price in USD per million |
| `AI_OUTPUT_PRICE_PER_MILLION` | Output-token price in USD per million |

Cost is an estimate, not an invoice. If the provider omits token usage or pricing is not configured, the app reports cost as unavailable rather than treating missing data as zero.

## 8. AI synthesis and cost calculation

A synthesis request sends the ticket subject, product area and complete customer-visible conversation to the model. Internal notes are excluded. The model returns a concise factual summary and a suggested priority.

The backend reads `prompt_tokens` / `input_tokens` and `completion_tokens` / `output_tokens` from the provider's usage response.

```text
input cost  = input tokens  × input price per million  ÷ 1,000,000
output cost = output tokens × output price per million ÷ 1,000,000
total cost  = input cost + output cost
```

The app stores the latest usage and maintains cumulative totals per ticket. The admin dashboard aggregates those totals. If any successful synthesis has unknown cost, the aggregate cost is shown as unavailable rather than understated.

`priority` is the operational priority. `ai_priority` stores the latest AI recommendation. If an administrator manually overrides the operational priority, later AI runs update the recommendation but do not silently undo the human override.

## 9. Notification behaviour

When a customer creates a ticket or sends a reply:
1. The reply and deterministic ticket updates are committed.
2. A notification record is created with the subject, email and reply snippet.
3. AI synthesis runs asynchronously.
4. The notification is updated with the effective priority and synthesis result.
5. The alert is visible in the admin Customer Alerts page and is logged by the backend.

Agent replies and internal notes do not trigger AI synthesis or customer-reply alerts. Internal notes are not shown to customers and are excluded from AI context.

## 10. Testing checklist

Use separate customer and administrator accounts.

| Test | Expected result |
|---|---|
| Register with malformed email | Clear validation error |
| Register with duplicate email/phone | Request rejected |
| Verify with wrong/expired OTP | Request rejected |
| Resend OTP before cooldown | Request rate-limited |
| Login before email verification | Rejected |
| Customer requests another customer's ticket | Not found / access denied |
| Customer calls admin API | Forbidden |
| Create a ticket | Open ticket and first Customer reply saved |
| Disify reports disposable email | Domain flag is Suspicious |
| Disify times out | Ticket is still created with Unknown flag |
| Customer replies to Closed ticket | Ticket reopens and reply count/activity update |
| Agent sends public reply | Reply count/activity update; no AI call |
| Agent adds internal note | Note is admin-only; no AI call |
| Customer sends a new reply | AI synthesis and agent alert are created |
| AI provider fails | Reply remains saved; synthesis becomes Failed |
| Retry failed synthesis | New attempt recorded |
| Retry completed synthesis | Rejected to avoid repeat cost |
| Admin overrides priority | Manual priority remains after next synthesis |
| Admin restores AI priority | Current priority follows AI suggestion |
| Customer ticket API | No AI summary, priority or cost fields |
| Dashboard with no tickets | Empty charts and zero metrics render cleanly |

For AI quality evaluation, use the scenario matrix in `docs/AI_EVALUATION.md`. Do not use only one ticket to judge priority quality.

## 11. Key design decisions

1. **AI runs only when the customer adds information.** Agent replies and private notes do not change the customer's issue and would otherwise create unnecessary AI cost and noisy priority changes.
2. **Save the customer reply before calling the model.** AI provider downtime must never discard a support request or message.
3. **Keep AI recommendation separate from human priority.** Admin overrides remain authoritative while the AI recommendation is retained for review.
4. **Use graceful email enrichment.** A valid account email is saved immediately; Disify runs in the background. If the service is unavailable, the domain flag remains Unknown. A confirmed invalid format is rejected.
5. **Record usage and failures.** Token counts, estimated cost and synthesis attempts support cost monitoring and troubleshooting.

## 12. Feasibility and scale

Read `docs/FEASIBILITY.md` and the included feasibility presentation.

This is a prototype suitable for a controlled pilot with human review, not unrestricted production deployment. The in-process synthesis coordinator is intentionally simple and is not a durable distributed queue. At 10,000 tickets/day, move AI work to a persistent queue and worker pool, use PostgreSQL, add provider rate-limit handling, retries with backoff, monitoring, retention policies and load tests.

## 13. API overview

### Authentication
- `POST /api/auth/register`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-otp`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password-verify`
- `POST /api/auth/reset-password`
- `GET /api/auth/me`

### Customer tickets
- `GET /api/tickets`
- `POST /api/tickets`
- `GET /api/tickets/:id`
- `POST /api/tickets/:id/replies`

### Administrator
- `GET /api/admin/stats`
- `GET /api/admin/tickets`
- `PATCH /api/admin/tickets/:id`
- `POST /api/admin/tickets/:id/retry-ai`
- `GET /api/admin/notifications`
- `PATCH /api/admin/notifications/:id/read`
- `PATCH /api/admin/notifications/read-all`

## 14. AI development disclosure

ChatGPT was used during the development review to inspect the existing project, help refine backend logic, add admin analytics and notifications, and prepare the README and feasibility materials. GitHub Copilot has not been used in this revision. If it is used in a later review, update this disclosure with the actual tasks it helped with.

The Groq model is the runtime AI provider. It is separate from AI coding assistants used during development.
