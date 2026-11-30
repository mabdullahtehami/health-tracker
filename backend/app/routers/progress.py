"""BMI / BMR / TDEE calculator (Progress page)."""

from fastapi import APIRouter

from app.schemas import CalculatorIn
from app.services.calculator import calculate

router = APIRouter()


@router.post("/api/calculator")
def calculator(payload: CalculatorIn):
    return calculate(payload.model_dump())
