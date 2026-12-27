"""Exhaustive invariant validation over the supported Hanafi heirs.
Every combination below must satisfy: shares + unallocated == 1,
no negative share, excluded heirs receive 0, no crash.
Grid A covers all heir classes (incl. grandparents, son's children,
paternal half-siblings); grid B stresses sister counts up to 2 (fixed
2/3, completing-sixth and exclusion boundaries).
Run from project root: python tests/test_exhaustive.py
"""
import itertools, sys
sys.path.insert(0, ".")
from fractions import Fraction
from miraas.engine import Heirs, calculate


def check(h):
    r = calculate(h)
    total = sum((s.group_share for s in r.shares), Fraction(0)) + r.unallocated
    assert total == 1, (h, total)
    for s in r.shares:
        assert s.each >= 0 and s.group_share >= 0, (h, s)
        if s.status == "excluded":
            assert s.each == 0, (h, s)
        if s.count:
            assert s.each * s.count == s.group_share, (h, s)


count = 0
# Grid A: spouse x parents/grandfather x grandmothers x descendants x siblings
for spouse in range(3):  # 0 none, 1 husband, 2 one wife
    for father, mother, gf in itertools.product(range(2), repeat=3):
        for pgm, mgm in itertools.product(range(2), repeat=2):
            for sons, daughters, ss, sd in itertools.product(range(3), repeat=4):
                for fb, fs, pb, ps, mb, ms in itertools.product(range(2), repeat=6):
                    if not any([spouse, father, mother, gf, pgm, mgm, sons,
                                daughters, ss, sd, fb, fs, pb, ps, mb, ms]):
                        continue
                    check(Heirs(husband=spouse == 1, wives=1 if spouse == 2 else 0,
                                father=bool(father), mother=bool(mother),
                                paternal_grandfather=bool(gf),
                                paternal_grandmother=bool(pgm),
                                maternal_grandmother=bool(mgm),
                                sons=sons, daughters=daughters,
                                sons_sons=ss, sons_daughters=sd,
                                full_brothers=fb, full_sisters=fs,
                                paternal_brothers=pb, paternal_sisters=ps,
                                maternal_brothers=mb, maternal_sisters=ms))
                    count += 1

# Grid B: sister-count boundaries (0..2 full/paternal sisters)
for spouse in range(2):
    for father, mother, gf in itertools.product(range(2), repeat=3):
        for daughters, sd in itertools.product(range(3), repeat=2):
            for fs, ps in itertools.product(range(3), repeat=2):
                for fb, pb in itertools.product(range(2), repeat=2):
                    if not any([spouse, father, mother, gf, daughters, sd,
                                fs, ps, fb, pb]):
                        continue
                    check(Heirs(wives=spouse, father=bool(father),
                                mother=bool(mother),
                                paternal_grandfather=bool(gf),
                                daughters=daughters, sons_daughters=sd,
                                full_sisters=fs, paternal_sisters=ps,
                                full_brothers=fb, paternal_brothers=pb))
                    count += 1


# Grid C: dhawu al-arham classes x spouse x a primary heir (exclusion path)
for spouse in range(3):
    for daughters, mother in itertools.product(range(2), repeat=2):
        for ds, dd, mgf, ss, sd2, pa, mu, ma in itertools.product(range(2), repeat=8):
            if not any([spouse, daughters, mother, ds, dd, mgf, ss, sd2, pa, mu, ma]):
                continue
            check(Heirs(husband=spouse == 1, wives=1 if spouse == 2 else 0,
                        daughters=daughters, mother=bool(mother),
                        daughters_sons=ds, daughters_daughters=dd,
                        maternal_grandfather=bool(mgf), sisters_sons=ss,
                        sisters_daughters=sd2, paternal_aunts=pa,
                        maternal_uncles=mu, maternal_aunts=ma))
            count += 1
# Grid D: dhawu al-arham counts 0..2 (2:1 weights) with/without spouse
for spouse in range(3):
    for ds, dd, ss, sd2 in itertools.product(range(3), repeat=4):
        if not any([spouse, ds, dd, ss, sd2]):
            continue
        check(Heirs(husband=spouse == 1, wives=1 if spouse == 2 else 0,
                    daughters_sons=ds, daughters_daughters=dd,
                    sisters_sons=ss, sisters_daughters=sd2))
        count += 1

print(f"EXHAUSTIVE OK: {count} family combinations, all invariants hold")
