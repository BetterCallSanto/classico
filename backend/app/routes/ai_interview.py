from fastapi import APIRouter
from backend.app.schemas.ai import PamInterviewRequest, PamInterviewResponse
from backend.app.services.pam_ai_service import query_pam_interview

router = APIRouter(prefix="/ai", tags=["AI Mock Interview"])

@router.post("/interview/chat", response_model=PamInterviewResponse)
async def chat_with_pam_endpoint(payload: PamInterviewRequest):
    """Run interactive 1-on-1 practice interview with Pam Beesley targeting student's revision notes."""
    messages_dicts = [m.model_dump() for m in payload.messages] if payload.messages else []
    reply = await query_pam_interview(
        journey_name=payload.journeyName,
        logs=payload.logs or [],
        messages=messages_dicts
    )
    return PamInterviewResponse(reply=reply)
