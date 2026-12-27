"""Miraas AI (میراث) - explainable KRR inheritance system, Hanafi subset v1."""
from .engine import Estate, Heirs, Result, UnsupportedCase, calculate, explain_why
from .family import FamilyKB, Person
from .intelligence import analyze
from .munasakhat import MunasakhatResult, munasakhat

__all__ = ["Estate", "Heirs", "Result", "UnsupportedCase", "calculate",
           "explain_why", "FamilyKB", "Person", "analyze", "munasakhat", "MunasakhatResult"]
__version__ = "1.0.0"
