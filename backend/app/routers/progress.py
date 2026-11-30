"""BMI / BMR / TDEE calculator (Progress page)."""

from fastapi import APIRouter, Depends

from app.models import User
from app.schemas import CalculatorIn
from app.security import get_current_user
from app.services.calculator import calculate

router = APIRouter(dependencies=[Depends(get_current_user)])


@router.post("/api/calculator")
def calculator(payload: CalculatorIn, user: User = Depends(get_current_user)):
    return calculate(payload.model_dump())
