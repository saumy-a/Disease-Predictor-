from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Optional

app = FastAPI(title="DNA ML Service")

class Features(BaseModel):
    gc_content: float
    at_content: float
    mutation_flag: int
    kmer_frequency: float
    file_name: Optional[str] = None

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict")
def predict(features: Features):
    score = features.gc_content * 0.4 + features.kmer_frequency * 0.6 + (0.15 if features.mutation_flag else 0)
    disease = "Diabetes" if score < 0.3 else ("Cancer" if score < 0.6 else "Alzheimer’s")
    confidence = min(0.95, 0.5 + score / 2)
    risk = "Low" if confidence < 0.6 else ("Medium" if confidence < 0.8 else "High")
    recommendations: List[str] = [
        "Maintain a balanced diet rich in vegetables and fiber.",
        "Exercise at least 150 minutes per week.",
        "Schedule regular health screenings.",
    ]
    return {"disease": disease, "risk": risk, "confidence": round(confidence, 2), "recommendations": recommendations}
