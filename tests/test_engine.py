"""Verified test cases. Expected values are classical fara'id results,
cross-checked against Qur'an 4:11, 4:12, 4:176 and standard Hanafi examples.
Run: python -m pytest tests/ -q   (or: python tests/test_engine.py)
"""
import sys
from fractions import Fraction as F
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from miraas import Estate, Heirs, UnsupportedCase, analyze, calculate, munasakhat  # noqa: E402
from miraas.family import FamilyKB, Person  # noqa: E402


def share(result, key):
    return next(s for s in result.shares if s.key == key)


def test_umariyyah_husband():
    r = calculate(Heirs(husband=True, mother=True, father=True))
    assert share(r, "husband").group_share == F(1, 2)
    assert share(r, "mother").group_share == F(1, 6)   # 1/3 of remainder
    assert share(r, "father").group_share == F(1, 3)


def test_umariyyah_wife():
    r = calculate(Heirs(wives=1, mother=True, father=True))
    assert share(r, "wives").group_share == F(1, 4)
    assert share(r, "mother").group_share == F(1, 4)
    assert share(r, "father").group_share == F(1, 2)


def test_wife_son_daughter_residue_2_to_1():
    r = calculate(Heirs(wives=1, sons=1, daughters=1))
    assert share(r, "wives").group_share == F(1, 8)
    assert share(r, "sons").group_share == F(7, 12)
    assert share(r, "daughters").group_share == F(7, 24)


def test_daughter_mother_father():
    r = calculate(Heirs(daughters=1, mother=True, father=True))
    assert share(r, "daughters").group_share == F(1, 2)
    assert share(r, "mother").group_share == F(1, 6)
    assert share(r, "father").group_share == F(1, 3)  # 1/6 + residue


def test_awl_husband_two_full_sisters():
    r = calculate(Heirs(husband=True, full_sisters=2))
    assert "Awl" in r.adjustments
    assert share(r, "husband").group_share == F(3, 7)
    assert share(r, "full_sisters").group_share == F(4, 7)
    assert share(r, "full_sisters").each == F(2, 7)


def test_awl_wife_daughters_parents():
    r = calculate(Heirs(wives=1, daughters=2, father=True, mother=True))
    # fixed: 1/8 + 2/3 + 1/6 + 1/6 = 27/24 -> base raised to 27
    assert share(r, "wives").group_share == F(3, 27)
    assert share(r, "daughters").group_share == F(16, 27)
    assert share(r, "father").group_share == F(4, 27)
    assert share(r, "mother").group_share == F(4, 27)


def test_radd_daughter_mother():
    r = calculate(Heirs(daughters=1, mother=True))
    assert "Radd" in r.adjustments
    assert share(r, "daughters").group_share == F(3, 4)
    assert share(r, "mother").group_share == F(1, 4)


def test_radd_excludes_spouse():
    r = calculate(Heirs(wives=1, daughters=1))
    assert share(r, "wives").group_share == F(1, 8)
    assert share(r, "daughters").group_share == F(7, 8)


def test_son_excludes_siblings():
    r = calculate(Heirs(sons=1, mother=True, full_brothers=1, maternal_sisters=1))
    assert share(r, "mother").group_share == F(1, 6)
    assert share(r, "sons").group_share == F(5, 6)
    assert share(r, "full_brothers").status == "excluded"
    assert share(r, "maternal_sisters").status == "excluded"


def test_maternal_siblings_equal_and_radd():
    r = calculate(Heirs(husband=True, maternal_brothers=1, maternal_sisters=1))
    assert share(r, "husband").group_share == F(1, 2)
    assert share(r, "maternal_brothers").group_share == F(1, 4)
    assert share(r, "maternal_sisters").group_share == F(1, 4)


def test_full_sister_residue_with_daughter():
    r = calculate(Heirs(daughters=1, full_sisters=1))
    assert share(r, "daughters").group_share == F(1, 2)
    assert share(r, "full_sisters").group_share == F(1, 2)


def test_mother_reduced_by_two_siblings_even_if_excluded():
    r = calculate(Heirs(father=True, mother=True, full_brothers=2))
    assert share(r, "mother").group_share == F(1, 6)
    assert share(r, "father").group_share == F(5, 6)
    assert share(r, "full_brothers").status == "excluded"


