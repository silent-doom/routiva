# Discovery note · Dellivery NDR rescue pilot

## Users and current workflow

The last-mile operations head owns return-to-origin (RTO) performance. The 40-person Gurugram desk contacts customers from spreadsheets after a failed delivery. Customers need a clear way to arrange a new attempt, correct an address or move to prepaid. Couriers need one reliable instruction in the TMS before their next run. The TMS engineer owns the rate-limited feed and write API.

Around 18% of COD shipments fail on the first attempt. The desk reaches about 35% of affected customers, often after a return has been initiated. A returned shipment costs the brand ₹150–₹200 in freight.

## Pilot scope

Contact customers after an NDR using a WhatsApp-style web chat. Handle unreachable customers, address issues, later delivery requests, refusal and COD payment issues. Validate serviceability and delivery slots, record confirmed outcomes in the TMS and show an event timeline to the desk. Allow human takeover, opt-out and a single reminder for unanswered chats.

The pilot excludes real WhatsApp delivery, payment collection, refunds, discounts, courier route optimization and automatic decisions on ambiguous customer requests. Prepaid changes ask the TMS to send the payment link.

## Success measures

| Measure | Baseline / target |
| --- | --- |
| RTO rate on pilot brands | 31% baseline, below 24% in four weeks |
| Re-attempt success | Above 70% |
| Time to resolve | Median below two hours |
| First contact | Within 30 minutes of the failed attempt |
| Cost per rescued shipment | Track messaging and model cost, investigate above ₹10 |

Console rescue rate is the share of completed cases with a rescue action. A scheduled attempt is not proof of delivery. Measure actual RTO and delivery success from later TMS outcomes during the rollout.

## Risks and decisions

- The feed can drop webhooks and the API can fail after a write succeeds. Poll with pagination, honor rate limits and reuse idempotency keys on retries.
- Incorrect addresses or dates penalize couriers. Check pincodes and restrict attempts to today through three days ahead, excluding Sunday.
- Customers use English, Hindi, Hinglish and Tamil. Respond in the detected language and send ambiguous cases to the desk.
- Customer details must stay out of model prompts and logs. Stop messaging after opt-out and never promise refunds, discounts or free delivery.
- The pilot uses a simulated chat channel. A production rollout needs a messaging provider, durable distributed jobs and measured delivery outcomes.
