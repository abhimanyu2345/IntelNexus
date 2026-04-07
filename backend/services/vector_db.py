import chromadb
from typing import List, Dict
import uuid

# Optional: use better embeddings (recommended)
# pip install sentence-transformers
from chromadb.utils import embedding_functions

# -----------------------------
# CONFIG
# -----------------------------
CHROMA_PATH = "./chroma_db"
COLLECTION_NAME = "meeting_transcripts"

CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200

# -----------------------------
# EMBEDDING FUNCTION
# -----------------------------
embedding_function = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

# -----------------------------
# GLOBALS
# -----------------------------
chroma_client = None
collection = None


# -----------------------------
# INIT COLLECTION
# -----------------------------
def get_chroma_collection():
    global chroma_client, collection
    
    if chroma_client is None:
        chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
        
        collection = chroma_client.get_or_create_collection(
            name=COLLECTION_NAME,
            embedding_function=embedding_function
        )
    
    return collection


# -----------------------------
# SMART CHUNKING
# -----------------------------
def chunk_text(text: str) -> List[str]:
    """
    Splits text into overlapping chunks.
    Tries to avoid breaking sentences when possible.
    """
    chunks = []
    start = 0
    text_length = len(text)
    
    while start < text_length:
        end = start + CHUNK_SIZE
        
        # Try to end at sentence boundary
        if end < text_length:
            last_period = text.rfind(".", start, end)
            if last_period != -1:
                end = last_period + 1
        
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        
        start += CHUNK_SIZE - CHUNK_OVERLAP
    
    return chunks


# -----------------------------
# STORE TRANSCRIPT
# -----------------------------
def store_transcript(meeting_id: int, transcript: str, filename: str):
    col = get_chroma_collection()
    
    chunks = chunk_text(transcript)
    
    ids = [f"{meeting_id}_{uuid.uuid4()}" for _ in chunks]
    
    metadatas = [
        {
            "meeting_id": meeting_id,
            "filename": filename,
            "chunk_index": i
        }
        for i in range(len(chunks))
    ]
    
    col.add(
        documents=chunks,
        metadatas=metadatas,
        ids=ids
    )
    
    print(f"Stored {len(chunks)} chunks for meeting {meeting_id} ({filename})")


# -----------------------------
# QUERY
# -----------------------------
def query_context(
    query: str,
    meeting_id: int = None,
    n_results: int = 5
) -> Dict:
    col = get_chroma_collection()
    
    query_params = {
        "query_texts": [query],
        "n_results": n_results
    }
    
    # Optional filtering
    if meeting_id is not None:
        query_params["where"] = {"meeting_id": meeting_id}
    
    results = col.query(**query_params)
    
    return results


# -----------------------------
# FORMAT RESULTS (HELPFUL)
# -----------------------------
def format_results(results: Dict) -> List[str]:
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    
    formatted = []
    
    for doc, meta in zip(documents, metadatas):
        formatted.append(
            f"[Meeting {meta['meeting_id']} | Chunk {meta['chunk_index']}]\n{doc}"
        )
    
    return formatted


# -----------------------------
# SIMPLE QA PIPELINE (OPTIONAL)
# -----------------------------
def answer_question(query: str, meeting_id: int = None):
    results = query_context(query, meeting_id)
    context_chunks = format_results(results)
    
    context = "\n\n".join(context_chunks)
    
    # You can plug this into an LLM (OpenAI, etc.)
    prompt = f"""
    Answer the question based on the context below.
    
    Context:
    {context}
    
    Question:
    {query}
    """
    
    return prompt  # Replace with LLM call


# -----------------------------
# EXAMPLE USAGE
# -----------------------------
if __name__ == "__main__":
    transcript = """
    Today we discussed the marketing budget. The team agreed to increase
    digital marketing spend by 20% next quarter. We also reviewed hiring plans.
    """
    
    store_transcript(meeting_id=1, transcript=transcript)
    
    results = query_context("marketing budget", meeting_id=1)
    
    for r in format_results(results):
        print("\n---\n", r)