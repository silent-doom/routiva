# Dellivery NDR Rescue · Implementation plan

## 1. Objective and scope

Build the India AI Open Forward Deployed Engineer · Build challenge for a five-day Dellivery pilot. An operations desk should be able to contact customers after failed deliveries, resolve actionable issues in their language, record outcomes in the TMS and take over exceptions.

The pilot targets contact within 30 minutes, RTO below 24% from 31%, re-attempt success above 70%, and median resolution under two hours. These are business targets, not measured production results.

## 2. Source material

- Signed-in Round 2 brief at https://indiaaiopen.acciojob.com/aiopen/
- Pilot pack v1.1 provided locally, including the client brief, kickoff transcript, 2,000 NDR events and 300 labeled conversations.
- TMS documentation at https://d2fx6o52qv8n2b.cloudfront.net/
- Deadline 27 December 2026, 11:59 PM IST. Solo submission. Live link must remain available through 31 January. Public repository must have been created after the brief unlocked.

## 3. Delivery requirements

| ID | Deliverable | Verification |
| --- | --- | --- |
| M1 | Discovery note, maximum two pages | Review docs/discovery.md for users, process, metrics, scope and risks |
| M2 | TMS client with pagination, rate limiting, backoff and idempotent writes | Unit tests and sandbox read/write checks |
| M3 | Reason-aware multilingual agent with structured outcomes, confirmation, one reminder and polite closure | Conversation tests and labeled evaluation |
| M4 | TMS write-back and per-shipment event timeline | Verify TMS state and timeline after retry |
| M5 | Operations console with filters, conversation, takeover and metrics | Exercise UI and API in browser |
| M6 | Mask PII in model inputs and logs, prohibit false promises, honor STOP | Negative-path tests and opt-out verification |
| G1 | Evaluate 300 provided conversations and estimate cost per rescue | Run local evaluation script and report limitations |
| G2 | Brand-specific configuration | Demonstrate configurable tone and allowed actions |

## 4. Architecture

Use Node.js with built-in HTTP and SQLite for a single deployable application. A responsive HTML/CSS/JavaScript console calls JSON endpoints. The conversation engine detects language, extracts structured intent and validates dates and pincodes. It proposes an action only when sufficient information is present. The service commits through the TMS client before acknowledging success. Persist conversation state and event timelines locally. A serialized client limits requests to below 30 per minute, honors Retry-After, and retries transient failures with stable idempotency keys.

Poll the TMS feed with pagination. Run periodic reminders and hand off after one unanswered reminder. Keep an isolated local pilot mode for a usable public demo. Live tenant sync is explicitly configured with environment variables. The evaluator uses its supplied TMS key through the two exact required routes.

## 5. Implementation sequence

1. Establish the application skeleton, data model and TMS client.
2. Implement multilingual conversation handling, validation, safety and reliable write-back.
3. Implement polling, reminders, handoff and timeline persistence.
4. Build the responsive operations console and working interaction flows.
5. Add tests and an evaluation harness for the supplied pilot pack.
6. Verify locally and against the official TMS sandbox where available.
7. Complete README, architecture, discovery, environment example and AI usage log.
8. Deploy and create the public repository only when account and hosting access are available. Verify the live link before submitting.

## 6. Evaluation and risks

The rubric awards discovery 10, TMS 15, conversation 20, write-back 15, console 15, safety 10 and engineering 15 points. Bonus features can add 30. The project and walkthrough each count for half of the overall score.

Test customer refusal, STOP, abusive and unrelated messages, discount requests, incomplete addresses, invalid pincodes, Sunday and out-of-window dates, duplicate requests, lost write responses, retry exhaustion and language switching. Treat uncertain updates as pending for human follow-up. The prototype uses a simulated WhatsApp-style web channel. Production rollout would require a real messaging provider, durable distributed jobs, access controls and measured pilot results.

## 7. Submission checklist

- Public repository created after 21 December, with README.md and ARCHITECTURE.md.
- Working live URL accessible without the developer and available through 31 January.
- Exact POST /api/eval/conversations and POST /api/eval/conversations/{id}/messages hooks enabled on deployment.
- Three-line summary under 600 characters and truthful ownership declaration.
- Be ready to explain a wrong reschedule, scope trade-offs and week-one metrics in the AI walkthrough.
