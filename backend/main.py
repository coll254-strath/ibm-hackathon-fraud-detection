import os
import time
import json
import random
import asyncio
from typing import List, Optional
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

# Load env
load_dotenv()
DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() == "true"

app = FastAPI(title="M-Pesa Fraud Guardian Backend")

# CORS - Allow Frontend Access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Data Models ---
class Transaction(BaseModel):
    transaction_id: str
    amount: float
    sender_id: str
    location: str
    transaction_type: str

class AgentLog(BaseModel):
    agent_name: str
    analysis: str
    risk_contribution: float

class AnalysisResponse(BaseModel):
    transaction_id: str
    is_fraud: bool
    fraud_score: float
    status: str
    action: str
    agent_logs: List[AgentLog]
    processing_time: float

# --- Database & AI Logic ---

# 1. Mock DB for Demo Mode
mock_stats = {"total": 1240, "fraud": 35}

async def run_fraud_analysis(txn: Transaction):
    """
    This simulates the CrewAI Orchestration.
    In real mode, this would call watsonx.ai
    """
    await asyncio.sleep(2) # Simulate AI "Thinking" time
    
    # Simple logic to make the demo interactive based on amount
    is_suspicious = txn.amount > 50000
    
    # Simulate Agents
    monitor_log = AgentLog(
        agent_name="Transaction Monitor",
        analysis=f"Analyzed amount {txn.amount}. {'High value detected (>50k).' if is_suspicious else 'Value within normal bounds.'} Location {txn.location} is consistent.",
        risk_contribution=0.8 if is_suspicious else 0.1
    )
    
    behavior_log = AgentLog(
        agent_name="Behavioral Analyst",
        analysis="User sender_id velocity is normal. No rapid-fire transactions detected in last hour.",
        risk_contribution=0.1
    )
    
    risk_log = AgentLog(
        agent_name="Risk Scorer",
        analysis=f"Aggregated score calculated. {'CRITICAL RISK' if is_suspicious else 'Low Risk'}.",
        risk_contribution=0.9 if is_suspicious else 0.05
    )
    
    final_score = 0.85 if is_suspicious else 0.12
    
    return AnalysisResponse(
        transaction_id=txn.transaction_id,
        is_fraud=is_suspicious,
        fraud_score=final_score,
        status="COMPLETED",
        action="BLOCK" if is_suspicious else "ALLOW",
        agent_logs=[monitor_log, behavior_log, risk_log],
        processing_time=2.34
    )

# --- Endpoints ---

@app.get("/health")
def health():
    return {"status": "active", "mode": "DEMO" if DEMO_MODE else "PRODUCTION"}

@app.get("/stats")
def get_stats():
    """Poll endpoint for frontend dashboard"""
    # Simulate live incoming data
    mock_stats["total"] += random.randint(0, 2)
    if random.random() > 0.95:
        mock_stats["fraud"] += 1
        
    return {
        "total_transactions": mock_stats["total"],
        "fraud_detected": mock_stats["fraud"],
        "fraud_rate": round(mock_stats["fraud"] / mock_stats["total"], 4)
    }

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_transaction(txn: Transaction):
    return await run_fraud_analysis(txn)

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting M-Pesa Fraud Guardian Backend...")
    uvicorn.run(app, host="0.0.0.0", port=8001)