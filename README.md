<div align="center">

<img src="assets/icon/icon-256.png" width="120" alt="Miraas AI icon" />

# Miraas AI (میراث)

**Explainable Islamic inheritance distribution, calculated by a symbolic rule engine — never by an LLM.**

Created by **Muhammad Adnan**

[![Live Demo](https://img.shields.io/badge/Live_Demo-miraas--ai.vercel.app-0f766e?style=for-the-badge)](https://miraas-ai.vercel.app/)
[![Download APK](https://img.shields.io/badge/Android-Download_APK-3ddc84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/AdnanCodex/miraas-ai/releases/download/v1.6/Miraas_AI.apk)
[![Download EXE](https://img.shields.io/badge/Windows-Download_EXE-0078d4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/AdnanCodex/miraas-ai/releases/download/v1.6/Miraas_AI_Setup.exe)

![Python](https://img.shields.io/badge/Python-3776ab?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?style=flat-square&logo=javascript&logoColor=black)
![Tests](https://img.shields.io/badge/Tests-54%2F54_passing-0f766e?style=flat-square)
![JS Parity](https://img.shields.io/badge/JS_Parity-21%2F21-0f766e?style=flat-square)

</div>

---

## Download

| Platform | Download | Size |
| --- | --- | --- |
| Web (no install) | [miraas-ai.vercel.app](https://miraas-ai.vercel.app/) | — |
| Android | [Miraas_AI.apk](https://github.com/AdnanCodex/miraas-ai/releases/download/v1.6/Miraas_AI.apk) | 254 KB |
| Windows | [Miraas_AI_Setup.exe](https://github.com/AdnanCodex/miraas-ai/releases/download/v1.6/Miraas_AI_Setup.exe) | 80 MB |

All releases: [github.com/AdnanCodex/miraas-ai/releases](https://github.com/AdnanCodex/miraas-ai/releases)

> The Windows installer is unsigned, so Windows may show a SmartScreen warning. Choose **More info**, then **Run anyway**.

## What it does

Miraas AI determines eligible heirs, exclusions and exact fractional shares under a clearly defined Hanafi rule set, and shows the rule and reference behind every decision. Cases outside the supported set are **refused**, not guessed.

- **3-step wizard** — 1 Family, 2 Estate, 3 Result
- **Exact fractions** — shares are computed with rational arithmetic, not floating point
- **Step-by-step derivation** — every heir's share with the rule behind it
- **Animated family tree** and per-heir asset and property division
- **English and full Urdu** interface, with Urdu RTL layout
- **PDF report** with case-specific evidence
- **Symbolic assistant** by default, no API key needed. Optional LLM rephrasing uses your own key, entered only inside the chatbot Settings panel. The LLM never calculates shares.

## Supported heirs (Hanafi, al-Sirajiyyah tradition)

Husband or wives (1–4), father, mother, paternal grandfather (Abu Hanifa view: in the father's place, excludes siblings), paternal and maternal grandmothers (share 1/6), sons, daughters, son's sons, son's daughters, full brothers and sisters, paternal half-brothers and half-sisters, maternal half-brothers and half-sisters, and dhawu al-arham under a simplified Hanafi class-priority distribution.

Mechanisms include fixed shares (furud), residuary shares (asabah), exclusion (hajb), reduction (hajb nuqsan), al-Umariyyatayn, Awl, Radd, and the estate order: funeral expenses, then debts including unpaid mahr, then bequest capped at one third, then heirs. One second death (Munasakhat) is supported in simplified, labelled form.

## Run locally

Frontend, no install: open `frontend/index.html` in a browser.

Backend API:

```bash
pip install -r requirements.txt
uvicorn miraas.api:app --reload
```

Tests:

```bash
python tests/test_engine.py       # 54 verified cases
node tests/test_js_parity.js      # frontend engine matches the Python engine
python tests/test_exhaustive.py   # 506,159-combination invariant grid
node tests/test_js_exhaustive.js  # same grid on the JS engine
```

## Project structure

```text
miraas/engine.py        Symbolic reasoning engine (authoritative, exact fractions)
miraas/munasakhat.py    Simplified Munasakhat: one second death, exact fractions
miraas/intelligence.py  Named cases, smart questions, sensitivity, risk alerts
miraas/family.py        Family knowledge base and contradiction checks
miraas/api.py           FastAPI service
frontend/               Web app (English and Urdu), JS mirror of the engine
android/                Android app source
desktop/                Windows desktop app source (Electron)
prolog/miraas.pl        SWI-Prolog mirror for KRR demonstration
ontology/miraas.ttl     RDF/OWL family and inheritance ontology
docs/                   Problem statement, SRS, architecture and formal rules
tests/                  Verified inheritance cases and JS parity tests
```

## Scope and limits

- Hanafi rules only. Other madhhabs are not modelled.
- Dhawu al-arham distribution is simplified; detailed tanzil and qaraba differences need scholarly review and are flagged whenever they inherit.
- The paternal grandfather follows Abu Hanifa's view.
- Impediment cases (killer heir, religion difference, adopted or step-child counted as a child, unborn or missing heir) are refused for scholarly and legal review.
- Sole-spouse surplus is left unallocated for scholarly review.
- The project has not yet had qualified scholar validation.

> Results are preliminary educational guidance and require qualified scholarly and legal verification before any actual property distribution.

---

<div align="center">

**Created by Muhammad Adnan**

[Live Demo](https://miraas-ai.vercel.app/) · [Download APK](https://github.com/AdnanCodex/miraas-ai/releases/download/v1.6/Miraas_AI.apk) · [Download EXE](https://github.com/AdnanCodex/miraas-ai/releases/download/v1.6/Miraas_AI_Setup.exe)

</div>
