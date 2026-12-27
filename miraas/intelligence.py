"""Miraas AI intelligence layer.

Everything here is derived from the symbolic engine's facts and result -
no LLM, no guessed rulings. It adds four kinds of intelligence on top of
the calculator:

1. Named classical case detection (al-Umariyyatayn, al-Mushtaraka, Awl,
   Radd, kalala, asabah ma'a al-ghayr).
2. Smart follow-up questions: missing/ambiguous facts that could change
   the result, each with the reason it matters.
3. Counterfactual sensitivity: which single fact change would move the
   distribution most (non-monotonic reasoning made visible).
4. Risk alerts + a plain-language (English / Roman Urdu) summary.
"""
from __future__ import annotations

import copy
from fractions import Fraction as F

from .engine import Estate, Heirs, Result, UnsupportedCase, calculate


def named_cases(h: Heirs, result: Result) -> list[dict[str, str]]:
    cases: list[dict[str, str]] = []
    siblings = (h.full_brothers + h.full_sisters + h.maternal_brothers
                + h.maternal_sisters + h.paternal_brothers + h.paternal_sisters)
    if "al-Umariyyatayn" in result.adjustments:
        cases.append({"name": "al-Umariyyatayn (al-Gharrawayn)",
                      "detail": "Spouse with both parents: the mother takes one-third "
                                "of the remainder after the spouse, not of the whole estate."})
    if (h.husband and h.mother and h.maternal_brothers + h.maternal_sisters >= 2
            and h.full_brothers):
        cases.append({"name": "al-Mushtaraka (al-Himariyyah)",
                      "detail": "Fixed shares exhaust the estate. In the Hanafi school the "
                                "full brother, as residuary, receives nothing; Maliki and "
                                "Shafi'i schools let him share the maternal third."})
    if "Awl" in result.adjustments:
        cases.append({"name": "Awl",
                      "detail": "Fixed shares exceeded the estate, so every fixed share "
                                "was reduced in the same proportion."})
    if "Radd" in result.adjustments:
        cases.append({"name": "Radd",
                      "detail": "Fixed shares fell short with no residuary heir, so the "
                                "surplus returned to the fixed-share heirs except the spouse."})
    if not (h.sons or h.daughters or h.sons_sons or h.sons_daughters) \
            and not h.father and not h.paternal_grandfather and siblings:
        cases.append({"name": "Kalala",
                      "detail": "No child and no father: siblings inherit under Qur'an 4:12 / 4:176."})
    if (h.daughters or h.sons_daughters) and h.full_sisters and not h.sons \
            and not h.sons_sons and not h.father and not h.paternal_grandfather \
            and not h.full_brothers:
        cases.append({"name": "Asabah ma'a al-ghayr",
                      "detail": "Full sisters take the residue alongside daughters "
                                "(Sahih al-Bukhari 6736)."})
    excluded = [s for s in result.shares if s.status == "excluded"]
    if excluded:
        cases.append({"name": "Hajb (exclusion)",
                      "detail": "; ".join(f"{s.label}: {s.reason}" for s in excluded)})
    return cases


def smart_questions(h: Heirs, estate: Estate | None) -> list[dict[str, str]]:
    """Questions whose answer could change the result. Severity: high = the
    current result may be wrong; medium = confirm an assumption."""
    q: list[dict[str, str]] = []

    def add(question: str, why: str, severity: str = "medium") -> None:
        q.append({"question": question, "why": why, "severity": severity})

    add("Confirm: no other relatives beyond the entered fields survive "
        "(e.g. son's daughter's children, paternal uncles)?",
        "Unmodelled relatives can change the result; dhawu al-arham entered "
        "above use a simplified distribution needing scholarly review.", "high")
    add("Confirm: no heir is disqualified (e.g. killed the deceased), and there "
        "is no unborn, missing, adopted or step-child being counted as a child?",
        "Impediments and non-biological children change eligibility; ticking "
        "them in the impediments check refuses the calculation.", "high")
    if h.full_brothers or h.full_sisters:
        add("Are the brothers/sisters definitely full siblings (same father and mother)?",
            "Paternal half-siblings follow different rules and have their own "
            "fields; maternal half-siblings share equally instead of 2:1.", "high")
    if not (h.husband or h.wives):
        add("Is it confirmed that no spouse survives, or is that information missing?",
            "A surviving spouse takes 1/2, 1/4 or 1/8 before everyone else; "
            "missing information is not confirmed absence.")
    if not h.father and not h.mother:
        add("Is it confirmed that both parents predeceased, or is that unknown?",
            "A surviving parent always inherits and can exclude siblings.")
    if h.wives > 1:
        add("Were all wives married to the deceased at death, and is any unpaid "
            "mahr included in debts?",
            "Mahr owed is a debt paid before shares; a divorced wife does not inherit.")
    if estate and estate.bequest > 0:
        add("Is the bequest for a non-heir?",
            "A bequest in favour of an heir is not executed without the other "
            "heirs' consent after death.", "high")
    if estate and estate.gross() > 0 and estate.debts == 0 and estate.funeral_expenses == 0:
        add("Confirm there are really no debts or funeral expenses?",
            "Debts and funeral costs are paid before any share is calculated.")
    if h.daughters and not h.sons:
        add("Confirm there is no son and no son's son?",
            "A son converts daughters from fixed shares to residuary 2:1 and "
            "excludes all siblings.")
    return q


