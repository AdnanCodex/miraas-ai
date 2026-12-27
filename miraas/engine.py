"""Miraas AI - symbolic inheritance reasoning engine (Hanafi, al-Sirajiyyah).

Authoritative calculation is done here, never by an LLM. All shares are exact
fractions.Fraction values. Unsupported or contradictory cases are refused
instead of guessed.

Supported heirs: husband OR wives (1-4), father, mother, paternal grandfather
(Abu Hanifa view: in father's place, excludes siblings), paternal and maternal
grandmothers (share 1/6), sons, daughters, son's sons, son's daughters,
full brothers/sisters, paternal half-brothers/sisters,
maternal half-brothers/sisters, and dhawu al-arham (daughter's children,
maternal grandfather, sister's children, paternal aunts, maternal
uncles/aunts) under a SIMPLIFIED Hanafi class-priority distribution
(male:female 2:1 within the nearest class; detailed tanzil/qaraba
differences require scholarly review and are flagged whenever they inherit).
Supported mechanisms: fixed shares (furud), residuary (asabah), exclusion
(hajb), reduction (hajb nuqsan), al-Umariyyatayn, Awl, Radd (spouse excluded
while other fixed-share heirs survive).
Munasakhat (ONE second death, simplified) lives in miraas/munasakhat.py.
NOT supported (refused / flagged, never silently calculated):
more than one successive death, son's daughter's children and other
unmodelled relatives, impediment cases (killer heir, religion difference,
adopted/step-child counted as child, unborn/missing heir — refused for
scholarly/legal review), other madhhabs, country-specific law.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from fractions import Fraction
from typing import Any

F = Fraction

REF_Q411 = "Qur'an 4:11"
REF_Q412 = "Qur'an 4:12"
REF_Q4176 = "Qur'an 4:176"
REF_RESIDUE = "Sahih al-Bukhari 6732; Sahih Muslim 1615"
REF_BEQUEST = "Sahih al-Bukhari 2742; Sahih Muslim 1628 (one-third limit)"
REF_FIQH = "Classical Hanafi fara'id (al-Sirajiyyah tradition); juristic principle, not a direct verse"
REF_ARHAM = ("Qur'an 8:75; classical Hanafi fara'id dhawu al-arham "
             "(simplified class-priority distribution; juristic principle)")
REF_GRANDMOTHER = ("Classical Hanafi fara'id (al-Sirajiyyah tradition), on the hadith of the "
                   "grandmother's sixth; juristic principle, not a direct verse")


class UnsupportedCase(ValueError):
    """Raised when the case is outside the validated subset or contradictory."""


@dataclass
class Heirs:
    husband: bool = False
    wives: int = 0
    father: bool = False
    mother: bool = False
    sons: int = 0
    daughters: int = 0
    full_brothers: int = 0
    full_sisters: int = 0
    maternal_brothers: int = 0
    maternal_sisters: int = 0
    paternal_grandfather: bool = False
    paternal_grandmother: bool = False
    maternal_grandmother: bool = False
    sons_sons: int = 0
    sons_daughters: int = 0
    paternal_brothers: int = 0
    paternal_sisters: int = 0
    # Dhawu al-arham (simplified Hanafi class priority, see module docstring)
    daughters_sons: int = 0
    daughters_daughters: int = 0
    maternal_grandfather: bool = False
    sisters_sons: int = 0
    sisters_daughters: int = 0
    paternal_aunts: int = 0
    maternal_uncles: int = 0
    maternal_aunts: int = 0
    # Impediments: if any is True the engine refuses (eligibility changes;
    # scholarly/legal review required) instead of guessing.
    heir_killed_deceased: bool = False
    heir_religion_differs: bool = False
    adopted_step_child_counted: bool = False
    unborn_or_missing_heir: bool = False
    # Presence flag for relatives still outside the engine (son's daughter's
    # children, paternal uncles, further successive deaths, ...): if True refuses,
    # because their presence can change the result.
    other_relatives_present: bool = False


@dataclass
class Estate:
    cash: float = 0
    bank: float = 0
    agricultural_land: float = 0
    residential_property: float = 0
    commercial_property: float = 0
    gold: float = 0
    other_assets: float = 0
    funeral_expenses: float = 0
    debts: float = 0
    unpaid_mahr: float = 0  # wife's unpaid mahr: a debt, paid before shares
    bequest: float = 0  # wasiyyah, assumed for a non-heir

    def gross(self) -> Fraction:
        total = (self.cash + self.bank + self.agricultural_land
                 + self.residential_property + self.commercial_property
                 + self.gold + self.other_assets)
        return F(str(total))


@dataclass
class Share:
    key: str
    label: str
    count: int
    group_share: Fraction = F(0)
    basis: str = ""
    reference: str = ""
    status: str = "eligible"  # eligible | excluded
    reason: str = ""

    @property
    def each(self) -> Fraction:
        return self.group_share / self.count if self.count else F(0)


@dataclass
class Result:
    shares: list[Share]
    trace: list[dict[str, str]]
    warnings: list[str] = field(default_factory=list)
    unallocated: Fraction = F(0)
    distributable: Fraction = F(0)
    estate_breakdown: dict[str, str] = field(default_factory=dict)
    adjustments: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "shares": [{
                "key": s.key, "label": s.label, "count": s.count,
                "group_share": str(s.group_share),
                "each_share": str(s.each),
                "each_percent": round(float(s.each) * 100, 4),
                "each_amount": str(s.each * self.distributable),
                "basis": s.basis, "reference": s.reference,
                "status": s.status, "reason": s.reason,
            } for s in self.shares],
            "trace": self.trace,
            "warnings": self.warnings,
            "adjustments": self.adjustments,
            "unallocated": str(self.unallocated),
            "distributable_estate": str(self.distributable),
            "estate_breakdown": self.estate_breakdown,
            "total_allocated": str(sum((s.group_share for s in self.shares), F(0))),
            "disclaimer": ("Preliminary educational guidance only. Verify with a "
                           "qualified scholar and legal adviser before distributing property."),
        }


def _validate(h: Heirs) -> None:
    counts = [h.wives, h.sons, h.daughters, h.full_brothers, h.full_sisters,
              h.maternal_brothers, h.maternal_sisters, h.sons_sons,
              h.sons_daughters, h.paternal_brothers, h.paternal_sisters,
              h.daughters_sons, h.daughters_daughters, h.sisters_sons,
              h.sisters_daughters, h.paternal_aunts, h.maternal_uncles,
              h.maternal_aunts]
    if any(not isinstance(c, int) or isinstance(c, bool) or c < 0 for c in counts):
        raise UnsupportedCase("Heir counts must be non-negative whole numbers.")
    if h.husband and h.wives:
        raise UnsupportedCase("Contradiction: a deceased cannot leave both a husband and wives.")
    if h.wives > 4:
        raise UnsupportedCase("More than four wives is outside the supported case; seek scholarly review.")
    impediments = [
        (h.heir_killed_deceased,
         "An heir killed the deceased: a killer heir's eligibility is barred/"
         "disputed and changes the whole distribution."),
        (h.heir_religion_differs,
         "An heir differs in religion from the deceased: eligibility changes "
         "under classical rules and applicable law."),
        (h.adopted_step_child_counted,
         "An adopted/step-child is counted as a child: adopted/step-children "
         "do not inherit as biological children in Hanafi fara'id."),
        (h.unborn_or_missing_heir,
         "An unborn or missing heir may exist: shares must be reserved and "
         "cannot be finalised yet."),
    ]
    for present, message in impediments:
        if present:
            raise UnsupportedCase(
                message + " Calculation refused; seek qualified scholarly/legal review.")
    if h.other_relatives_present:
        raise UnsupportedCase(
            "Other relatives (e.g. son's daughter's children, paternal uncles) "
            "or more than one successive death (Munasakhat beyond the simplified "
            "one-second-death section) are present but outside the supported "
            "heirs. Calculation refused; seek a scholarly calculation.")
    total = (int(h.husband) + h.wives + int(h.father) + int(h.mother) + h.sons
             + h.daughters + h.full_brothers + h.full_sisters
             + h.maternal_brothers + h.maternal_sisters
             + int(h.paternal_grandfather) + int(h.paternal_grandmother)
             + int(h.maternal_grandmother) + h.sons_sons + h.sons_daughters
             + h.paternal_brothers + h.paternal_sisters
             + h.daughters_sons + h.daughters_daughters
             + int(h.maternal_grandfather) + h.sisters_sons + h.sisters_daughters
             + h.paternal_aunts + h.maternal_uncles + h.maternal_aunts)
    if total == 0:
        raise UnsupportedCase("No heirs were entered. Missing information is not the same as confirmed absence.")


def _estate(estate: Estate | None, warnings: list[str], trace: list) -> tuple[Fraction, dict[str, str]]:
    if estate is None:
        return F(1), {"note": "No estate entered; shares are fractions of the whole estate."}
    values = [estate.cash, estate.bank, estate.agricultural_land, estate.residential_property,
              estate.commercial_property, estate.gold, estate.other_assets,
              estate.funeral_expenses, estate.debts, estate.unpaid_mahr, estate.bequest]
    if any(v < 0 for v in values):
        raise UnsupportedCase("Estate values cannot be negative.")
    gross = estate.gross()
    funeral = F(str(estate.funeral_expenses))
    mahr = F(str(estate.unpaid_mahr))
    debts = F(str(estate.debts)) + mahr  # unpaid mahr is a debt
    after = gross - funeral - debts
    if after < 0:
        warnings.append("Funeral expenses and debts exceed the gross estate; nothing remains for heirs.")
        after = F(0)
    bequest = F(str(estate.bequest))
    cap = after / 3
    applied = bequest
    if bequest > cap:
        applied = cap
        warnings.append(
            f"Bequest exceeds one-third of the estate after funeral costs and debts; "
            f"capped at {cap}. The excess needs the heirs' consent after death.")
    distributable = after - applied
    trace.append({"rule": "ESTATE-ORDER",
                  "derivation": "Funeral expenses, then debts (including unpaid mahr), then bequest (max one-third), then heirs.",
                  "reference": f"{REF_Q411}; {REF_Q412}; {REF_BEQUEST}"})
    breakdown = {"gross": str(gross), "funeral_expenses": str(funeral), "debts": str(debts),
                 "unpaid_mahr": str(mahr),
                 "bequest_requested": str(bequest), "bequest_applied": str(applied),
                 "distributable": str(distributable)}
    return distributable, breakdown


def calculate(h: Heirs, estate: Estate | None = None) -> Result:
    """Forward-chaining rule engine: facts -> eligibility/exclusion -> fixed
    shares -> residuary -> Awl/Radd constraint repair -> exact result."""
    _validate(h)
    trace: list[dict[str, str]] = []
    warnings: list[str] = []
    adjustments: list[str] = []

    def step(rule: str, derivation: str, reference: str) -> None:
        trace.append({"rule": rule, "derivation": derivation, "reference": reference})

    descendant = bool(h.sons or h.daughters or h.sons_sons or h.sons_daughters)
    male_descendant = bool(h.sons or h.sons_sons)
    female_descendant = bool(h.daughters or h.sons_daughters)
    siblings_total = (h.full_brothers + h.full_sisters + h.maternal_brothers
                      + h.maternal_sisters + h.paternal_brothers + h.paternal_sisters)
    spouse_share = F(0)
    shares: dict[str, Share] = {}

    def add(key, label, count, share=F(0), basis="", reference="", status="eligible", reason=""):
        if count:
            shares[key] = Share(key, label, count, share, basis, reference, status, reason)
        return shares.get(key)

    def excluded(key, label, count, blocker, reference):
        add(key, label, count, F(0), "", reference, "excluded",
            f"Excluded (hajb) by {blocker}.")

    step("FACTS", f"descendant={descendant}, sons={h.sons}, daughters={h.daughters}, "
                  f"son's sons={h.sons_sons}, son's daughters={h.sons_daughters}, "
                  f"father={h.father}, mother={h.mother}, "
                  f"paternal grandfather={h.paternal_grandfather}, siblings={siblings_total}.",
         "User-confirmed family facts")

    # --- Spouse (fixed; reduced by any descendant) ----------------------
    if h.husband:
        spouse_share = F(1, 4) if descendant else F(1, 2)
        add("husband", "Husband", 1, spouse_share,
            "1/4 with a descendant" if descendant else "1/2 with no descendant", REF_Q412)
        step("SPOUSE-HUSBAND", f"Husband fixed share = {spouse_share}.", REF_Q412)
    if h.wives:
        spouse_share = F(1, 8) if descendant else F(1, 4)
        add("wives", "Wife" if h.wives == 1 else "Wives (shared equally)", h.wives,
            spouse_share, ("1/8 shared" if descendant else "1/4 shared") + " by wives", REF_Q412)
        step("SPOUSE-WIVES", f"Wives collectively = {spouse_share}, split equally.", REF_Q412)

    # --- Mother (fixed; reduction + Umariyyatayn with father only) ------
    umari = bool((h.husband or h.wives) and h.father and h.mother
                 and not descendant and siblings_total <= 1)
    if h.mother:
        if descendant or siblings_total >= 2:
            m = F(1, 6)
            basis = ("1/6: descendant present" if descendant
                     else "1/6: two or more siblings reduce the mother")
            step("MOTHER-REDUCED", "Mother = 1/6 (hajb nuqsan).", REF_Q411)
        elif umari:
            m = (1 - spouse_share) / 3
            basis = "1/3 of the remainder after the spouse (al-Umariyyatayn)"
            adjustments.append("al-Umariyyatayn")
            step("UMARIYYATAYN", f"Mother = 1/3 x (1 - {spouse_share}) = {m}.",
                 f"{REF_Q411}; ruling of Umar ibn al-Khattab, followed by the Hanafi school")
        elif (h.husband or h.wives) and h.paternal_grandfather and not h.father:
            # Abu Hanifa / Muhammad: with grandfather (not father) the mother
            # takes 1/3 of the whole estate, not 1/3 of the remainder.
            m = F(1, 3)
            basis = ("1/3 of the whole estate with spouse and paternal grandfather "
                     "(Abu Hanifa / Muhammad view; not al-Umariyyatayn)")
            step("MOTHER-THIRD-WHOLE",
                 "Mother = 1/3 of the whole estate (grandfather present, father absent).",
                 f"{REF_Q411}; {REF_FIQH}")
        else:
            m = F(1, 3)
            basis = "1/3: no descendant and fewer than two siblings"
            step("MOTHER-THIRD", "Mother = 1/3.", REF_Q411)
        add("mother", "Mother", 1, m, basis, REF_Q411)

    # --- Daughters (fixed only when no son) -----------------------------
    if h.daughters and not h.sons:
        d = F(1, 2) if h.daughters == 1 else F(2, 3)
        add("daughters", "Daughter" if h.daughters == 1 else "Daughters (shared equally)",
            h.daughters, d, "1/2 for one daughter, no son" if h.daughters == 1
            else "2/3 shared by two or more daughters, no son", REF_Q411)
        step("DAUGHTERS-FIXED", f"Daughters collectively = {d}.", REF_Q411)

    # --- Son's daughters (fixed / excluded; residuary with son's son) ---
    if h.sons_daughters:
        if h.sons:
            excluded("sons_daughters", "Son's daughter(s)", h.sons_daughters, "a son", REF_Q411)
            step("HAJB-SONS-DAUGHTERS", "Son's daughters excluded by a son.", REF_Q411)
        elif h.sons_sons:
            pass  # residuary with son's sons, handled below
        elif h.daughters >= 2:
            excluded("sons_daughters", "Son's daughter(s)", h.sons_daughters,
                     "two or more daughters (2/3 complete)", REF_Q411)
            step("HAJB-SONS-DAUGHTERS",
                 "Son's daughters excluded: daughters already take the full 2/3.", REF_Q411)
        elif h.daughters == 1:
            add("sons_daughters", "Son's daughter(s) (shared equally)", h.sons_daughters,
                F(1, 6), "1/6 shared, completing 2/3 with one daughter", REF_Q411)
            step("SONS-DAUGHTERS-SIXTH",
                 "Son's daughters collectively = 1/6, completing 2/3 with one daughter.",
                 REF_Q411)
        else:
            d = F(1, 2) if h.sons_daughters == 1 else F(2, 3)
            add("sons_daughters",
                "Son's daughter" if h.sons_daughters == 1
                else "Son's daughters (shared equally)",
                h.sons_daughters, d,
                "1/2 for one son's daughter, no son or daughter" if h.sons_daughters == 1
                else "2/3 shared by two or more son's daughters, no son or daughter",
                REF_Q411)
            step("SONS-DAUGHTERS-FIXED", f"Son's daughters collectively = {d}.", REF_Q411)
    if h.sons_sons and h.sons:
        excluded("sons_sons", "Son's son(s)", h.sons_sons, "a son", REF_Q411)
        step("HAJB-SONS-SONS", "Son's sons excluded by a son.", REF_Q411)

    # --- Father (1/6 with descendant; + residue if no male descendant) --
    if h.father:
        if descendant:
            add("father", "Father", 1, F(1, 6),
                "1/6 with a descendant"
                + ("; also takes residue (female descendants only)"
                   if not male_descendant else ""),
                REF_Q411)
            step("FATHER-SIXTH", "Father fixed share = 1/6.", REF_Q411)
        else:
            add("father", "Father", 1, F(0), "Residuary (asabah): no descendant", REF_RESIDUE)

    # --- Paternal grandfather (Abu Hanifa: in father's place) -----------
    grandfather_active = bool(h.paternal_grandfather and not h.father)
    if h.paternal_grandfather and h.father:
        excluded("paternal_grandfather", "Paternal grandfather", 1, "the father", REF_FIQH)
        step("HAJB-GRANDFATHER", "Paternal grandfather excluded by the father.", REF_FIQH)
    elif grandfather_active:
        if descendant:
            add("paternal_grandfather", "Paternal grandfather", 1, F(1, 6),
                "1/6 with a descendant (grandfather in father's place, Abu Hanifa view)"
                + ("; also takes residue (female descendants only)"
                   if not male_descendant else ""),
                REF_FIQH)
            step("GRANDFATHER-SIXTH", "Paternal grandfather fixed share = 1/6.", REF_FIQH)
        else:
            add("paternal_grandfather", "Paternal grandfather", 1, F(0),
                "Residuary (asabah) in father's place, Abu Hanifa view", REF_FIQH)

    # --- Grandmothers (eligible ones share 1/6 collectively) ------------
    pat_gm_blocker = "the father" if h.father else ("the mother" if h.mother else None)
    mat_gm_blocker = "the mother" if h.mother else None
    eligible_gms = []
    if h.paternal_grandmother and not pat_gm_blocker:
        eligible_gms.append("paternal_grandmother")
    if h.maternal_grandmother and not mat_gm_blocker:
        eligible_gms.append("maternal_grandmother")
    gm_share = F(1, 6) / len(eligible_gms) if eligible_gms else F(0)
    if h.paternal_grandmother:
        if pat_gm_blocker:
            excluded("paternal_grandmother", "Paternal grandmother", 1, pat_gm_blocker,
                     REF_GRANDMOTHER)
        else:
            add("paternal_grandmother", "Paternal grandmother", 1, gm_share,
                "Grandmother's sixth, shared equally among eligible grandmothers"
                if len(eligible_gms) > 1 else "Grandmother's sixth (1/6)",
                REF_GRANDMOTHER)
    if h.maternal_grandmother:
        if mat_gm_blocker:
            excluded("maternal_grandmother", "Maternal grandmother", 1, mat_gm_blocker,
                     REF_GRANDMOTHER)
        else:
            add("maternal_grandmother", "Maternal grandmother", 1, gm_share,
                "Grandmother's sixth, shared equally among eligible grandmothers"
                if len(eligible_gms) > 1 else "Grandmother's sixth (1/6)",
                REF_GRANDMOTHER)
    if eligible_gms:
        step("GRANDMOTHERS-SIXTH",
             f"Eligible grandmothers share 1/6 collectively ({gm_share} each).",
             REF_GRANDMOTHER)
    if (h.paternal_grandmother and pat_gm_blocker) or (h.maternal_grandmother and mat_gm_blocker):
        step("HAJB-GRANDMOTHERS", "Excluded grandmother(s) blocked by a nearer parent.",
             REF_GRANDMOTHER)

    # --- Sibling exclusion (hajb) ---------------------------------------
    def sibling_blocker(full=True):
        if h.sons:
            return "a son"
        if h.sons_sons:
            return "a son's son"
        if h.father:
            return "the father"
        if grandfather_active:
            return "the paternal grandfather"
        return None

    full_blocker = sibling_blocker()
    maternal_blocker = ("a descendant" if descendant else
                        "the father" if h.father else
                        "the paternal grandfather" if grandfather_active else None)
    # Full sisters as residuary with female descendants exclude paternal siblings.
    full_sisters_maa = bool(h.full_sisters and female_descendant and not full_blocker
                            and not h.full_brothers)
    paternal_blocker = full_blocker or ("a full brother" if h.full_brothers else None) \
        or ("full sister(s) as residuary with daughters" if full_sisters_maa else None)

    if h.full_brothers or h.full_sisters:
        if full_blocker:
            excluded("full_brothers", "Full brother(s)", h.full_brothers, full_blocker, REF_Q4176)
            excluded("full_sisters", "Full sister(s)", h.full_sisters, full_blocker, REF_Q4176)
            step("HAJB-FULL-SIBLINGS", f"Full siblings excluded by {full_blocker}.", REF_Q4176)

    if h.maternal_brothers or h.maternal_sisters:
        if maternal_blocker:
            excluded("maternal_brothers", "Maternal half-brother(s)",
                     h.maternal_brothers, maternal_blocker, REF_Q412)
            excluded("maternal_sisters", "Maternal half-sister(s)",
                     h.maternal_sisters, maternal_blocker, REF_Q412)
            step("HAJB-MATERNAL", f"Maternal siblings excluded by {maternal_blocker}.", REF_Q412)
        else:
            n = h.maternal_brothers + h.maternal_sisters
            total_m = F(1, 6) if n == 1 else F(1, 3)
            add("maternal_brothers", "Maternal half-brother(s)", h.maternal_brothers,
                total_m * h.maternal_brothers / n,
                "Maternal siblings share equally, male and female alike", REF_Q412)
            add("maternal_sisters", "Maternal half-sister(s)", h.maternal_sisters,
                total_m * h.maternal_sisters / n,
                "Maternal siblings share equally, male and female alike", REF_Q412)
            step("MATERNAL-FIXED", f"Maternal siblings collectively = {total_m}, split equally.",
                 REF_Q412)

    # Full sisters fixed (no female descendant, no full brother, not blocked)
    if h.full_sisters and not full_blocker and not h.full_brothers and not female_descendant:
        s = F(1, 2) if h.full_sisters == 1 else F(2, 3)
        add("full_sisters", "Full sister" if h.full_sisters == 1
            else "Full sisters (shared equally)", h.full_sisters, s,
            "1/2 for one full sister" if h.full_sisters == 1
            else "2/3 shared by two or more full sisters", REF_Q4176)
        step("FULL-SISTERS-FIXED", f"Full sisters collectively = {s}.", REF_Q4176)

    # Paternal half-siblings: exclusion, then sisters' fixed share.
    if h.paternal_brothers or h.paternal_sisters:
        if paternal_blocker:
            excluded("paternal_brothers", "Paternal half-brother(s)",
                     h.paternal_brothers, paternal_blocker, REF_Q4176)
            excluded("paternal_sisters", "Paternal half-sister(s)",
                     h.paternal_sisters, paternal_blocker, REF_Q4176)
            step("HAJB-PATERNAL-SIBLINGS",
                 f"Paternal half-siblings excluded by {paternal_blocker}.", REF_Q4176)
        elif (h.paternal_sisters and not h.paternal_brothers
              and not female_descendant):
            if h.full_sisters == 0:
                s = F(1, 2) if h.paternal_sisters == 1 else F(2, 3)
                add("paternal_sisters",
                    "Paternal half-sister" if h.paternal_sisters == 1
                    else "Paternal half-sisters (shared equally)",
                    h.paternal_sisters, s,
                    "1/2 for one paternal half-sister, no full sister"
                    if h.paternal_sisters == 1 else
                    "2/3 shared by two or more paternal half-sisters, no full sister",
                    REF_Q4176)
                step("PATERNAL-SISTERS-FIXED",
                     f"Paternal half-sisters collectively = {s}.", REF_Q4176)
            elif h.full_sisters == 1:
                add("paternal_sisters", "Paternal half-sister(s) (shared equally)",
                    h.paternal_sisters, F(1, 6),
                    "1/6 shared, completing 2/3 with one full sister", REF_Q4176)
                step("PATERNAL-SISTERS-SIXTH",
                     "Paternal half-sisters collectively = 1/6, completing 2/3 "
                     "with one full sister.", REF_Q4176)
            else:
                excluded("paternal_sisters", "Paternal half-sister(s)", h.paternal_sisters,
                         "two or more full sisters (2/3 complete)", REF_Q4176)
                step("HAJB-PATERNAL-SISTERS",
                     "Paternal half-sisters excluded: full sisters already take 2/3.",
                     REF_Q4176)


    # --- Dhawu al-arham (simplified Hanafi class priority) --------------
    # They inherit only when no fixed-share heir (except spouse) and no
    # residuary heir survives. Nearest class only; male:female = 2:1 within
    # the class. Detailed tanzil/qaraba differences are NOT modelled.
    arham_classes = [
        [("daughters_sons", "Daughter's son(s)", h.daughters_sons, 2),
         ("daughters_daughters", "Daughter's daughter(s)", h.daughters_daughters, 1)],
        [("maternal_grandfather", "Maternal grandfather",
          int(h.maternal_grandfather), 1)],
        [("sisters_sons", "Sister's son(s)", h.sisters_sons, 2),
         ("sisters_daughters", "Sister's daughter(s)", h.sisters_daughters, 1)],
        [("paternal_aunts", "Paternal aunt(s)", h.paternal_aunts, 1),
         ("maternal_uncles", "Maternal uncle(s)", h.maternal_uncles, 2),
         ("maternal_aunts", "Maternal aunt(s)", h.maternal_aunts, 1)],
    ]
    arham_present = any(count for cls in arham_classes for _k, _l, count, _w in cls)
    primary_non_spouse = bool(
        h.father or h.mother or h.paternal_grandfather or h.paternal_grandmother
        or h.maternal_grandmother or descendant or siblings_total)
    arham_eligible: list[tuple[str, str, int, int]] = []
    if arham_present:
        if primary_non_spouse:
            for cls in arham_classes:
                for key, label, count, _w in cls:
                    if count:
                        add(key, label, count, F(0), "", REF_ARHAM, "excluded",
                            "Excluded: a fixed-share or residuary heir survives; "
                            "dhawu al-arham inherit only when none survives "
                            "(except a spouse).")
            step("HAJB-ARHAM",
                 "Dhawu al-arham excluded: fixed/residuary heir present.", REF_ARHAM)
        else:
            nearest = next(i for i, cls in enumerate(arham_classes)
                           if any(c for _k, _l, c, _w in cls))
            for i, cls in enumerate(arham_classes):
                for key, label, count, weight in cls:
                    if not count:
                        continue
                    if i == nearest:
                        arham_eligible.append((key, label, count, weight))
                        add(key, label, count, F(0),
                            "Dhawu al-arham (nearest class; simplified Hanafi "
                            "distribution, male:female = 2:1)", REF_ARHAM)
                    else:
                        add(key, label, count, F(0), "", REF_ARHAM, "excluded",
                            "Excluded: a nearer dhawu al-arham class survives "
                            "(class priority).")
            warnings.append(
                "Dhawu al-arham distribution is simplified (nearest class, "
                "male:female = 2:1). Detailed Hanafi tanzil/qaraba differences "
                "require qualified scholarly review before distributing.")
            step("ARHAM-CLASS",
                 f"Dhawu al-arham class {nearest + 1} inherits the remainder "
                 f"after any spouse share (simplified distribution).", REF_ARHAM)

    fixed_total = sum((s.group_share for s in shares.values()), F(0))
    step("FIXED-TOTAL", f"Sum of fixed shares = {fixed_total}.",
         "Constraint check: shares must total 1")

    # --- Residuary (asabah) priority ------------------------------------
    residue = F(1) - fixed_total
    residuary: list[tuple[str, str, int, int]] = []
    if h.sons:
        residuary = [("sons", "Son(s)", h.sons, 2)]
        if h.daughters:
            residuary.append(("daughters", "Daughter(s)", h.daughters, 1))
        step("ASABAH-SONS", "Sons are residuary; daughters share with them, male:female = 2:1.",
             f"{REF_Q411}; {REF_RESIDUE}")
    elif h.sons_sons:
        residuary = [("sons_sons", "Son's son(s)", h.sons_sons, 2)]
        if h.sons_daughters:
            residuary.append(("sons_daughters", "Son's daughter(s)", h.sons_daughters, 1))
        step("ASABAH-SONS-SONS",
             "Son's sons are residuary like sons; son's daughters share 2:1.",
             f"{REF_Q411}; {REF_RESIDUE}")
    elif h.father:
        residuary = [("father", "Father", 1, 1)]
        step("ASABAH-FATHER",
             "Father takes the residue (with 1/6 first if female descendants only).",
             REF_RESIDUE)
    elif grandfather_active:
        residuary = [("paternal_grandfather", "Paternal grandfather", 1, 1)]
        step("ASABAH-GRANDFATHER",
             "Paternal grandfather takes the residue in father's place "
             "(with 1/6 first if female descendants only).", REF_FIQH)
    elif h.full_brothers:
        residuary = [("full_brothers", "Full brother(s)", h.full_brothers, 2)]
        if h.full_sisters:
            residuary.append(("full_sisters", "Full sister(s)", h.full_sisters, 1))
        step("ASABAH-FULL-BROTHERS", "Full brothers are residuary; full sisters share 2:1.",
             f"{REF_Q4176}; {REF_RESIDUE}")
    elif full_sisters_maa:
        residuary = [("full_sisters", "Full sister(s)", h.full_sisters, 1)]
        step("ASABAH-SISTERS-WITH-DAUGHTERS",
             "Full sisters take the residue alongside daughters/son's daughters "
             "(asabah ma'a al-ghayr).",
             "Sahih al-Bukhari 6736 (judgment of Ibn Mas'ud)")
    elif h.paternal_brothers:
        residuary = [("paternal_brothers", "Paternal half-brother(s)", h.paternal_brothers, 2)]
        if h.paternal_sisters:
            residuary.append(("paternal_sisters", "Paternal half-sister(s)",
                              h.paternal_sisters, 1))
        step("ASABAH-PATERNAL-BROTHERS",
             "Paternal half-brothers are residuary; paternal half-sisters share 2:1.",
             f"{REF_Q4176}; {REF_RESIDUE}")
    elif h.paternal_sisters and female_descendant and not h.full_sisters:
        residuary = [("paternal_sisters", "Paternal half-sister(s)", h.paternal_sisters, 1)]
        step("ASABAH-PATERNAL-SISTERS-WITH-DAUGHTERS",
             "Paternal half-sisters take the residue alongside daughters/son's daughters "
             "(asabah ma'a al-ghayr).",
             "Sahih al-Bukhari 6736 (judgment of Ibn Mas'ud), applied by analogy in Hanafi fara'id")

    unallocated = F(0)
    if fixed_total > 1:
        adjustments.append("Awl")
        for s in shares.values():
            if s.status == "eligible":
                s.group_share = s.group_share / fixed_total
                s.basis += f"; reduced by Awl (base raised from {fixed_total})"
        for key, label, count, _w in residuary:
            if key not in shares:
                add(key, label, count, F(0), "Residuary, but Awl leaves no residue",
                    REF_RESIDUE, "eligible", "No residue remains after Awl.")
        step("AWL", f"Fixed shares {fixed_total} exceed the estate; every fixed share "
                    f"is divided by {fixed_total}.", REF_FIQH)
    elif residue == 0 and residuary:
        for key, label, count, _w in residuary:
            if key not in shares:
                add(key, label, count, F(0), "Residuary, but fixed shares exhaust the estate",
                    REF_RESIDUE, "eligible", "Nothing remains after the fixed shares.")
        step("RESIDUE-ZERO", "Fixed shares exhaust the estate; residuary heir receives nothing.",
             REF_RESIDUE)
    elif residue > 0 and residuary:
        total_weight = sum(w * c for _k, _l, c, w in residuary)
        for key, label, count, weight in residuary:
            portion = residue * F(weight * count, total_weight)
            if key in shares:  # father/grandfather 1/6 + residue
                shares[key].group_share += portion
                shares[key].basis += f" + residue {portion}"
            else:
                basis = ("Residue, male:female = 2:1" if len(residuary) > 1
                         else "Residue (asabah)")
                add(key, label, count, portion, basis,
                    REF_Q411 if key in ("sons", "daughters", "sons_sons", "sons_daughters")
                    else REF_RESIDUE)
        step("RESIDUE-ALLOCATED", f"Residue {residue} allocated to residuary heirs.", REF_RESIDUE)
    elif residue > 0 and arham_eligible:
        total_weight = sum(w * c for _k, _l, c, w in arham_eligible)
        for key, _label, count, weight in arham_eligible:
            shares[key].group_share = residue * F(weight * count, total_weight)
        adjustments.append("Dhawu al-arham (simplified)")
        step("ARHAM-ALLOCATED",
             f"Remainder {residue} allocated to dhawu al-arham "
             f"(simplified, male:female = 2:1).", REF_ARHAM)
    elif residue > 0:
        radd_keys = [k for k, s in shares.items()
                     if s.status == "eligible" and k not in ("husband", "wives")
                     and s.group_share > 0]
        if radd_keys:
            adjustments.append("Radd")
            base = sum((shares[k].group_share for k in radd_keys), F(0))
            for k in radd_keys:
                extra = residue * shares[k].group_share / base
                shares[k].group_share += extra
                shares[k].basis += f"; surplus returned by Radd (+{extra})"
            step("RADD", f"Surplus {residue} returned proportionally to fixed-share heirs "
                         f"except the spouse.", REF_FIQH)
        else:
            unallocated = residue
            warnings.append(
                f"Surplus {residue} remains with only a spouse (or no fixed-share heir) surviving. "
                "Its destination is a matter of scholarly difference (later Hanafi fatwa / bayt al-mal); "
                "the engine leaves it unallocated for qualified review.")
            step("UNALLOCATED", f"Surplus {residue} left unallocated for scholarly review.", REF_FIQH)

    distributable, breakdown = _estate(estate, warnings, trace)
    ordered = [shares[k] for k in
               ("husband", "wives", "father", "mother", "paternal_grandfather",
                "paternal_grandmother", "maternal_grandmother", "sons", "daughters",
                "sons_sons", "sons_daughters", "full_brothers", "full_sisters",
                "paternal_brothers", "paternal_sisters",
                "maternal_brothers", "maternal_sisters",
                "daughters_sons", "daughters_daughters", "maternal_grandfather",
                "sisters_sons", "sisters_daughters", "paternal_aunts",
                "maternal_uncles", "maternal_aunts")
               if k in shares]
    total = sum((s.group_share for s in ordered), F(0))
    assert total + unallocated == 1, f"constraint violated: {total} + {unallocated} != 1"
    step("VERIFY", f"Total allocated {total} + unallocated {unallocated} = 1. Constraint satisfied.",
         "Exact fractional arithmetic (Python Fractions)")
    return Result(ordered, trace, warnings, unallocated, distributable, breakdown, adjustments)


def explain_why(h: Heirs, key: str) -> str:
    """Backward-chaining style answer: prove or refute eligibility for one heir class."""
    result = calculate(h)
    for s in result.shares:
        if s.key == key:
            if s.status == "excluded":
                return f"{s.label}: excluded. {s.reason} Reference: {s.reference}."
            return (f"{s.label}: eligible, each {s.each} of the distributable estate. "
                    f"Basis: {s.basis}. Reference: {s.reference}.")
    return f"No {key} was entered in the family facts, so no share is derived."
