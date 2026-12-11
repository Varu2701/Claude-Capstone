---
description: Run a documentation sync pass at any time (README, CHANGELOG, traceability, docs/*).
argument-hint: "final-scope | stage-scope <stage>"
---

Delegate to the `docs-sync` subagent in `$ARGUMENTS` mode (default `final-scope` if blank). It must apply mechanical fixes, report semantic conflicts, rebuild `docs/traceability.md`, and return the DOCS-SYNC REPORT. Print that report to me unchanged.
