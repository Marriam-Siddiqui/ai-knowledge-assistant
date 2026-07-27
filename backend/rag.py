import os
import pickle
import numpy as np
import faiss
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer

INDEX_PATH = "vector_store/index.faiss"
META_PATH = "vector_store/meta.pkl"
CHUNK_SIZE = 500      # characters per chunk
CHUNK_OVERLAP = 50

os.makedirs("vector_store", exist_ok=True)

# Loaded once, reused across requests
_model = SentenceTransformer("all-MiniLM-L6-v2")


def _load_index():
    if os.path.exists(INDEX_PATH) and os.path.exists(META_PATH):
        index = faiss.read_index(INDEX_PATH)
        with open(META_PATH, "rb") as f:
            meta = pickle.load(f)
        return index, meta
    # 384 = embedding dim of all-MiniLM-L6-v2
    index = faiss.IndexFlatL2(384)
    meta = []  # list of {"text": ..., "source": ...}
    return index, meta


def _save_index(index, meta):
    faiss.write_index(index, INDEX_PATH)
    with open(META_PATH, "wb") as f:
        pickle.dump(meta, f)


def _chunk_text(text: str):
    chunks = []
    start = 0
    while start < len(text):
        end = start + CHUNK_SIZE
        chunks.append(text[start:end])
        start = end - CHUNK_OVERLAP
    return [c.strip() for c in chunks if c.strip()]


def ingest_pdf(file_path: str, filename: str) -> int:
    """Extract text, chunk it, embed it, add to the FAISS index. Returns chunk count."""
    reader = PdfReader(file_path)
    full_text = "\n".join(page.extract_text() or "" for page in reader.pages)

    chunks = _chunk_text(full_text)
    if not chunks:
        return 0

    embeddings = _model.encode(chunks, convert_to_numpy=True)

    index, meta = _load_index()
    index.add(np.array(embeddings, dtype=np.float32))
    for chunk in chunks:
        meta.append({"text": chunk, "source": filename})
    _save_index(index, meta)

    return len(chunks)


def retrieve_context(query: str, top_k: int = 3):
    """Return the top_k most relevant chunks (text + source) for a query."""
    if not os.path.exists(INDEX_PATH):
        return []

    index, meta = _load_index()
    if index.ntotal == 0:
        return []

    query_vec = _model.encode([query], convert_to_numpy=True)
    distances, indices = index.search(np.array(query_vec, dtype=np.float32), top_k)

    results = []
    for idx in indices[0]:
        if 0 <= idx < len(meta):
            results.append(meta[idx])
    return results