"""Munasakhat (two successive deaths) — SIMPLIFIED, labelled.

One heir from the first distribution dies before the estate is divided.
That heir's individual share (``each``; if the heir class has count > 1,
exactly ONE person's share) is redistributed among the second deceased's
own heirs using the same Hanafi engine. Final shares are exact Fractions
of the original distributable estate and total 1 (plus any unallocated
surplus carried through proportionally, with a warning).

Limits (refused/flagged, never guessed): only ONE second death; no funeral
costs, debts or wasiyyah at the second stage; the second family must be
entered relative to the second deceased. Scholarly review is required
before any real distribution.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from fractions import Fraction

from .engine import Estate, Heirs, Result, Share, UnsupportedCase, calculate

F = Fraction


@dataclass
class MunasakhatResult:
    first: Result
    second: Result
    deceased_key: str
    deceased_label: str
    deceased_share: Fraction  # one person's share of the original estate
    final_shares: list[Share]
    unallocated: Fraction = F(0)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "deceased_key": self.deceased_key,
            "deceased_label": self.deceased_label,
            "deceased_share": str(self.deceased_share),
            "final_shares": [{
                "key": s.key, "label": s.label, "count": s.count,
                "group_share": str(s.group_share),
                "each_share": str(s.each),
                "each_percent": round(float(s.each) * 100, 4),
                "basis": s.basis, "reference": s.reference,
                "status": s.status, "reason": s.reason,
            } for s in self.final_shares],
            "unallocated": str(self.unallocated),
            "total_allocated": str(sum((s.group_share for s in self.final_shares), F(0))),
            "warnings": self.warnings,
            "disclaimer": ("Simplified Munasakhat (one second death, no second-stage "
                           "debts/wasiyat). Preliminary educational guidance only; "
                           "qualified scholarly and legal verification required."),
        }


def munasakhat(first_heirs: Heirs, deceased_heir_key: str,
               second_heirs: Heirs, estate: Estate | None = None) -> MunasakhatResult:
    """Redistribute one first-stage heir's share among their own heirs."""
    first = calculate(first_heirs, estate)
    deceased = next((s for s in first.shares if s.key == deceased_heir_key), None)
    if deceased is None:
        raise UnsupportedCase(
            f"Munasakhat refused: '{deceased_heir_key}' is not among the first "
            "distribution's heirs.")
    if deceased.status == "excluded" or deceased.each == 0:
        raise UnsupportedCase(
            f"Munasakhat refused: {deceased.label} receives nothing in the first "
            f"distribution ({deceased.reason or deceased.basis}), so there is no "
            "share to redistribute.")
    share = deceased.each  # ONE person's share, even if count > 1
    second = calculate(second_heirs)  # fractions of the deceased heir's share

    final: list[Share] = []
    for s in first.shares:
        if s.key == deceased_heir_key:
            if s.count > 1:  # remaining members of the class keep their shares
                final.append(Share(
                    s.key, s.label, s.count - 1, s.group_share - share,
                    s.basis + " (one member deceased; share redistributed below)",
                    s.reference, s.status, s.reason))
            continue
        final.append(Share(s.key, s.label, s.count, s.group_share,
                           s.basis, s.reference, s.status, s.reason))
    for s in second.shares:
        final.append(Share(
            f"second:{s.key}", f"Second death — {s.label}", s.count,
            s.group_share * share,
            f"{s.group_share} of {deceased.label}'s {share} share. {s.basis}",
            s.reference, s.status, s.reason))

    unallocated = first.unallocated + share * second.unallocated
    warnings = list(first.warnings) + list(second.warnings)
    warnings.append(
        "Simplified Munasakhat: one second death only; no funeral costs, debts "
        "or wasiyyat at the second stage. Scholarly review required.")
    if first.unallocated or second.unallocated:
        warnings.append(
            "Unallocated surplus carried through proportionally; its destination "
            "needs qualified scholarly review.")
    total = sum((s.group_share for s in final), F(0))
    assert total + unallocated == 1, f"munasakhat constraint violated: {total} + {unallocated} != 1"
    return MunasakhatResult(first, second, deceased_heir_key, deceased.label,
                            share, final, unallocated, warnings)