def risk_alerts(h: Heirs, result: Result) -> list[str]:
    alerts: list[str] = []
    if result.unallocated > 0:
        alerts.append(f"Unallocated surplus {result.unallocated}: scholarly review "
                      "required before distribution.")
    zero = [s.label for s in result.shares
            if s.status == "eligible" and s.group_share == 0]
    if zero:
        alerts.append("Eligible but receives nothing because fixed shares exhaust "
                      f"the estate: {', '.join(zero)}. Expect family dispute here; "
                      "show them the derivation.")
    if result.warnings:
        alerts.extend(result.warnings)
    return alerts


_COUNTERFACTUALS = [
    ("Add one son", lambda h: setattr(h, "sons", h.sons + 1)),
    ("Add one daughter", lambda h: setattr(h, "daughters", h.daughters + 1)),
    ("Father survives", lambda h: setattr(h, "father", True)),
    ("Father predeceases", lambda h: setattr(h, "father", False)),
    ("Mother survives", lambda h: setattr(h, "mother", True)),
    ("Mother predeceases", lambda h: setattr(h, "mother", False)),
    ("Add one full brother", lambda h: setattr(h, "full_brothers", h.full_brothers + 1)),
    ("Add one full sister", lambda h: setattr(h, "full_sisters", h.full_sisters + 1)),
    ("Add one maternal sibling", lambda h: setattr(h, "maternal_brothers", h.maternal_brothers + 1)),
]


def sensitivity(h: Heirs, base: Result, top: int = 5) -> list[dict]:
    """Rank single-fact changes by how much they move the distribution
    (share of the estate redistributed)."""
    base_map = {s.key: s.group_share for s in base.shares}
    ranked: list[dict] = []
    for label, mutate in _COUNTERFACTUALS:
        changed = copy.deepcopy(h)
        mutate(changed)
        if changed == h:
            continue
        try:
            alt = calculate(changed)
        except UnsupportedCase:
            continue
        alt_map = {s.key: s.group_share for s in alt.shares}
        keys = set(base_map) | set(alt_map)
        impact = sum((abs(alt_map.get(k, F(0)) - base_map.get(k, F(0))) for k in keys), F(0)) / 2
        biggest = max(keys, key=lambda k: abs(alt_map.get(k, F(0)) - base_map.get(k, F(0))),
                      default=None)
        ranked.append({
            "change": label,
            "impact": str(impact),
            "impact_percent_points": round(float(impact) * 100, 2),
            "biggest_mover": biggest,
            "biggest_from": str(base_map.get(biggest, F(0))) if biggest else "0",
            "biggest_to": str(alt_map.get(biggest, F(0))) if biggest else "0",
        })
    ranked.sort(key=lambda r: F(r["impact"]), reverse=True)
    return [r for r in ranked if F(r["impact"]) > 0][:top]


def plain_summary(result: Result) -> dict[str, str]:
    eligible = [s for s in result.shares if s.status == "eligible" and s.group_share > 0]
    excluded = [s for s in result.shares if s.status == "excluded"]
    en = " ".join(
        f"{s.label} receives {s.each} each ({float(s.each) * 100:.1f}%)."
        for s in eligible)
    if excluded:
        en += " Excluded: " + ", ".join(
            f"{s.label} ({s.reason.rstrip('.').lower()})" for s in excluded) + "."
    if result.adjustments:
        en += f" Adjustment applied: {', '.join(result.adjustments)}."
    ur = " ".join(
        f"{s.label} ko har ek ko {s.each} hissa milega ({float(s.each) * 100:.1f}%)."
        for s in eligible)
    if excluded:
        ur += " Mahroom (excluded): " + ", ".join(s.label for s in excluded) + "."
    if result.adjustments:
        ur += f" Adjustment lagi: {', '.join(result.adjustments)}."
    return {"english": en, "roman_urdu": ur}


def analyze(h: Heirs, estate: Estate | None = None) -> dict:
    result = calculate(h, estate)
    return {
        "named_cases": named_cases(h, result),
        "smart_questions": smart_questions(h, estate),
        "risk_alerts": risk_alerts(h, result),
        "sensitivity": sensitivity(h, result),
        "summary": plain_summary(result),
    }
