# AI Knowledge Assistant — Day 1

Basic chat app: React frontend → FastAPI backend → OpenAI API.
PDF upload + RAG (embeddings, pgvector, semantic search) comes on Day 2.

## Folder structure

```
ai-knowledge-assistant/
├── backend/
│   ├── main.py          # FastAPI app, /chat and /health routes
│   ├── models.py         # Pydantic request/response schemas
│   ├── requirements.txt
│   ├── .env.example       # copy to .env and add your OpenAI key
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # chat UI
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── docker-compose.yml
```

## How to run — Option A: without Docker (fastest for testing today)

### 1. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt

copy .env.example .env
# open .env and paste your real OPENAI_API_KEY

uvicorn main:app --reload --port 8000
```
Check it's alive: open http://localhost:8000/health in your browser — should show `{"status":"ok"}`.

### 2. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open the URL it prints (usually http://localhost:5173) and start chatting.

## How to run — Option B: with Docker (backend only, for now)
```bash
docker compose up --build
```
This runs the backend on port 8000. Run the frontend separately with `npm run dev` as above
(we'll containerize the frontend + add Postgres/pgvector on Day 2).

## Getting an OpenAI API key
1. Go to https://platform.openai.com/api-keys
2. Create a key, paste it into `backend/.env` as `OPENAI_API_KEY=sk-...`
3. Note: this costs a small amount per request (gpt-4o-mini is cheap — fractions of a cent per chat).
   If you'd rather use Amazon Bedrock instead of OpenAI (per the original tech stack), say so and
   we'll swap the `main.py` LLM call — the rest of the app stays the same.

## What to test today (Day 1 checklist)
- [ ] `/health` returns ok
- [ ] Chat UI loads in browser
- [ ] Sending a message gets a real AI response back
- [ ] Follow-up question shows the AI remembers earlier context (conversation history working)
- [ ] Try breaking it: empty message, very long message, stopping backend mid-chat (should show the error message in UI, not crash)

## Day 2 preview
- PDF upload endpoint (`/upload`) — extract text (PyPDF2 or pdfplumber)
- Chunk text + generate embeddings (OpenAI embeddings API)
- Store chunks + embeddings in Postgres with pgvector
- On `/chat`, do a similarity search over chunks first, inject top matches into the prompt (this is the "RAG" part), return `sources` in the response so the UI can show citations