def test_sole_spouse_surplus_unallocated():
    r = calculate(Heirs(wives=1))
    assert share(r, "wives").group_share == F(1, 4)
    assert r.unallocated == F(3, 4)
    assert r.warnings


def test_estate_order_and_bequest_cap():
    estate = Estate(cash=900_000, funeral_expenses=0, debts=0, bequest=600_000)
    r = calculate(Heirs(sons=1), estate)
    assert r.distributable == F(600_000)  # bequest capped at 1/3 of 900k
    assert any("one-third" in w for w in r.warnings)


def test_refuses_contradiction_and_unsupported():
    for bad in (Heirs(husband=True, wives=1), Heirs(),
                Heirs(sons=1, other_relatives_present=True), Heirs(wives=5)):
        try:
            calculate(bad)
            raise AssertionError(f"should have refused: {bad}")
        except UnsupportedCase:
            pass


def test_family_inference_and_temporal():
    kb = FamilyKB([
        Person("d", "Deceased", "male", alive=False, father_id="f", mother_id="m",
               spouse_ids=["w"]),
        Person("w", "Wife", "female"), Person("f", "Father", "male", alive=False),
        Person("m", "Mother", "female"),
        Person("s", "Son", "male", father_id="d", mother_id="w"),
        Person("b", "Full brother", "male", father_id="f", mother_id="m"),
    ])
    h = kb.infer_heirs("d")
    assert (h.wives, h.father, h.mother, h.sons, h.full_brothers) == (1, False, True, 1, 1)


def test_mushtaraka_hanafi_full_brother_shown_with_zero():
    # Husband 1/2 + mother 1/6 + maternal brothers 1/3 exhaust the estate;
    # Hanafi: full brother (residuary) receives nothing but must be shown.
    r = calculate(Heirs(husband=True, mother=True, maternal_brothers=2, full_brothers=1))
    assert share(r, "full_brothers").group_share == F(0)
    assert share(r, "full_brothers").status == "eligible"


def test_umariyyah_with_one_excluded_sibling():
    # One sibling excluded by the father does not break al-Umariyyatayn.
    r = calculate(Heirs(husband=True, mother=True, father=True, full_brothers=1))
    assert share(r, "husband").group_share == F(1, 2)
    assert share(r, "mother").group_share == F(1, 6)
    assert share(r, "father").group_share == F(1, 3)
    assert share(r, "full_brothers").status == "excluded"


def test_intelligence_named_cases_and_alerts():
    a = analyze(Heirs(husband=True, mother=True, maternal_brothers=2, full_brothers=1))
    names = [c["name"] for c in a["named_cases"]]
    assert any("Mushtaraka" in n for n in names)
    assert any("receives nothing" in x for x in a["risk_alerts"])
    assert any(q["severity"] == "high" for q in a["smart_questions"])
    assert "1/2" in a["summary"]["english"]


def test_intelligence_sensitivity_ranks_son_high():
    a = analyze(Heirs(wives=1, daughters=1, mother=True))
    changes = [x["change"] for x in a["sensitivity"]]
    assert changes and changes[0] in ("Add one son", "Father survives")
    assert all(0 < x["impact_percent_points"] <= 100 for x in a["sensitivity"])


def test_intelligence_umariyyah_detected():
    a = analyze(Heirs(wives=1, mother=True, father=True))
    assert any("Umariyyatayn" in c["name"] for c in a["named_cases"])



# --- Grandparents, son's children, paternal half-siblings (Hanafi) ---

def test_sons_daughter_sixth_with_one_daughter():
    r = calculate(Heirs(daughters=1, sons_daughters=1, father=True))
    assert share(r, "daughters").group_share == F(1, 2)
    assert share(r, "sons_daughters").group_share == F(1, 6)  # completes 2/3
    assert share(r, "father").group_share == F(1, 3)          # 1/6 + residue


def test_sons_daughters_excluded_with_two_daughters():
    r = calculate(Heirs(daughters=2, sons_daughters=2))
    assert share(r, "sons_daughters").status == "excluded"
    assert share(r, "sons_daughters").group_share == F(0)
    assert share(r, "daughters").group_share == F(1)  # 2/3 + Radd


