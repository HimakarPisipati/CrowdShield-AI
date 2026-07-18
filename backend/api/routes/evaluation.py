import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.evaluation.evaluator import evaluator
from backend.core.config import settings

router = APIRouter(prefix="/evaluation", tags=["Evaluation"])

class EvaluationRequest(BaseModel):
    dataset: str

@router.post("/run")
def run_evaluation(payload: EvaluationRequest):
    """Triggers a benchmark evaluation on the specified dataset (e.g. UMN or MOT20)"""
    try:
        results = evaluator.evaluate_dataset(payload.dataset)
        return {"status": "success", "data": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/results/{dataset}")
def get_evaluation_results(dataset: str):
    """Fetches the latest benchmark results for a given dataset."""
    file_path = os.path.join(settings.BASE_DIR, "evaluation", "results", f"{dataset.lower()}_benchmark.json")
    if not os.path.exists(file_path):
        return {"status": "success", "data": None}
    
    try:
        with open(file_path, "r") as f:
            data = json.load(f)
        return {"status": "success", "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read results: {e}")
