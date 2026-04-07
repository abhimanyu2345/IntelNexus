from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import upload, meetings, chat, emotions

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Meeting Intelligence Hub API")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(upload.router)
app.include_router(meetings.router)
app.include_router(chat.router)
app.include_router(emotions.router)
@app.get("/")
def health_check():
    return {"status": "ok", "message": "Meeting Intelligence Hub API is running"}