def test_sons_son_residuary_excludes_siblings():
    r = calculate(Heirs(wives=1, sons_sons=1, full_brothers=1, maternal_sisters=1))
    assert share(r, "wives").group_share == F(1, 8)  # descendant reduces spouse
    assert share(r, "sons_sons").group_share == F(7, 8)
    assert share(r, "full_brothers").status == "excluded"
    assert share(r, "maternal_sisters").status == "excluded"


def test_sons_son_and_sons_daughter_residue_2_to_1():
    r = calculate(Heirs(wives=1, sons_sons=1, sons_daughters=1, daughters=2))
    assert share(r, "wives").group_share == F(1, 8)
    assert share(r, "daughters").group_share == F(2, 3)
    # residue 1 - 1/8 - 2/3 = 5/24, split 2:1
    assert share(r, "sons_sons").group_share == F(5, 36)
    assert share(r, "sons_daughters").group_share == F(5, 72)


def test_grandfather_sixth_with_son():
    r = calculate(Heirs(sons=1, paternal_grandfather=True))
    assert share(r, "paternal_grandfather").group_share == F(1, 6)
    assert share(r, "sons").group_share == F(5, 6)


def test_grandfather_excludes_full_brother():
    # Abu Hanifa view: grandfather in father's place excludes siblings.
    r = calculate(Heirs(paternal_grandfather=True, full_brothers=1, maternal_brothers=1))
    assert share(r, "paternal_grandfather").group_share == F(1)
    assert share(r, "full_brothers").status == "excluded"
    assert share(r, "maternal_brothers").status == "excluded"


def test_spouse_mother_grandfather_mother_third_of_whole():
    # Not al-Umariyyatayn: mother takes 1/3 of the WHOLE estate.
    r = calculate(Heirs(husband=True, mother=True, paternal_grandfather=True))
    assert share(r, "husband").group_share == F(1, 2)
    assert share(r, "mother").group_share == F(1, 3)
    assert share(r, "paternal_grandfather").group_share == F(1, 6)
    assert "whole estate" in share(r, "mother").basis


def test_grandfather_sixth_plus_residue_with_daughters():
    r = calculate(Heirs(daughters=2, paternal_grandfather=True))
    assert share(r, "daughters").group_share == F(2, 3)
    assert share(r, "paternal_grandfather").group_share == F(1, 3)  # 1/6 + residue


def test_grandmothers_share_sixth():
    r = calculate(Heirs(sons=1, paternal_grandmother=True, maternal_grandmother=True))
    assert share(r, "paternal_grandmother").group_share == F(1, 12)
    assert share(r, "maternal_grandmother").group_share == F(1, 12)
    assert share(r, "sons").group_share == F(5, 6)


def test_mother_excludes_both_grandmothers():
    r = calculate(Heirs(sons=1, mother=True, paternal_grandmother=True,
                        maternal_grandmother=True))
    assert share(r, "mother").group_share == F(1, 6)
    assert share(r, "paternal_grandmother").status == "excluded"
    assert share(r, "maternal_grandmother").status == "excluded"
    assert share(r, "sons").group_share == F(5, 6)


def test_father_excludes_paternal_grandmother_not_maternal():
    r = calculate(Heirs(sons=1, father=True, paternal_grandmother=True,
                        maternal_grandmother=True))
    assert share(r, "father").group_share == F(1, 6)
    assert share(r, "paternal_grandmother").status == "excluded"
    assert share(r, "maternal_grandmother").group_share == F(1, 6)
    assert share(r, "sons").group_share == F(2, 3)


def test_grandfather_does_not_exclude_paternal_grandmother():
    r = calculate(Heirs(sons=1, paternal_grandfather=True, paternal_grandmother=True))
    assert share(r, "paternal_grandfather").group_share == F(1, 6)
    assert share(r, "paternal_grandmother").group_share == F(1, 6)
    assert share(r, "sons").group_share == F(2, 3)


def test_paternal_half_sister_sixth_with_one_full_sister():
    # Fixed: husband 1/2 + full sister 1/2 + paternal sisters 1/6 = 7/6 -> Awl.
    r = calculate(Heirs(husband=True, full_sisters=1, paternal_sisters=2))
    assert "Awl" in r.adjustments
    assert share(r, "husband").group_share == F(3, 7)
    assert share(r, "full_sisters").group_share == F(3, 7)
    assert share(r, "paternal_sisters").group_share == F(1, 7)  # 1/6 before Awl
    assert "1/6" in share(r, "paternal_sisters").basis


