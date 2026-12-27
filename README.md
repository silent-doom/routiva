# Routiva · Delivery recovery

Routiva is the configurable product name for the Dellivery NDR Rescue challenge. A Forward Deployed Engineer · Build pilot for India AI Open Round 2. The desk opens reason-aware delivery conversations, records structured outcomes in the TMS and gives operations a live view of each case.

## Run locally

Requirements are Node.js 22.13 or newer. No npm dependencies are required.

```sh
cp .env.example .env
npm start
```

Open http://localhost:3000 for the product homepage. The operations workspace is at /operations and the separate synthetic pilot is at /demo. In the demo, select a shipment, simulate a customer reply, inspect its timeline or take over the conversation. Use Evaluation to run the built-in behavior checks, inspect the local model report and estimate messaging cost. Guided scenarios and the Needs attention filter are available in the demo. The operations workspace shows connection setup until a live tenant is configured.

## Product branding

The default name is **Routiva**, combining route and revive. Set `PRODUCT_NAME` and `PRODUCT_LABEL` in the deployment environment to change the wordmark and page titles. No code changes are required.

## Local ML

The bundled multinomial Naive Bayes classifier runs in the Node process without an inference API or model download. It uses a fixed vocabulary of delivery terms and produces advisory intent suggestions. Validated conversation rules retain control of TMS writes.

The model was trained on 279 nonempty pilot conversations. Grouped five-fold validation scored 232/279 (83%). The high-score subset contained 203 cases, with 199 correct. These figures are pilot-derived and related templates can overlap across folds. The classifier performed poorly on opt-outs, so explicit STOP handling remains a deterministic rule.

```sh
node scripts/train-intent.js /path/to/dellivery_pack_v1.1.zip
```

The training script writes aggregate model counts and a report. It does not bundle raw conversations. The report is at `models/intent-report.json`.

## Connect a TMS tenant

The official sandbox documents its API at https://d2fx6o52qv8n2b.cloudfront.net/. Create a tenant using `POST /v1/sandbox/tenants` with `{"name":"Your pilot"}`. Put its returned `api_key` in the local `.env` as `TMS_API_KEY`.

Set `TMS_SYNC_ENABLED=true` and `CONSOLE_PASSWORD` to enable polling of the tenant. The console then asks for username `ops` and the configured password. Sync reads 50 events per page and respects the 30-request-per-minute limit. An initial full sync can take around 90 seconds or longer if the TMS is unavailable.

For an optional model-assisted next-question classifier, set `OPENAI_API_KEY` and optionally `OPENAI_MODEL`. Only a fixed vocabulary of recognized tokens and the reason code are sent. The deterministic agent works without a model key.

## Evaluation hooks

Set `EVAL_ENABLED=true` on the deployed instance. The required endpoints accept JSON.

```text
POST /api/eval/conversations
{"awb":"<shipment AWB>","tms_api_key":"<tenant key>"}
→ {"conversation_id":"...","messages":[{"text":"..."}]}

POST /api/eval/conversations/{id}/messages
{"text":"Tomorrow evening works for me"}
→ {"messages":[{"text":"..."}]}
```

The first call reads the NDR from the supplied tenant. The second waits for any TMS write-back before replying. Conversation sessions are kept in memory on a single instance and disappear on restart.

## Tests and pilot evaluation

```sh
npm test
npm run eval -- /path/to/dellivery_pack_v1.1.zip docs/evaluation-report.json
```

The evaluation script also accepts the extracted `sample_conversations.jsonl`. It measures action selection and extracted field matches against the 300 supplied examples using an offline pincode fixture derived from rejection labels. The rules were developed with these examples. The report is not a held-out accuracy estimate. Field matches use normalized exact text and do not establish real delivery success. Its cost estimate assumes ₹0.25 per outbound message and excludes hosting, model and TMS costs.

## Deployment

Use the included Dockerfile on a host that supports a persistent volume. Set `PORT` as required and mount a writable volume at `/app/data`. Set `DATABASE_PATH=/app/data/rescue.sqlite` and `EVAL_ENABLED=true`. Keep secrets in the host's environment settings.

```sh
docker build -t ndr-rescue .
docker run --rm -p 3000:3000 -v ndr-rescue-data:/app/data -e EVAL_ENABLED=true ndr-rescue
```

The optional `render.yaml` defines a Docker web service with a persistent disk. Review hosting costs before creating it. For the contest, verify the public URL in an incognito window and keep it available through 31 January.

## Feature status

| Feature | Status |
| --- | --- |
| M1 Discovery | [Discovery note](docs/discovery.md) |
| M2 TMS integration | Pagination, rate limiting, retries and idempotent writes |
| M3 Conversation | English, Hindi, Hinglish and Tamil; reason-aware structured actions |
| M4 Write-back | TMS updates and per-shipment timelines |
| M5 Operations | Filters, chat, takeover, manual outcomes and metrics |
| M6 Safety | Opt-out, no false promises and masked model input |
| G1 Evaluation | [Offline report](docs/evaluation-report.json) and cost assumptions |
| G2 Brand configuration | [Brand settings](config/brands.json) |

The application uses a simulated messaging channel. Production delivery, actual RTO reduction and paid messaging costs require a real rollout.

## Documentation

- [Feature roadmap](docs/feature-roadmap.md)
- [Product design and references](docs/design.md)
- [Architecture](ARCHITECTURE.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Operations runbook](docs/runbook.md)
- [AI usage log](docs/ai-usage.md)

## AI usage log

An AI coding assistant assisted with planning, implementation, tests and documentation. Optional model guidance is disabled unless configured. See the AI usage log for details.

## Test access

The separate pilot demo at /demo requires no login. A live tenant console uses the configured `ops` account. No credentials or tenant keys are included in the repository.
