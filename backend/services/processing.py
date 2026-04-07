from sqlalchemy.orm import Session
import json
import traceback
from database import SessionLocal
from models import Meeting, ActionItem, Decision
from services.llm_service import analyze_transcript, analyze_emotions
from services.vector_db import store_transcript

def process_and_store_transcript(db_session: Session, filename: str, content: str, meeting_id: int = None) -> Meeting:
    """Processes a transcript, potentially as a background task with its own session."""
    # Use a fresh session if we are in a background task (avoids closed session errors)
    db = db_session if db_session and db_session.is_active else SessionLocal()
    
    try:
        print(f"[*] Starting background analysis for meeting {meeting_id or filename}")
        
        # 1. Get or Store initial record
        if meeting_id:
            new_meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
        else:
            new_meeting = Meeting(filename=filename, content=content, status="processing")
            db.add(new_meeting)
            db.commit()
            db.refresh(new_meeting)
        
        if not new_meeting:
            print(f"[!] Meeting {meeting_id} not found in database!")
            return None

        # 2. Analyze with LLM (Gemini with Heuristic Fallback)
        print(f"[*] Extracting summary and decisions...")
        analysis_result = analyze_transcript(content)
        
        # 3. Analyze Emotions (Local ML)
        print(f"[*] Calculating emotions (Local ML)...")
        try:
            emotion_segments = analyze_emotions(content)
            emotions_json = json.dumps([s.model_dump() for s in emotion_segments])
            new_meeting.emotions_json = emotions_json
        except Exception as e:
            print(f"[!] Emotion analysis failed: {e}")
        
        # 4. Update meeting record with insights
        new_meeting.sentiment = analysis_result.sentiment
        new_meeting.sentiment_json = json.dumps([s.model_dump() for s in analysis_result.sentiment_segments])
        new_meeting.summary = analysis_result.summary
        new_meeting.graph_json = json.dumps({
            "nodes": [n.model_dump() for n in analysis_result.graph_nodes],
            "links": [l.model_dump() for l in analysis_result.graph_links]
        })
        
        # 5. Add Action Items
        print(f"[*] Saving {len(analysis_result.action_items)} action items...")
        db.query(ActionItem).filter(ActionItem.meeting_id == new_meeting.id).delete()
        for ai in analysis_result.action_items:
            db_ai = ActionItem(
                meeting_id=new_meeting.id,
                description=ai.description,
                assignee=ai.assignee,
                deadline=ai.deadline
            )
            db.add(db_ai)
            
        # 6. Add Decisions
        print(f"[*] Saving {len(analysis_result.decisions)} decisions...")
        db.query(Decision).filter(Decision.meeting_id == new_meeting.id).delete()
        for dec in analysis_result.decisions:
            db_dec = Decision(
                meeting_id=new_meeting.id,
                description=dec.description
            )
            db.add(db_dec)
            
        db.commit()
        db.refresh(new_meeting)

        # 7. Store in Vector DB
        print(f"[*] Indexing into Vector DB...")
        try:
            store_transcript(meeting_id=new_meeting.id, transcript=content, filename=new_meeting.filename)
        except Exception as e:
            print(f"[!] Vector DB storage failed: {e}")
        
        new_meeting.status = "completed"
        db.commit()
        db.refresh(new_meeting)
        
        print(f"[+] Background analysis complete for meeting {new_meeting.id}")
        return new_meeting

    except Exception as e:
        print(f"[ERROR] Background processing failed: {e}")
        traceback.print_exc()
        db.rollback()
        # Update status to failed
        try:
            db_fail = SessionLocal()
            meeting_fail = db_fail.query(Meeting).filter(Meeting.id == meeting_id).first()
            if meeting_fail:
                meeting_fail.status = "failed"
                db_fail.commit()
            db_fail.close()
        except:
            pass
        return None
    finally:
        # Only close if we created it locally
        if db != db_session:
            db.close()