def test_paternal_half_sisters_excluded_with_two_full_sisters():
    r = calculate(Heirs(full_sisters=2, paternal_sisters=1))
    assert share(r, "paternal_sisters").status == "excluded"
    assert share(r, "full_sisters").group_share == F(1)  # 2/3 + Radd


def test_paternal_half_brother_residuary_after_full_sister_fixed():
    r = calculate(Heirs(full_sisters=1, paternal_brothers=1))
    assert share(r, "full_sisters").group_share == F(1, 2)
    assert share(r, "paternal_brothers").group_share == F(1, 2)


def test_full_sister_residuary_with_sons_daughter():
    r = calculate(Heirs(sons_daughters=1, full_sisters=1))
    assert share(r, "sons_daughters").group_share == F(1, 2)
    assert share(r, "full_sisters").group_share == F(1, 2)


def test_paternal_half_sister_residuary_with_daughter_no_full_sister():
    r = calculate(Heirs(daughters=1, paternal_sisters=1))
    assert share(r, "daughters").group_share == F(1, 2)
    assert share(r, "paternal_sisters").group_share == F(1, 2)


def test_full_sister_maa_excludes_paternal_siblings():
    r = calculate(Heirs(daughters=1, full_sisters=1, paternal_brothers=1,
                        paternal_sisters=1))
    assert share(r, "daughters").group_share == F(1, 2)
    assert share(r, "full_sisters").group_share == F(1, 2)
    assert share(r, "paternal_brothers").status == "excluded"
    assert share(r, "paternal_sisters").status == "excluded"


# --- Dhawu al-arham (simplified Hanafi class priority) -------------------
def test_arham_daughters_children_alone_2_to_1():
    r = calculate(Heirs(daughters_sons=1, daughters_daughters=1))
    assert share(r, "daughters_sons").group_share == F(2, 3)
    assert share(r, "daughters_daughters").group_share == F(1, 3)
    assert any("simplified" in w for w in r.warnings)


def test_arham_wife_plus_daughters_daughter():
    r = calculate(Heirs(wives=1, daughters_daughters=1))
    assert share(r, "wives").group_share == F(1, 4)
    assert share(r, "daughters_daughters").group_share == F(3, 4)


def test_arham_husband_plus_sisters_son():
    r = calculate(Heirs(husband=True, sisters_sons=1))
    assert share(r, "husband").group_share == F(1, 2)
    assert share(r, "sisters_sons").group_share == F(1, 2)


def test_arham_daughter_excludes_daughters_children():
    r = calculate(Heirs(daughters=1, daughters_sons=1, daughters_daughters=1))
    assert share(r, "daughters").group_share == F(1)  # 1/2 + Radd
    assert share(r, "daughters_sons").status == "excluded"
    assert share(r, "daughters_daughters").status == "excluded"
    assert "fixed-share or residuary" in share(r, "daughters_sons").reason


def test_arham_maternal_grandfather_alone_takes_all():
    r = calculate(Heirs(maternal_grandfather=True))
    assert share(r, "maternal_grandfather").group_share == F(1)


def test_arham_nearer_class_excludes_farther():
    r = calculate(Heirs(daughters_daughters=1, maternal_grandfather=True,
                        maternal_uncles=1))
    assert share(r, "daughters_daughters").group_share == F(1)
    assert share(r, "maternal_grandfather").status == "excluded"
    assert share(r, "maternal_uncles").status == "excluded"
    assert "nearer" in share(r, "maternal_uncles").reason


def test_arham_class4_male_female_2_to_1():
    r = calculate(Heirs(paternal_aunts=1, maternal_uncles=1, maternal_aunts=1))
    assert share(r, "maternal_uncles").group_share == F(1, 2)
    assert share(r, "paternal_aunts").group_share == F(1, 4)
    assert share(r, "maternal_aunts").group_share == F(1, 4)


def test_arham_grandmother_blocks_arham():
    r = calculate(Heirs(paternal_grandmother=True, daughters_sons=1))
    assert share(r, "paternal_grandmother").group_share == F(1)  # 1/6 + Radd
    assert share(r, "daughters_sons").status == "excluded"


