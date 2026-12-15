from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import List

app = FastAPI(title="MarketSphere Recommendation Service", version="1.0.0")

class RecommendationRequest(BaseModel):
    viewed_product_ids: List[str] = Field(default_factory=list, max_length=50)
    category: str | None = Field(default=None, max_length=80)
    limit: int = Field(default=5, ge=1, le=20)

class Recommendation(BaseModel):
    product_id: str
    reason: str
    confidence: float

@app.get("/health")
async def health():
    return {"status": "ok", "service": "recommendations"}

@app.post("/recommendations", response_model=list[Recommendation])
async def recommend(payload: RecommendationRequest):
    # Deterministic educational fallback; replace with a privacy-reviewed model/retriever.
    if not payload.viewed_product_ids and not payload.category:
        return [Recommendation(product_id=f"demo-{i}", reason="Popular demo item; no browsing history available", confidence=0.25) for i in range(1, min(payload.limit, 3) + 1)]
    return [Recommendation(product_id=pid, reason="Related to your recent product activity", confidence=0.45) for pid in payload.viewed_product_ids[:payload.limit]]
