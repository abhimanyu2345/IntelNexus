import traceback
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
import schemas
from services.processing import process_and_store_transcript
import os
import re

def clean_vtt(vtt_content: str) -> str:
    """Removes VTT timestamps and technical metadata, but preserves speaker labels."""
    # Remove header
    content = re.sub(r"WEBVTT\n*", "", vtt_content)
    # Remove metadata lines (e.g., Kind: captions)
    content = re.sub(r"(Kind|Language):.*\n", "", content)
    # Remove timestamps (e.g., 00:00:00.000 --> 00:00:04.000)
    content = re.sub(r"\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}", "", content)
    # Handle speaker tags: <v Speaker Name>Text -> Speaker Name: Text
    content = re.sub(r"<v ([^>]+)>", r"\1: ", content)
    # Remove remaining HTML-like tags (e.g. </v>, <b>, etc)
    content = re.sub(r"<[^>]+>", "", content)
    # Remove numeric cue identifiers (numbers on their own line)
    content = re.sub(r"^\s*\d+\s*$", "", content, flags=re.MULTILINE)
    
    # Clean up empty lines and normalize whitespace
    lines = [line.strip() for line in content.splitlines() if line.strip()]
    return "\n".join(lines)

router = APIRouter(prefix="/upload", tags=["Upload"])

@router.post("/", response_model=schemas.Meeting)
async def upload_transcript(background_tasks: BackgroundTasks, file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith(('.txt', '.md', '.vtt')):
        raise HTTPException(status_code=400, detail="Only .txt, .md, and .vtt files are supported.")
        
    try:
        content = await file.read()
        content_str = content.decode("utf-8")
        
        # Clean VTT if necessary
        if file.filename.endswith('.vtt'):
            content_str = clean_vtt(content_str)
        
        # 1. Create the meeting record immediately
        import models
        new_meeting = models.Meeting(filename=file.filename, content=content_str)
        db.add(new_meeting)
        db.commit()
        db.refresh(new_meeting)

        # 2. Process AI analysis in the background
        # We pass None for the session so the task creates its own fresh connection
        background_tasks.add_task(process_and_store_transcript, None, file.filename, content_str, new_meeting.id)
        
        return new_meeting
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