# --- Impediments: refused, never guessed ---------------------------------
def test_impediments_refused():
    for flag in ("heir_killed_deceased", "heir_religion_differs",
                 "adopted_step_child_counted", "unborn_or_missing_heir"):
        try:
            calculate(Heirs(sons=1, **{flag: True}))
        except UnsupportedCase as exc:
            assert "refused" in str(exc)
        else:
            raise AssertionError(f"{flag} was not refused")


def test_munasakhat_other_relatives_refused():
    try:
        calculate(Heirs(sons=1, other_relatives_present=True))
    except UnsupportedCase as exc:
        assert "Munasakhat" in str(exc)
    else:
        raise AssertionError("other relatives were not refused")


# --- Unpaid mahr is a debt ------------------------------------------------
def test_unpaid_mahr_paid_as_debt_before_shares():
    r = calculate(Heirs(wives=1, sons=1),
                  Estate(cash=1000, debts=100, unpaid_mahr=200))
    assert r.distributable == F(700)
    assert r.estate_breakdown["debts"] == "300"
    assert r.estate_breakdown["unpaid_mahr"] == "200"
    assert share(r, "wives").group_share == F(1, 8)
    assert share(r, "sons").group_share == F(7, 8)

# --- Munasakhat (two successive deaths, simplified) -----------------------
def _final(result, key):
    return next(s for s in result.final_shares if s.key == key)


def test_munasakhat_wife_dies_leaving_husband_and_son():
    # First: wife 1/8, son 7/8. Wife dies; her husband 1/4, her son 3/4 of 1/8.
    r = munasakhat(Heirs(wives=1, sons=1), "wives", Heirs(husband=True, sons=1))
    assert r.deceased_share == F(1, 8)
    assert _final(r, "sons").group_share == F(7, 8)
    assert _final(r, "second:husband").group_share == F(1, 32)
    assert _final(r, "second:sons").group_share == F(3, 32)
    assert sum(s.group_share for s in r.final_shares) == 1


def test_munasakhat_son_dies_leaving_wife_and_daughter():
    # First: wife 1/8, son 7/12, daughter 7/24. Son dies; his wife 1/8,
    # his daughter 7/8 (Radd) of his 7/12.
    r = munasakhat(Heirs(wives=1, sons=1, daughters=1), "sons",
                   Heirs(wives=1, daughters=1))
    assert r.deceased_share == F(7, 12)
    assert _final(r, "wives").group_share == F(1, 8)
    assert _final(r, "daughters").group_share == F(7, 24)
    assert _final(r, "second:wives").group_share == F(7, 96)
    assert _final(r, "second:daughters").group_share == F(49, 96)
    assert sum(s.group_share for s in r.final_shares) == 1


def test_munasakhat_mother_dies_leaving_husband_and_brother():
    # Umariyyah: husband 1/2, mother 1/6, father 1/3. Mother dies; her
    # husband 1/2 and full brother 1/2 of her 1/6.
    r = munasakhat(Heirs(husband=True, mother=True, father=True), "mother",
                   Heirs(husband=True, full_brothers=1))
    assert r.deceased_share == F(1, 6)
    assert _final(r, "husband").group_share == F(1, 2)
    assert _final(r, "father").group_share == F(1, 3)
    assert _final(r, "second:husband").group_share == F(1, 12)
    assert _final(r, "second:full_brothers").group_share == F(1, 12)


def test_munasakhat_one_of_group_dies_and_refusals():
    # Two sons share 5/6 after mother 1/6; ONE son (5/12) dies leaving a son.
    r = munasakhat(Heirs(mother=True, sons=2), "sons", Heirs(sons=1))
    assert r.deceased_share == F(5, 12)
    assert _final(r, "sons").count == 1
    assert _final(r, "sons").group_share == F(5, 12)
    assert _final(r, "second:sons").group_share == F(5, 12)
    for bad_key in ("full_brothers", "father"):
        try:
            munasakhat(Heirs(sons=1, full_brothers=1), bad_key, Heirs(sons=1))
        except UnsupportedCase:
            pass
        else:
            raise AssertionError(f"munasakhat {bad_key} was not refused")


if __name__ == "__main__":
    tests = [(n, f) for n, f in sorted(globals().items()) if n.startswith("test_")]
    for name, fn in tests:
        fn()
        print(f"PASS {name}")
    print(f"{len(tests)}/{len(tests)} passed")
