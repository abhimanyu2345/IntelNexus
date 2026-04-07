from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from database import Base
import datetime

class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, index=True)
    upload_date = Column(DateTime, default=datetime.datetime.utcnow)
    content = Column(Text) # Raw transcript text
    sentiment = Column(String) # E.g., Positive, Neutral, Negative
    sentiment_json = Column(Text) # Stored JSON of sentiment segments
    summary = Column(Text)
    emotions_json = Column(Text) # Stored JSON of emotion segments
    graph_json = Column(Text) # Stored JSON of Knowledge Graph (nodes/links)
    status = Column(String, default="processing") # New column for tracking

    action_items = relationship("ActionItem", back_populates="meeting", cascade="all, delete-orphan")
    decisions = relationship("Decision", back_populates="meeting", cascade="all, delete-orphan")

class ActionItem(Base):
    __tablename__ = "action_items"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"))
    description = Column(String)
    assignee = Column(String, nullable=True)
    deadline = Column(String, nullable=True)
    status = Column(String, default="Open")

    meeting = relationship("Meeting", back_populates="action_items")

class Decision(Base):
    __tablename__ = "decisions"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"))
    description = Column(String)

    meeting = relationship("Meeting", back_populates="decisions")
