# Knowledge Representation Model and Formal Rules

Created by Muhammad Adnan

## 1. Representation

Facts (first-order predicates): `parent_of(x,y)`, `spouse_of(x,y)`,
`alive_at(x,t)`, `gender(x,g)`, counts such as `sons(n)`. Derived predicates:
`has_child`, `siblings_total(n)`, `eligible(h)`, `excluded(h,why)`,
`fixed_share(h,f)`, `residuary(h)`. The ontology (`ontology/miraas.ttl`)
models Person/Heir/Estate/Rule/Reference classes and kinship properties;
OWL alone cannot express Awl/Radd arithmetic or non-monotonic exclusion, so
rules live in the engine and the Prolog mirror (`prolog/miraas.pl`).

Reasoning types demonstrated: forward chaining (facts → shares), backward
chaining (`explain_why`, Prolog queries), deductive rule inference,
non-monotonic reasoning (adding a son retracts siblings' eligibility),
temporal reasoning (heir must survive the deceased), constraint satisfaction
(shares must sum to exactly 1; Awl/Radd repair violations).

## 2. Formal rules (Hanafi, al-Sirajiyyah) and sources

| Rule | Condition → conclusion | Source |
|---|---|---|
| Husband | no child → 1/2; child → 1/4 | Qur'an 4:12 |
| Wives | collectively 1/4, or 1/8 with child; split equally | Qur'an 4:12 |
| Mother | child or ≥2 siblings → 1/6; else 1/3 | Qur'an 4:11 |
| al-Umariyyatayn | spouse+father+mother only → mother 1/3 of remainder after spouse | Qur'an 4:11; ruling of Umar, Hanafi school |
| Father | son → 1/6; daughters only → 1/6 + residue; no child → residue | Qur'an 4:11; Bukhari 6732 |
| Daughters | no son: one → 1/2; ≥2 → 2/3 shared | Qur'an 4:11 |
| Sons+daughters | residue, male:female = 2:1 | Qur'an 4:11 |
| Full sisters | no son/father/brother/daughter: one → 1/2; ≥2 → 2/3 | Qur'an 4:176 |
| Full brothers(+sisters) | residue 2:1 if no son/father | Qur'an 4:176; Bukhari 6732 |
| Full sisters with daughters | residue alongside daughters | Bukhari 6736 |
| Maternal siblings | no child/father: one → 1/6; ≥2 → 1/3, equal male/female | Qur'an 4:12 |
| Hajb | son or father excludes full siblings; child or father excludes maternal siblings | Qur'an 4:12, 4:176 |
| Grandfather | father absent: in father's place (1/6 with descendant, + residue with female descendants only), excludes all siblings; spouse+mother+grandfather → mother 1/3 of whole estate | Classical Hanafi fara'id (Abu Hanifa / Muhammad view) |
| Grandmothers | eligible paternal/maternal grandmothers share 1/6; mother excludes both, father excludes paternal only | Classical Hanafi fara'id, hadith of the grandmother's sixth |
| Son's sons/daughters | son excludes both; son's son residuary (daughters share 2:1) and excludes siblings; son's daughters fixed 1/2 or 2/3, 1/6 with one daughter, excluded with ≥2 daughters | Qur'an 4:11 |
| Paternal half-siblings | excluded by son, son's son, father, grandfather, full brother, or full sisters as residuary with daughters; sisters fixed like full sisters, 1/6 with one full sister; brothers residuary after full brothers | Qur'an 4:176; Bukhari 6732/6736 |
| Residue priority | sons > son's sons > father > grandfather > full brothers > full sisters with daughters > paternal half-brothers > paternal half-sisters with daughters | Bukhari 6732; Muslim 1615 |
| Awl | fixed sum > 1 → divide every fixed share by the sum | Classical Hanafi fara'id principle |
| Radd | fixed sum < 1, no residuary → surplus returned proportionally, spouse excluded while other fixed heirs survive | Classical Hanafi fara'id principle |
| Estate order | funeral → debts → bequest ≤ 1/3 (non-heir) → heirs | Qur'an 4:11–12; Bukhari 2742; Muslim 1628 |

Example Horn clauses:

```prolog
excluded(full_brother, 'by a son') :- sons(S), S > 0.
fixed_share(husband, 1/4) :- husband(1), has_child.
residuary(father) :- sons(0), father(1).
```

## 3. Validation

`tests/test_engine.py` encodes 54 classical cases (both Umariyyah variants,
Awl 3/7–4/7, Awl base-27, Radd 3/4–1/4, Radd excluding spouse, hajb,
maternal equality, bequest cap, refusal cases, family inference, plus
grandfather/grandmothers, son's children and paternal half-siblings).
Exhaustive invariant grids (`tests/test_exhaustive.py`,
`tests/test_js_exhaustive.js`) check 506,159 family combinations in each
engine: total + unallocated = 1, no negative shares, excluded = 0.
`tests/test_js_parity.js` proves the frontend engine returns identical
fractions on the shared cases (21/21). All suites were re-run on
26 Dec 2026 and passed in full (54/54, 21/21, 506,159 + 506,159). This
proves internal consistency, not juristic correctness: the rules are
**not scholar-validated yet**. A scholar-review test pack (14 pages, 44
engine-generated worked examples, known simplifications, explicit
questions Q1–Q13) was prepared on 26 Dec 2026 as
`Scholar_Review_Test_Pack.pdf` for that review. No reference or rule is asserted without a
source in the table above; juristic principles (Awl/Radd) are labelled as
such, not presented as verses.

## 4. Extending further

Grandparents, son's children, paternal half-siblings and dhawu al-arham
(simplified class-priority distribution, flagged in every such result) are
now implemented with tests. Impediment cases are refused for scholarly/legal
review. Munasakhat is implemented in simplified form for ONE second death
(`miraas/munasakhat.py`): the deceased heir's individual share is
redistributed among their own heirs, exact Fractions, total = 1, no
second-stage debts/wasiyat, labelled for scholarly review. More than one
successive death remains refused. Each addition must keep the refusal
behaviour for still-unsupported combinations and be reviewed against a
qualified scholar before release.

## 5. Pakistan succession guidance — REMOVED from the UI (26 Dec 2026)

The Pakistan/NADRA succession section was removed from the demo on
26 Dec 2026 and is no longer presented to users. The notes below are kept
only as a historical record of what the removed card contained and the
sources checked on 25 Dec 2026; they are not current UI content and not
legal advice. Facts that were used:
Succession Certificate = movable assets, Letter of Administration =
immovable property; NADRA Succession Facilitation Units; documents
(death certificate, CNIC cancellation certificate, Family Registration
Certificate, heirs' CNIC copies, property details/originals, attested
authorisation/affidavit); public notice + biometric verification;
Sindh/Balochistan generally via lawyer; disputed cases via court.
Portal formerly named in the removed UI card: succession.nadra.gov.pk. Sources consulted:
- https://www.pakmet.com.pk/guides/nadra-succession-certificate-inherited-property-transfer/
- https://aoms.pk/legal-guides/succession-certificate-in-pakistan
- https://saeedlawfirm.com/blog/nadra-succession-certificate-in-pakistan
- https://punjab92.com/how-to-get-nadra-succession-certificate-pakistan/
- https://patwari.pk/blog/nadra-succession-certificate-process-documents-fee
Confirm current procedure with NADRA/the court before applying.


## 6. Current status (26 Dec 2026)

- Live demo: https://miraas-ai.vercel.app/ (English default, full-Urdu
  toggle; 3-step wizard Family → Estate → Result, single PDF-download
  button at the end of Step 3).
- Pakistan/NADRA section removed from the UI on 26 Dec 2026 (see §5).
- Chatbot: symbolic by default; optional own-key LLM rephrasing with the
  API key / provider / save / clear controls only inside the ⚙ Settings
  panel. The LLM never calculates shares.
- Scholar review pending: `Scholar_Review_Test_Pack.pdf` (14 pages, 44
  engine-generated examples) prepared 26 Dec 2026. Known simplifications
  awaiting the scholar: Abu Hanifa grandfather view, sole-spouse surplus
  left unallocated, simplified dhawu al-arham (tanzil/qaraba not
  modelled), grandmother reference cited without a hadith number to avoid
  fabricating a citation. No numeric quality rating is claimed.
- Desktop/Android installers rebuilt 26 Dec 2026 (unsigned Electron
  `.exe`, release-signed `.apk`); real Windows/phone install tests still
  pending.
- Other honest limits: Hanafi only; Munasakhat one second death with no
  second-stage debts/wasiyat; impediments refused; Prolog mirror not
  executed; FastAPI service not run in production.
