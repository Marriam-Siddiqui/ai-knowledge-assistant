import os
import shutil
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI

from models import ChatRequest, ChatResponse, Source
from rag import ingest_pdf, retrieve_context

load_dotenv()

app = FastAPI(title="AI Knowledge Assistant")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SYSTEM_PROMPT = (
    "You are a helpful AI Knowledge Assistant. Answer clearly and concisely. "
    "If context from uploaded documents is provided, use it to answer and "
    "mention which document the info came from. If you don't know something, "
    "say so honestly instead of guessing."
)

os.makedirs("uploaded_docs", exist_ok=True)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500, detail="GROQ_API_KEY is missing from .env file"
        )

    client = OpenAI(
        api_key=api_key,
        base_url="https://api.groq.com/openai/v1",
    )

    retrieved = retrieve_context(request.message, top_k=3)
    sources = []
    context_block = ""
    if retrieved:
        context_block = "\n\nRelevant context from uploaded documents:\n"
        for chunk in retrieved:
            context_block += f"[{chunk['source']}]: {chunk['text']}\n"
            sources.append(Source(file_name=chunk["source"], chunk_text=chunk["text"]))

    messages = [{"role": "system", "content": SYSTEM_PROMPT + context_block}]
    for turn in request.history:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": request.message})

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.4,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq API error: {str(e)}")

    reply = response.choices[0].message.content

    return ChatResponse(reply=reply, sources=sources)


@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    file_path = os.path.join("uploaded_docs", file.filename)
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        chunk_count = ingest_pdf(file_path, file.filename)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF processing error: {str(e)}")

    if chunk_count == 0:
        raise HTTPException(
            status_code=400, detail="No extractable text found in this PDF"
        )

    return {"filename": file.filename, "chunks_indexed": chunk_count}