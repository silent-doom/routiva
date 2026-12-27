# Architecture

## Components

```text
                  ┌───────────────────────┐
TMS NDR feed ────►│ Poller / page iterator │
                  └──────────┬────────────┘
                             ▼
                   SQLite shipment store ◄──── Operations console
                             │                       │
                             ▼                       ▼
                    Conversation engine ◄──── JSON HTTP API
                             │
                   optional masked guidance
                             │
                             ▼
                  Validated structured action
                             │
                             ▼
             Rate-limited TMS client ──► TMS write-back
                             │
                             ▼
                       Event timeline

Evaluator ──► /api/eval/conversations
          └─► /api/eval/conversations/{id}/messages
                     │
                     └─► Same engine + evaluator-provided TMS tenant
```

## Data model

A shipment holds its AWB, NDR ID, brand, reason, customer and address, payment mode, status, owner, conversation messages, agent state and timeline. An agent state records the detected language, collected fields, closure, opt-out and reminder state. SQLite stores shipments and local simulation operations. Evaluator sessions are isolated in memory and hold the supplied tenant key only for the process lifetime.

## Flow

1. The poller reads pages of open NDRs. New shipments receive a reason-specific opening message in the local chat channel.
2. The conversation engine detects language and extracts intent and fields. Date and pincode checks run before a write.
3. The TMS client serializes requests per tenant, waits between requests, honors Retry-After and retries transient failures with backoff.
4. Writes use a stable key derived from AWB, action and payload. Acknowledgment follows a confirmed write. An uncertain write is assigned to the desk for retry.
5. Timeline and chat state are persisted. One unanswered reminder is followed by human handoff.
6. The console provides queue filters, conversation history, timeline, human takeover and manual outcomes.

## Decisions and limitations

- Node.js built-in HTTP and SQLite keep deployment simple. The local pilot requires Node 22.13 or newer.
- The web chat simulates a WhatsApp-style channel. No external messages are sent.
- The optional model receives a fixed vocabulary of recognized tokens and the reason code only. It may suggest a safe next question. Transaction validation remains deterministic.
- Brand settings in `config/brands.json` control language fallback, tone and allowed actions. Opt-out remains available for every brand.
- A single process owns the SQLite database and rate budget. A production deployment needs distributed coordination, durable jobs, message delivery receipts and a retention policy.
- The offline evaluation measures action selection and normalized field matches on the supplied examples. The same examples informed the rules, so the result is not an independent estimate of hidden-test performance. Field accuracy and real delivery success need separate validation.
