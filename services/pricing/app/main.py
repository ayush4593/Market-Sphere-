from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Literal
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, ConfigDict

app = FastAPI(title="MarketSphere Pricing & Feed Engine", version="1.0.0")
CENT = Decimal("0.01")
def money(value: Decimal) -> Decimal: return value.quantize(CENT, rounding=ROUND_HALF_UP)
class CommissionInput(BaseModel):
    gross: Decimal = Field(gt=0, le=Decimal("100000000"))
    percent: Decimal = Field(ge=0, le=50)
class PromotionInput(BaseModel):
    subtotal: Decimal = Field(gt=0)
    kind: Literal["PERCENT", "FIXED"]
    value: Decimal = Field(gt=0)
class FeedRow(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sku: str = Field(min_length=3, max_length=60)
    name: str = Field(min_length=2, max_length=150)
    price: Decimal = Field(gt=0, le=Decimal("10000000"))
    stock: int = Field(ge=0, le=1000000)

@app.get("/health")
def health(): return {"status":"ok","service":"pricing-feed"}
@app.post("/commission")
def commission(x: CommissionInput):
    fee=money(x.gross*x.percent/100)
    return {"gross":str(money(x.gross)),"commission":str(fee),"net":str(money(x.gross-fee)),"currency":"INR"}
@app.post("/promotion/preview")
def promotion(x: PromotionInput):
    discount=x.subtotal*x.value/100 if x.kind=="PERCENT" else x.value
    discount=min(x.subtotal,discount)
    return {"subtotal":str(money(x.subtotal)),"discount":str(money(discount)),"total":str(money(x.subtotal-discount))}
@app.post("/feed/validate")
def validate_feed(rows: list[FeedRow]):
    seen=set(); normalized=[]; errors=[]
    for index,row in enumerate(rows):
        sku=row.sku.strip().upper()
        if sku in seen: errors.append({"row":index+1,"error":"duplicate SKU"}); continue
        seen.add(sku); normalized.append({**row.model_dump(mode="json"),"sku":sku,"name":" ".join(row.name.split())})
    return {"received":len(rows),"accepted":len(normalized),"errors":errors,"items":normalized,"version":"feed-v1"}
