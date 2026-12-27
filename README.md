# Miraas AI (میراث)

Created by Muhammad Adnan

Explainable, knowledge-based Islamic inheritance distribution using Knowledge
Representation and Reasoning (KRR). A symbolic rule engine — never an LLM —
determines eligible heirs, exclusions, exact fractional shares, and produces a
step-by-step derivation with the rule and reference behind every decision.

> **Scope honesty:** implements a clearly defined, test-validated set of
> Hanafi heirs (below). Cases outside it are **refused**, not guessed.
> Results are preliminary educational guidance and require qualified scholarly
> and legal verification before any actual property distribution.

## Supported heirs (Hanafi, al-Sirajiyyah tradition)

Heirs: husband **or** wives (1–4), father, mother, paternal grandfather
(Abu Hanifa view: in father's place, excludes siblings), paternal and
maternal grandmothers (share 1/6), sons, daughters, son's sons, son's
daughters, full brothers/sisters, paternal half-brothers/sisters, maternal
half-brothers/sisters, and dhawu al-arham (daughter's children, maternal
grandfather, sister's children, paternal aunts, maternal uncles/aunts)
under a **simplified** Hanafi class-priority distribution (nearest class
only, male:female 2:1; detailed tanzil/qaraba differences need scholarly
review and are flagged whenever they inherit). Unpaid mahr is treated as a
debt. Impediment cases (killer heir, religion difference, adopted/step-child
counted as child, unborn/missing heir) are **refused** for scholarly/legal
review.

Mechanisms: fixed shares (furud), residuary (asabah), exclusion (hajb),
reduction (hajb nuqsan), al-Umariyyatayn, Awl, Radd (spouse excluded while
other fixed-share heirs survive), estate order (funeral → debts → bequest
capped at 1/3 → heirs), exact fractional arithmetic.

Munasakhat: ONE second death is supported in simplified, labelled form
(`miraas/munasakhat.py` + optional UI section): one heir's individual share
is redistributed among their own heirs with exact fractions; no
second-stage debts/wasiyat. The Pakistan/NADRA succession section was
**removed from the demo on 26 Dec 2026** and is no longer presented in the
UI. Still refused/flagged: more than one
successive death, son's daughter's children and other unmodelled
relatives, impediment cases above, other madhhabs. Sole-spouse surplus is left unallocated for
scholarly review (later Hanafi fatwa vs bayt al-mal difference).

## Status (26 Dec 2026)

- **Live:** https://miraas-ai.vercel.app/ (English default, full-Urdu toggle).
- **Pakistan/NADRA section removed** from the demo UI on 26 Dec 2026.
- **Chatbot:** symbolic assistant by default (no API key needed). Optional
  LLM rephrasing uses the user's own key; the API key, provider choice and
  save/clear controls live **only inside the ⚙ Settings panel** of the
  chatbot. The LLM never calculates shares.
- **Scholar review:** a 14-page test pack with 44 engine-generated worked
  examples, known simplifications and explicit questions for a reviewing
  scholar was prepared on 26 Dec 2026
  (`Scholar_Review_Test_Pack.pdf`, delivered alongside this project).
  **Not scholar-validated yet** — results remain preliminary educational
  guidance.
- **Tests re-run 26 Dec 2026:** Python 54/54, JS parity 21/21, exhaustive
  invariants 506,159 combinations in each engine — all passing. This proves
  internal consistency, not juristic correctness; no numeric quality rating
  is claimed.
- **Known limits:** Hanafi only; dhawu al-arham simplified (tanzil/qaraba
  not modelled); grandfather follows Abu Hanifa's view; sole-spouse surplus
  left unallocated; Munasakhat one second death only, no second-stage
  debts/wasiyat; impediments refused; Prolog mirror executed 26 Dec 2026 and confirmed as a teaching subset only, not equal to the engine; FastAPI endpoints tested locally 26 Dec 2026, not run in production; real-key chatbot reply and mobile
  layout still need the owner's final check.
- **Desktop/Android:** Windows installer (`Miraas_AI_Setup.exe`, unsigned
  Electron) and Android APK (`Miraas_AI.apk`, release-signed) rebuilt
  26 Dec 2026; **real Windows/phone install tests still pending** — install
  warnings need paid signing / Play Store distribution to remove.

## Run

Frontend demo (no install): open `frontend/index.html` in a browser.
Family steppers, estate inputs, presets, what-if diff, English/Roman
Urdu/Urdu fact extraction with confirmation, distribution verification,
reasoning explorer, print/PDF report, Urdu RTL toggle, dark mode.

Backend API:

```bash
pip install -r requirements.txt
uvicorn miraas.api:app --reload   # POST /calculate, POST /analyze, POST /explain/{key}?confirmed=true
```

Tests (no dependencies for the engine tests):

```bash
python tests/test_engine.py       # 54 verified cases (engine + intelligence + munasakhat)
node tests/test_js_parity.js      # frontend engine == Python engine cases
python tests/test_exhaustive.py   # 506,159-combination invariant grid
node tests/test_js_exhaustive.js  # same grid on the JS engine
python -m pytest tests/ -q        # if pytest is installed
```

## Structure

```
miraas/engine.py     Symbolic reasoning engine (authoritative, Fractions)
miraas/munasakhat.py Simplified Munasakhat: one second death, exact fractions
miraas/intelligence.py Named-case detection, smart questions, counterfactual sensitivity, risk alerts, plain summary
miraas/family.py     Family KB: facts, relationship inference, contradictions, temporal survival
miraas/api.py        FastAPI service (facts must be confirmed before calculation)
frontend/index.html  Interactive demo (JS mirror of the engine, parity-tested)
prolog/miraas.pl     SWI-Prolog Horn-clause mirror for KRR demonstration
ontology/miraas.ttl  RDF/OWL family + inheritance ontology (Protégé-ready)
docs/                Problem statement, SRS, architecture, KR model, formal rules
tests/               Verified inheritance cases + JS parity
```

## Why not Next.js + Neo4j + PostgreSQL in v1?

For an undergraduate KRR project that stack adds deployment and maintenance
cost without improving reasoning correctness. The knowledge base, engine and
explanation trace are framework-independent; a Next.js frontend or PostgreSQL
persistence can be layered on later without touching the rules. Correctness of
religious rules is the hard part, so v1 spends its budget there.
