from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import json
import traceback
from services.llm_service import analyze_emotions
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/meetings", tags=["Emotions"])

class EmotionSegment(BaseModel):
    text: str
    emotion: str  # happy, sad, angry, neutral, excited, confused, frustrated

class EmotionResponse(BaseModel):
    segments: List[EmotionSegment]

@router.get("/{meeting_id}/emotions", response_model=EmotionResponse)
def get_transcript_emotions(meeting_id: int, db: Session = Depends(get_db)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    try:
        # If we have stored emotions, parse and return them
        if meeting.emotions_json:
            segments_data = json.loads(meeting.emotions_json)
            segments = [EmotionSegment(**s) for s in segments_data]
            return EmotionResponse(segments=segments)
            
        # Fallback: analyze now and save
        raw_segments = analyze_emotions(meeting.content)
        segments = [EmotionSegment(text=s.text, emotion=s.emotion) for s in raw_segments]
        
        # Save results for next time
        meeting.emotions_json = json.dumps([s.model_dump() for s in raw_segments])
        db.commit()
        
        return EmotionResponse(segments=segments)
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))