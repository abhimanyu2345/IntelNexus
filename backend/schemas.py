from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# --- Decisions ---
class DecisionBase(BaseModel):
    description: str

class DecisionCreate(DecisionBase):
    pass

class Decision(DecisionBase):
    id: int
    meeting_id: int

    class Config:
        from_attributes = True

# --- Action Items ---
class ActionItemBase(BaseModel):
    description: str
    assignee: Optional[str] = None
    deadline: Optional[str] = None
    status: Optional[str] = "Open"

class ActionItemCreate(ActionItemBase):
    pass

class ActionItem(ActionItemBase):
    id: int
    meeting_id: int

    class Config:
        from_attributes = True

# --- Meetings ---
class MeetingBase(BaseModel):
    filename: str
    content: str
    sentiment: Optional[str] = None
    sentiment_json: Optional[str] = None
    summary: Optional[str] = None
    emotions_json: Optional[str] = None
    graph_json: Optional[str] = None
    status: Optional[str] = "processing"

class MeetingCreate(MeetingBase):
    pass

class Meeting(MeetingBase):
    id: int
    upload_date: datetime
    action_items: List[ActionItem] = []
    decisions: List[Decision] = []

    class Config:
        from_attributes = True

# --- Chat Schema ---
class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    answer: str
    sources: List[str] = []
