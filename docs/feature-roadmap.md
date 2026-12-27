# Feature roadmap

## Implemented for the contest

- **Local intent classifier** — Multinomial Naive Bayes runs in-process using a fixed delivery vocabulary. It suggests safe questions and shows an advisory signal in shipment details.
- **Guided scenarios** — Run a re-attempt, address correction, Tamil prepaid request or STOP opt-out against the local adapter.
- **Attention queue** — Filter cases waiting for a human, pending a TMS update, or exceeding contact and resolution windows.
- **Cost estimator** — Adjust an assumed message price to estimate messaging cost per recorded rescue action.

## Evaluation

The model report uses grouped five-fold cross-validation on 279 nonempty first turns. It scored 232/279 overall. Of 203 high-score cases, 199 were correct. Scores are uncalibrated and similar templates can appear in different folds. Opt-out recognition was weak, so the agent uses explicit STOP rules and never lets the model authorize an action.

## Next improvements

1. Collect independent, varied conversations and evaluate field extraction and opt-out recall before changing the model.
2. Reconcile recorded rescue actions with later delivery and RTO outcomes when the TMS provides those events.
3. Add a real messaging provider and delivery receipts once a provider and budget are available.
4. Add an operator feedback loop for correcting suggestions and reviewing drift.
