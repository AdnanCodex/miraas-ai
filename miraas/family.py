"""Family knowledge base: persons, relationships, inference, contradictions.

Facts are stored as predicates, e.g. parent_of(ahmed, bilal),
spouse_of(ahmed, fatima), alive_at(person, date). Relationship inference
(sibling type, heir class) is derived, never typed in by hand twice.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date

from .engine import Heirs, UnsupportedCase


@dataclass
class Person:
    id: str
    name: str
    gender: str  # "male" | "female"
    alive: bool = True
    death_date: date | None = None
    father_id: str | None = None
    mother_id: str | None = None
    spouse_ids: list[str] = field(default_factory=list)


class FamilyKB:
    def __init__(self, persons: list[Person]):
        self.people = {p.id: p for p in persons}
        if len(self.people) != len(persons):
            raise UnsupportedCase("Duplicate person id in family facts.")
        self._check_contradictions()

    def _check_contradictions(self) -> None:
        for p in self.people.values():
            if p.gender not in ("male", "female"):
                raise UnsupportedCase(f"{p.name}: gender must be male or female.")
            for parent_id, role in ((p.father_id, "father"), (p.mother_id, "mother")):
                if parent_id:
                    if parent_id == p.id:
                        raise UnsupportedCase(f"{p.name} cannot be their own {role}.")
                    if parent_id not in self.people:
                        raise UnsupportedCase(f"{p.name}: {role} '{parent_id}' is not in the family facts.")
            # Ancestor cycle check (temporal/logical consistency)
            seen, stack = set(), [p.father_id, p.mother_id]
            while stack:
                cur = stack.pop()
                if cur is None:
                    continue
                if cur == p.id:
                    raise UnsupportedCase(f"Cycle detected: {p.name} is their own ancestor.")
                if cur in seen:
                    continue
                seen.add(cur)
                parent = self.people[cur]
                stack += [parent.father_id, parent.mother_id]
            if p.alive and p.death_date:
                raise UnsupportedCase(f"{p.name}: marked alive but has a death date.")

    def _survived(self, person: Person, deceased: Person) -> bool:
        """Temporal reasoning: an heir must be alive at the deceased's death."""
        if person.alive:
            return True
        if person.death_date and deceased.death_date:
            return person.death_date > deceased.death_date
        return False

    def infer_heirs(self, deceased_id: str) -> Heirs:
        if deceased_id not in self.people:
            raise UnsupportedCase("Deceased person is not in the family facts.")
        d = self.people[deceased_id]
        h = Heirs()
        for sid in d.spouse_ids:
            spouse = self.people.get(sid)
            if spouse is None:
                raise UnsupportedCase(f"Spouse '{sid}' is not in the family facts.")
            if not self._survived(spouse, d):
                continue
            if spouse.gender == "male":
                h.husband = True
            else:
                h.wives += 1
        if d.father_id and self._survived(self.people[d.father_id], d):
            h.father = True
        if d.mother_id and self._survived(self.people[d.mother_id], d):
            h.mother = True
        for p in self.people.values():
            if p.id == d.id or not self._survived(p, d):
                continue
            if d.id in (p.father_id, p.mother_id):  # child of deceased
                if p.gender == "male":
                    h.sons += 1
                else:
                    h.daughters += 1
                continue
            shared_father = d.father_id and p.father_id == d.father_id
            shared_mother = d.mother_id and p.mother_id == d.mother_id
            if shared_father and shared_mother:
                if p.gender == "male":
                    h.full_brothers += 1
                else:
                    h.full_sisters += 1
            elif shared_mother and not shared_father:
                if p.gender == "male":
                    h.maternal_brothers += 1
                else:
                    h.maternal_sisters += 1
            elif shared_father and not shared_mother:
                h.other_relatives_present = True  # paternal half-sibling: v2
        return h
