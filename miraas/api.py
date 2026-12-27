"""FastAPI service. Run: uvicorn miraas.api:app --reload
The LLM / frontend may explain results, but every number comes from engine.py.

Audit hardening (26 Dec 2026): unknown fields are rejected instead of being
silently dropped (a dropped relative/asset would silently change the result),
counts/booleans are strict (no true->1 or "yes"->True coercion), and estate
values must be finite and non-negative (non-finite values previously caused
an unhandled 500 in the engine's Fraction conversion).
"""
import math
from typing import Annotated

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import (BaseModel, BeforeValidator, ConfigDict, Field,
                      StrictBool, StrictInt)

from .engine import Estate, Heirs, UnsupportedCase, calculate, explain_why
from .intelligence import analyze

app = FastAPI(title="Miraas AI", version="1.0.0")


def _json_safe(value):
    # A rejected inf/NaN estate value is echoed as the error's "input";
    # leaving it as a float makes the 422 body itself unserialisable (500).
    if isinstance(value, float) and not math.isfinite(value):
        return str(value)
    if isinstance(value, dict):
        return {k: _json_safe(v) for k, v in value.items()
                if k not in ("ctx", "url")}
    if isinstance(value, (list, tuple)):
        return [_json_safe(v) for v in value]
    return value


@app.exception_handler(RequestValidationError)
async def _validation_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=422,
                        content={"detail": _json_safe(exc.errors())})

# Heir-class keys the engine can report on (engine.calculate ordering).
EXPLAIN_KEYS = frozenset({
    "husband", "wives", "father", "mother", "paternal_grandfather",
    "paternal_grandmother", "maternal_grandmother", "sons", "daughters",
    "sons_sons", "sons_daughters", "full_brothers", "full_sisters",
    "paternal_brothers", "paternal_sisters", "maternal_brothers",
    "maternal_sisters", "daughters_sons", "daughters_daughters",
    "maternal_grandfather", "sisters_sons", "sisters_daughters",
    "paternal_aunts", "maternal_uncles", "maternal_aunts",
})

Count = Annotated[StrictInt, Field(ge=0)]


def _reject_bool_or_str(value):
    # JSON numbers only for money: True/"1200" must not become 1/1200.
    if isinstance(value, (bool, str)):
        raise ValueError("Estate values must be JSON numbers.")
    return value


Money = Annotated[float, BeforeValidator(_reject_bool_or_str),
                  Field(ge=0, allow_inf_nan=False)]


class _StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class HeirsIn(_StrictModel):
    husband: StrictBool = False
    wives: Annotated[StrictInt, Field(ge=0, le=4)] = 0
    father: StrictBool = False
    mother: StrictBool = False
    sons: Count = 0
    daughters: Count = 0
    full_brothers: Count = 0
    full_sisters: Count = 0
    maternal_brothers: Count = 0
    maternal_sisters: Count = 0
    paternal_grandfather: StrictBool = False
    paternal_grandmother: StrictBool = False
    maternal_grandmother: StrictBool = False
    sons_sons: Count = 0
    sons_daughters: Count = 0
    paternal_brothers: Count = 0
    paternal_sisters: Count = 0
    daughters_sons: Count = 0
    daughters_daughters: Count = 0
    maternal_grandfather: StrictBool = False
    sisters_sons: Count = 0
    sisters_daughters: Count = 0
    paternal_aunts: Count = 0
    maternal_uncles: Count = 0
    maternal_aunts: Count = 0
    heir_killed_deceased: StrictBool = False
    heir_religion_differs: StrictBool = False
    adopted_step_child_counted: StrictBool = False
    unborn_or_missing_heir: StrictBool = False
    other_relatives_present: StrictBool = False


class EstateIn(_StrictModel):
    cash: Money = 0
    bank: Money = 0
    agricultural_land: Money = 0
    residential_property: Money = 0
    commercial_property: Money = 0
    gold: Money = 0
    other_assets: Money = 0
    funeral_expenses: Money = 0
    debts: Money = 0
    unpaid_mahr: Money = 0
    bequest: Money = 0


class CalculateIn(_StrictModel):
    heirs: HeirsIn
    estate: EstateIn | None = None
    confirmed: StrictBool = False  # facts must be user-confirmed before calculation


@app.get("/health")
def health():
    return {"status": "ok", "engine": "symbolic-hanafi", "llm_calculates": False}


@app.post("/calculate")
def post_calculate(body: CalculateIn):
    if not body.confirmed:
        raise HTTPException(422, "Confirm the extracted family facts before calculation.")
    try:
        result = calculate(Heirs(**body.heirs.model_dump()),
                           Estate(**body.estate.model_dump()) if body.estate else None)
    except UnsupportedCase as exc:
        raise HTTPException(422, str(exc)) from exc
    return result.to_dict()


@app.post("/analyze")
def post_analyze(body: CalculateIn):
    """Intelligence layer: named cases, smart questions, sensitivity, alerts."""
    if not body.confirmed:
        raise HTTPException(422, "Confirm the extracted family facts before calculation.")
    try:
        return analyze(Heirs(**body.heirs.model_dump()),
                       Estate(**body.estate.model_dump()) if body.estate else None)
    except UnsupportedCase as exc:
        raise HTTPException(422, str(exc)) from exc


@app.post("/explain/{key}")
def post_explain(key: str, heirs: HeirsIn, confirmed: bool = False):
    # Same confirmation gate as /calculate: explain_why runs a calculation.
    if not confirmed:
        raise HTTPException(422, "Confirm the extracted family facts before calculation.")
    if key not in EXPLAIN_KEYS:
        raise HTTPException(
            422, f"Unknown heir class '{key}'. Valid keys: "
                 + ", ".join(sorted(EXPLAIN_KEYS)) + ".")
    try:
        return {"explanation": explain_why(Heirs(**heirs.model_dump()), key)}
    except UnsupportedCase as exc:
        raise HTTPException(422, str(exc)) from exc
