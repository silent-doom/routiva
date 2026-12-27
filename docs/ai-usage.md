# AI usage log

An AI coding assistant assisted with the implementation plan, application code, test cases and documentation. The implementation was checked with the local test suite, browser interactions, a pilot-pack evaluation and official TMS sandbox calls.

The conversation engine uses deterministic extraction and validation. Optional OpenAI model guidance can suggest a safe next question from masked vocabulary signals. No model key is included. The offline evaluation was developed against the supplied examples and should be supplemented with independent tests.

The person submitting the project should review the code and be prepared to explain its behavior and trade-offs in the walkthrough.

The local Naive Bayes classifier was trained on fixed-vocabulary features from the supplied pilot pack. Grouped cross-validation results and limitations are recorded in `models/intent-report.json`. Its suggestions cannot authorize TMS writes.
