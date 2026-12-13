# AI Knowledge Assistant

A local document question-answering app. Upload a PDF, ask a question, and receive a response grounded in retrieved passages with source references.

## Features

- React chat interface with PDF upload and document citations.
- FastAPI endpoints for health checks, chat, and PDF ingestion.
- Local text extraction, chunking, sentence-transformer embeddings, and FAISS similarity search.
- Groq-hosted chat completions through an OpenAI-compatible client.
- Local vector index and uploaded documents are generated at runtime and excluded from Git.

## Technology

- Frontend: React, Vite, Tailwind CSS
- Backend: Python, FastAPI, Pydantic
- Retrieval: `pypdf`, Sentence Transformers, FAISS, NumPy
- Language model: Groq API

## Requirements

- Python 3.10 or newer
- Node.js and npm
- Docker Compose (optional)
- A Groq API key

## Setup and run

### Backend

From the repository root, create a Python environment, install dependencies, and configure the API key:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env
```

Set `GROQ_API_KEY` in `backend/.env`, then start the API:

```powershell
Set-Location backend
uvicorn main:app --reload --port 8000
```

### Frontend

In another terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173`. The API listens at `http://localhost:8000`.

### Docker

The Compose file starts the backend only. First create and configure `backend/.env` as above, then run:

```powershell
docker compose up --build
```

Run the frontend separately with the commands above.

## API

- `GET /health` checks backend availability.
- `POST /upload` accepts a PDF and indexes its text.
- `POST /chat` accepts a message and optional conversation history, then returns an answer and matching source chunks.

## Project layout

```text
backend/    FastAPI app, PDF retrieval, and dependencies
frontend/   React chat interface
docker-compose.yml
```

Keep `.env` files private. This project is a development prototype; review uploaded-document handling, access controls, and model output before using it with sensitive material.
