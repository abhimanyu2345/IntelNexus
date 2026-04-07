from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from typing import List

router = APIRouter(prefix="/meetings", tags=["Meetings"])

@router.post("/reprocess-all")
def reprocess_all_meetings(db: Session = Depends(get_db)):
    """Re-analyze all meetings using the current NLP pipeline. Fixes old broken data."""
    from services.llm_service import analyze_transcript
    
    meetings = db.query(models.Meeting).all()
    updated = 0
    
    for meeting in meetings:
        if not meeting.content:
            continue
        
        analysis = analyze_transcript(meeting.content)
        meeting.sentiment = analysis.sentiment
        meeting.summary = analysis.summary
        
        # Clear old action items and decisions, add fresh ones
        db.query(models.ActionItem).filter(models.ActionItem.meeting_id == meeting.id).delete()
        db.query(models.Decision).filter(models.Decision.meeting_id == meeting.id).delete()
        
        for ai in analysis.action_items:
            db.add(models.ActionItem(
                meeting_id=meeting.id,
                description=ai.description,
                assignee=ai.assignee,
            ))
        for dec in analysis.decisions:
            db.add(models.Decision(
                meeting_id=meeting.id,
                description=dec.description,
            ))
        
        updated += 1
    
    db.commit()
    return {"message": f"Re-processed {updated} meetings successfully"}

@router.delete("/{meeting_id}")
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    db.delete(meeting)
    db.commit()
    return {"message": f"Meeting {meeting_id} deleted"}

@router.get("/", response_model=List[schemas.Meeting])
def get_all_meetings(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    meetings = db.query(models.Meeting).offset(skip).limit(limit).all()
    return meetings

@router.get("/{meeting_id}", response_model=schemas.Meeting)
def get_meeting(meeting_id: int, db: Session = Depends(get_db)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting

@router.get("/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_meetings = db.query(models.Meeting).count()
    total_action_items = db.query(models.ActionItem).count()
    total_decisions = db.query(models.Decision).count()
    
    # Calculate simple sentiment breakdown
    positive = db.query(models.Meeting).filter(models.Meeting.sentiment == "Positive").count()
    neutral = db.query(models.Meeting).filter(models.Meeting.sentiment == "Neutral").count()
    negative = db.query(models.Meeting).filter(models.Meeting.sentiment == "Negative").count()
    
    return {
        "metrics": {
            "total_meetings": total_meetings,
            "total_action_items": total_action_items,
            "total_decisions": total_decisions
        },
        "sentiment_breakdown": {
            "Positive": positive,
            "Neutral": neutral,
            "Negative": negative
        }
    }
