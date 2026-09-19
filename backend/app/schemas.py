import json
import re
from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, model_validator


def calendar_date(value: object) -> date:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("Use YYYY-MM-DD")
    parsed = date.fromisoformat(value)
    if not 1900 <= parsed.year <= 2100:
        raise ValueError("Date must be between 1900 and 2100")
    return parsed


CalendarDate = Annotated[date, BeforeValidator(calendar_date)]
ShortText = Annotated[str, Field(min_length=1, max_length=120)]


class InputModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Purchase(InputModel):
    id: ShortText
    name: ShortText
    category: Literal["세탁용품", "욕실용품", "생활용품", "반려동물용품", "기타"]
    date: CalendarDate
    quantity: Annotated[int, Field(strict=True, ge=1, le=10000)]
    capacity: str = Field(default="", max_length=120)
    store: str = Field(default="", max_length=120)
    memo: str = Field(default="", max_length=500)
    source: Literal["sample", "manual"]


def product_key(purchase: Purchase) -> str:
    return json.dumps([
        purchase.source, purchase.category,
        " ".join(purchase.name.lower().split()), purchase.capacity.strip().lower(),
    ], ensure_ascii=False, separators=(",", ":"))


class Feedback(InputModel):
    id: ShortText
    productKey: str = Field(min_length=1, max_length=1500)
    kind: Literal["left", "empty", "bought"]
    date: CalendarDate
    recommendedDate: CalendarDate
    purchaseId: ShortText | None = None


class PredictRequest(InputModel):
    records: list[Purchase] = Field(max_length=500)
    feedback: list[Feedback] = Field(default_factory=list, max_length=500)
    referenceDate: CalendarDate

    @model_validator(mode="after")
    def validate_history(self):
        if len({product_key(p) for p in self.records}) > 1:
            raise ValueError("Records must belong to one product and source")
        if len({p.id for p in self.records}) != len(self.records):
            raise ValueError("Duplicate purchase IDs")
        if any(p.date > self.referenceDate for p in self.records):
            raise ValueError("Purchase date is after referenceDate")
        if any(f.date > self.referenceDate for f in self.feedback):
            raise ValueError("Feedback date is after referenceDate")
        return self


class Prediction(BaseModel):
    average: int
    recent: int
    expectedDate: date
    recommendedDate: date
    quantity: int
    consistency: int | None
    provisional: bool
    correction: int
    intervals: list[int]
    uniqueDates: int
    quantityBasis: str
    consistencyBasis: str
    status: Literal["upcoming", "due_soon", "overdue"]


class PredictionResponse(BaseModel):
    prediction: Prediction | None
    dataSufficiency: Literal["insufficient", "limited", "available"]
    explanation: str
    explanationSource: Literal["ai", "rules"]
    notices: list[str]
