# Miraas AI — Problem Statement, SRS and Architecture

Created by Muhammad Adnan

## 1. Problem statement

Islamic inheritance (fara'id) distribution is rule-dense: eligibility depends
on the whole surviving family, nearer heirs exclude farther ones, fixed
shares can exceed the estate (Awl) or fall short with no residuary (Radd),
and small fact changes (one more sibling) change other heirs' shares
non-monotonically. Families commonly divide property by custom or guesswork,
omitting heirs — especially women — or miscalculating fractions. Existing
calculators usually output numbers without a verifiable derivation.

Miraas AI represents family facts and inheritance rules in an explicit
knowledge base and derives the distribution by symbolic reasoning, explaining
every eligibility, exclusion and share with its rule and religious reference.

## 2. Software requirements specification (summary)

Functional:
- FR1 Enter surviving heirs (supported subset) and estate assets, funeral
  expenses, debts and bequest.
- FR2 Infer relationships/heir classes from family facts; detect
  contradictions (e.g. husband and wives together, ancestor cycles).
- FR3 Determine eligible and excluded heirs with reasons (hajb).
- FR4 Calculate exact fractional, percentage and monetary shares, including
  Awl, Radd and al-Umariyyatayn.
- FR5 Explain each result: rule, reference, step-by-step derivation trace.
- FR6 What-if simulation with a diff of changed shares.
- FR7 Natural-language fact extraction (English/Roman Urdu/Urdu) with
  mandatory user confirmation before calculation; ambiguous sibling type
  triggers a follow-up warning.
- FR8 Verify an existing distribution: omitted heirs, incorrect shares,
  totals over 100%.
- FR9 Printable report (family tree, estate, shares, rules, references).
- FR10 Refuse unsupported/ambiguous cases instead of guessing.

Non-functional:
- Exact arithmetic only (fractions, no floating-point shares).
- Knowledge base separate from inference engine; rules extensible per madhhab.
- No LLM in the calculation path; language layer only extracts/explains.
- Privacy: demo runs fully client-side; no family/financial data leaves the device.
- Accessibility: plain labels, mobile layout, Urdu RTL toggle, dark mode.

## 3. System architecture

```
Family facts ──► Family KB (predicates, inference, contradiction checks)
                        │
Estate inputs ──► Symbolic engine (forward chaining)
                    1 eligibility/exclusion (hajb, non-monotonic)
                    2 fixed shares (furud)
                    3 residuary selection (asabah priority)
                    4 constraint repair: Awl / Radd
                    5 verify sum = 1 (exact fractions)
                        │
                        ├─► Explanation trace (rule + reference per step)
                        ├─► Backward-chaining "why" queries (explain_why)
                        └─► UI: tree, chart, reasoning graph, report
Prolog mirror + OWL ontology expose the same knowledge for KRR study.
FastAPI wraps the engine; the demo frontend mirrors it in JS (parity-tested).
```

Design decisions: Python `Fraction` for exactness; rule order encodes
priority (exclusion before shares, fixed before residue); every rule carries
its reference at definition time so explanations cannot drift from logic;
unsupported relatives are an explicit input flag that forces refusal, because
silently ignoring them would produce wrong shares.
