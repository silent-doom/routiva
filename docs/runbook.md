# Operations runbook

## Start a pilot

Start the app with `npm start`. Use the synthetic workspace for a quick walkthrough. To poll a real sandbox tenant, configure the variables described in the README and restart.

## Handle a case

1. Select a shipment in the queue and inspect the reason and conversation.
2. In the simulation, enter a customer reply to exercise the agent.
3. Use Timeline to inspect the recorded events.
4. Choose Take over to assign the conversation to operations. Send an operator reply or record a validated outcome.

## Exceptions

A failed TMS update moves the case to handoff. Check the timeline and the TMS before retrying the pending operation. The retry uses the same payload and idempotency key. After one unanswered reminder, the case moves to the desk. STOP suppresses further messages.

## Metrics

Contacted counts shipments with a conversation. Rescue rate divides rescue actions by completed cases, including returns. Median resolution measures elapsed time from the NDR to the recorded outcome. These are pilot workflow metrics and do not establish final delivery success.

## Walkthrough preparation

For a wrong reschedule, explain how the desk identifies the shipment, checks the TMS timeline, contacts the customer and records a corrected instruction with a new idempotent operation. Confirm the courier sees the corrected state before closing the incident. In week one, track contact latency, actual RTO, re-attempt success, resolution time, handoff rate and cost per rescue.
