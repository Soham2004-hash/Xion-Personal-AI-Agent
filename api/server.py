"""FastAPI application for the XION Personal AI Assistant."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from memory.database import (
    initialize_database,
    get_connection,
    get_all_memories,
)

from memory.conversation_manager import (
    list_sessions,
    get_session_messages,
)

from tasks.task_manager import get_tasks

from api.assistant_service import process_message
from voice.listener import transcribe_audio


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the existing database without deleting its contents."""
    initialize_database()
    yield


app = FastAPI(
    title="XION Personal AI Assistant",
    description="Local API for the XION Personal AI Assistant",
    version="1.0.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http" + "://" + "localhost:5173",
        "http" + "://" + "127.0.0.1:5173",
        "http" + "://" + "localhost:5174",
        "http" + "://" + "127.0.0.1:5174",
        "tauri" + "://" + "localhost",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    session_id: int | None = Field(default=None, gt=0)


def session_exists(session_id: int) -> bool:
    """Check whether a conversation session exists."""
    conn = get_connection()

    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT 1 FROM conversation_sessions WHERE id = ?",
            (session_id,),
        )
        return cursor.fetchone() is not None
    finally:
        conn.close()


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "XION API",
        "version": "1.0.0",
    }


@app.post("/api/chat")
def chat(request: ChatRequest):
    message = request.message.strip()

    if not message:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty.",
        )

    if request.session_id is not None:
        if not session_exists(request.session_id):
            raise HTTPException(
                status_code=404,
                detail="Conversation session not found.",
            )

    try:
        return process_message(
            message=message,
            session_id=request.session_id,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error


@app.get("/api/tasks")
def tasks(status: str | None = Query(default=None)):
    if status is not None and status not in {"pending", "completed"}:
        raise HTTPException(
            status_code=400,
            detail="Status must be pending or completed.",
        )

    records = get_tasks(status=status)

    return [
        {
            "id": row[0],
            "task_name": row[1],
            "status": row[2],
            "priority": row[3],
            "created_at": row[4],
        }
        for row in records
    ]


@app.get("/api/memories")
def memories():
    records = get_all_memories()

    return [
        {
            "key": row[0],
            "value": row[1],
            "updated_at": row[2],
        }
        for row in records
    ]


@app.get("/api/conversations")
def conversations(
    limit: int = Query(default=20, ge=1, le=100),
):
    return list_sessions(limit=limit)


@app.get("/api/conversations/{session_id}/messages")
def conversation_messages(
    session_id: int,
    limit: int | None = Query(default=None, ge=1, le=500),
):
    if not session_exists(session_id):
        raise HTTPException(
            status_code=404,
            detail="Conversation session not found.",
        )

    return get_session_messages(
        session_id,
        limit=limit,
    )

@app.post("/api/transcribe")
async def transcribe(request: UploadFile = File(...)):
    """Transcribe WAV audio received from the desktop frontend."""

    if request.content_type not in {
        "audio/wav",
        "audio/x-wav",
        "audio/wave",
        "application/octet-stream",
    }:
        raise HTTPException(
            status_code=415,
            detail="Please upload WAV audio.",
        )

    audio_bytes = await request.read()

    if not audio_bytes:
        raise HTTPException(
            status_code=400,
            detail="Audio recording is empty.",
        )

    if len(audio_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Audio recording exceeds the 10 MB limit.",
        )

    try:
        transcript = transcribe_audio(audio_bytes)

        return {
            "transcript": transcript,
            "language": "en",
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error
