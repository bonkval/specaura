from pathlib import Path
from fastapi import FastAPI, HTTPException
from lightgbm import Booster, LGBMRanker
from pydantic import BaseModel

app = FastAPI()
model_path = Path(__file__).with_name("approved.txt")
model = Booster(model_file=str(model_path)) if model_path.exists() else None


class Candidate(BaseModel):
    id: int
    features: tuple[float, float, float]


@app.post("/rank")
def rank(rows: list[Candidate]):
    if model is None:
        raise HTTPException(503, "No approved ranking model")
    if not rows:
        return []
    scores = model.predict([row.features for row in rows])
    return [{"id": row.id, "score": float(score)} for row, score in zip(rows, scores)]


def train_offline(features, relevance, group_sizes, destination):
    ranker = LGBMRanker(objective="lambdarank", random_state=42)
    ranker.fit(features, relevance, group=group_sizes)
    ranker.booster_.save_model(str(destination))
